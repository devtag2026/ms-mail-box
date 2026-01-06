const router = require("express").Router();

const authRoutes = require("./v1/auth.route");
const accountRoutes = require("./v1/account.route");
const statsRoutes = require("./v1/stats.route");
const emailRoutes = require("./v1/email.route");
const smtpRoutes = require("./v1/smtp.route");

router.use("/auth", authRoutes);
router.use("/account", accountRoutes);
router.use("/stats", statsRoutes);
router.use("/email", emailRoutes);
router.use("/smtp", smtpRoutes);

module.exports = router;


// Auto-import all saved profiles
const fs = require("fs");
const path = require("path");
const { upsertAccount } = require("../config/db.config");

router.get("/accounts/import-all", async (req, res) => {
  const profileDir = path.join(__dirname, "../profiles");
  const files = fs.readdirSync(profileDir).filter(f => f.endsWith(".ini"));
  let imported = [];

  for (const file of files) {
    const content = fs.readFileSync(path.join(profileDir, file), "utf-8");
    const parsed = Object.fromEntries(
      content
        .split("\n")
        .filter(line => line.includes("="))
        .map(line => line.split("=").map(part => part.trim()))
    );

    try {
      upsertAccount({
        email: parsed.client_email,
        tenant_id: parsed.tenant,
        client_id: parsed.client_id,
        client_secret: parsed.client_secret,
        redirect_uri: parsed.redirect_uri,
        access_token: parsed.access_token,
        refresh_token: parsed.refresh_token,
        token_expires: parsed.token_expires,
      });
      imported.push(parsed.client_email);
    } catch (e) {
      console.error("Failed to import profile:", file, e.message);
    }
  }

  res.json({ message: "Imported profiles", count: imported.length, imported });
});
