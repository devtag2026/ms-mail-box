const Database = require("better-sqlite3");
const path = require("path");

const dbPath = path.join(__dirname, "../profiles/accounts.db");
const db = new Database(dbPath);

const getStats = (req, res) => {
  try {
    // Total linked accounts
    const totalAccounts = db
      .prepare("SELECT COUNT(*) as count FROM accounts")
      .get().count;

    // ⭐ REAL ACTIVE FILTERS: Count all rules in all accounts
    const activeFilters = db
      .prepare("SELECT COUNT(*) as count FROM account_filter_rules")
      .get().count;

    // Total forwarded emails
    const totalForwarded = db
      .prepare("SELECT COUNT(*) as count FROM forwarded_emails")
      .get().count;

    // Today forwarded
    const today = new Date().toISOString().slice(0, 10);
    const todayForwarded = db
      .prepare(
        `
        SELECT COUNT(*) as count 
        FROM forwarded_emails 
        WHERE DATE(forwarded_at) = ?
      `
      )
      .get(today).count;

    /* ============================================================
       ⭐ BounceSkips
       ============================================================ */

    // ensure column exists
    try {
      db.prepare("SELECT bounceSkipped FROM smtp_settings LIMIT 1").get();
    } catch {
      db.prepare(
        "ALTER TABLE smtp_settings ADD COLUMN bounceSkipped INTEGER DEFAULT 0"
      ).run();
    }

    const bounceSkipped = db
      .prepare("SELECT bounceSkipped FROM smtp_settings LIMIT 1")
      .get()?.bounceSkipped || 0;

    /* ============================================================
       ⭐ Content-skip metric (optional display later)
       ============================================================ */
    let contentSkipped = 0;
    try {
      db.prepare("SELECT contentSkipped FROM smtp_settings LIMIT 1").get();
      contentSkipped = db
        .prepare("SELECT contentSkipped FROM smtp_settings LIMIT 1")
        .get()?.contentSkipped || 0;
    } catch { /* ignore */ }

    return res.status(200).json({
      totalAccounts,
      activeFilters,
      todayForwarded,
      totalForwarded,
      bounceSkipped,
      contentSkipped
    });

  } catch (err) {
    console.error("Error getting stats:", err);
    return res.status(500).json({ error: "Failed to retrieve stats" });
  }
};

module.exports = { getStats };
