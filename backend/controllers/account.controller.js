const Database = require("better-sqlite3");
const path = require("path");
const { ConfidentialClientApplication } = require("@azure/msal-node");
const appConfig = require("../config/app.config");

const dbPath = path.join(__dirname, "../profiles/accounts.db");
const db = new Database(dbPath);

const MICROSOFT_REDIRECT_URI = appConfig.mailbox.redirect_uri;

const getAccounts = (req, res) => {
  try {
    const stmt = db.prepare(
      `SELECT email, tenant_id, client_id, token_expires, updated_at FROM accounts`
    );
    const accounts = stmt.all();
    return res.status(200).json(accounts);
  } catch (err) {
    console.error("Error fetching accounts:", err);
    return res.status(500).json({ error: "Failed to retrieve accounts" });
  }
};

const refreshToken = async (req, res) => {
  const { clientId } = req.params;

  try {
    const account = db
      .prepare("SELECT * FROM accounts WHERE client_id = ?")
      .get(clientId);

    if (!account) {
      return res.status(404).json({ error: "Account not found" });
    }

    const msalConfig = {
      auth: {
        clientId: account.client_id,
        clientSecret: account.client_secret,
        authority: `https://login.microsoftonline.com/${account.tenant_id}`,
      },
    };

    const cca = new ConfidentialClientApplication(msalConfig);

    const tokenResponse = await cca.acquireTokenByRefreshToken({
      refreshToken: account.refresh_token,
      scopes: [
        "Mail.Read",
        "Mail.ReadWrite",
        "Mail.Send",
        "User.Read",
        "People.Read",
        "offline_access",
      ],
    });

    db.prepare(
      `UPDATE accounts SET 
        access_token = ?,
        token_expires = ?,
        refresh_token = ?,
        updated_at = CURRENT_TIMESTAMP
      WHERE client_id = ?`
    ).run(
      tokenResponse.accessToken,
      tokenResponse.expiresOn?.toISOString(),
      tokenResponse.refreshToken || account.refresh_token,
      clientId
    );

    return res.json({ message: "Token refreshed successfully" });
  } catch (error) {
    console.error("Token refresh failed:", error);
    return res
      .status(500)
      .json({ error: "Failed to refresh token", details: error.message });
  }
};

const removeAccount = (req, res) => {
  const { clientId } = req.params;

  try {
    const stmt = db.prepare("DELETE FROM accounts WHERE client_id = ?");
    const result = stmt.run(clientId);

    if (result.changes === 0) {
      return res.status(404).json({ message: "Account not found" });
    }

    return res.status(200).json({ message: "Account removed successfully" });
  } catch (error) {
    console.error("Remove account error:", error.message);
    return res.status(500).json({ message: "Internal server error" });
  }
};

/* ============================================================
   GET ACCOUNT BY EMAIL (for OAuth polling)
   ============================================================ */
const getAccountByEmail = (req, res) => {
  try {
    const { email } = req.query;
    if (!email) return res.status(400).json({ error: "Email required" });

    const row = db
      .prepare("SELECT * FROM accounts WHERE email = ?")
      .get(email);

    if (!row) return res.json({ exists: false });

    return res.json(row);

  } catch (err) {
    console.error("getAccountByEmail ERROR:", err);
    return res.status(500).json({ error: "Failed to lookup account" });
  }
};


module.exports = { 
  getAccounts, 
  refreshToken, 
  removeAccount,
  getAccountByEmail
};

