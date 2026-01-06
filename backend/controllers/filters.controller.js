/**
 * controllers/filters.controller.js
 * FINAL VERSION — matches frontend + poller + stats + DB structure
 */

const Database = require("better-sqlite3");
const path = require("path");

const dbPath = path.join(__dirname, "../profiles/accounts.db");
const db = new Database(dbPath);

/* ============================================================
   ⭐ ENSURE TABLES EXIST
   ============================================================ */
db.prepare(`
CREATE TABLE IF NOT EXISTS account_filter_rules (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  account_id TEXT NOT NULL,
  field TEXT NOT NULL,                -- subject | body | sender | senderEmail
  condition TEXT NOT NULL,            -- contains | equals | startsWith | endsWith | regex
  keyword TEXT NOT NULL,
  caseSensitive INTEGER DEFAULT 0
)
`).run();

db.prepare(`
CREATE TABLE IF NOT EXISTS account_filter_settings (
  account_id TEXT PRIMARY KEY,
  enabled INTEGER DEFAULT 1,
  mode TEXT DEFAULT 'any'             -- any | all
)
`).run();

/* ============================================================
   Ensure filter settings exist for account
   ============================================================ */
function ensureSettings(accountId) {
  let row = db.prepare(
    "SELECT enabled, mode FROM account_filter_settings WHERE account_id = ?"
  ).get(accountId);

  if (!row) {
    db.prepare(`
      INSERT INTO account_filter_settings (account_id, enabled, mode)
      VALUES (?, 1, 'any')
    `).run(accountId);

    return { enabled: 1, mode: "any" };
  }

  return row;
}

/* ============================================================
   ⭐ GET FILTERS + SETTINGS FOR ACCOUNT
   ============================================================ */
exports.getFilters = (req, res) => {
  try {
    const { accountId } = req.params;

    const rules = db.prepare(
      "SELECT * FROM account_filter_rules WHERE account_id = ? ORDER BY id DESC"
    ).all(accountId);

    const settings = ensureSettings(accountId);

    return res.json({
      filters: rules,
      enabled: settings.enabled === 1,
      mode: settings.mode,
    });

  } catch (err) {
    console.error("GET FILTERS ERROR:", err);
    return res.status(500).json({ error: "Failed to load filters" });
  }
};

/* ============================================================
   ⭐ ADD FILTER RULE
   ============================================================ */
exports.addFilter = (req, res) => {
  try {
    const { accountId } = req.params;
    const { field, condition, keyword, caseSensitive } = req.body;

    if (!field || !condition || !keyword) {
      return res.status(400).json({ error: "Missing rule fields" });
    }

    db.prepare(`
      INSERT INTO account_filter_rules 
      (account_id, field, condition, keyword, caseSensitive)
      VALUES (?, ?, ?, ?, ?)
    `).run(
      accountId,
      field,
      condition,
      keyword.trim(),
      caseSensitive ? 1 : 0
    );

    return res.json({ success: true });

  } catch (err) {
    console.error("ADD FILTER ERROR:", err);
    return res.status(500).json({ error: "Failed to add filter" });
  }
};

/* ============================================================
   ⭐ UPDATE FILTER RULE
   ============================================================ */
exports.updateFilter = (req, res) => {
  try {
    const { id } = req.params;
    const { field, condition, keyword, caseSensitive } = req.body;

    db.prepare(`
      UPDATE account_filter_rules
      SET field = ?, condition = ?, keyword = ?, caseSensitive = ?
      WHERE id = ?
    `).run(
      field,
      condition,
      keyword.trim(),
      caseSensitive ? 1 : 0,
      id
    );

    return res.json({ success: true });

  } catch (err) {
    console.error("UPDATE FILTER ERROR:", err);
    return res.status(500).json({ error: "Failed to update filter" });
  }
};

/* ============================================================
   ⭐ DELETE FILTER RULE
   ============================================================ */
exports.deleteFilter = (req, res) => {
  try {
    const { id } = req.params;

    db.prepare("DELETE FROM account_filter_rules WHERE id = ?").run(id);

    return res.json({ success: true });

  } catch (err) {
    console.error("DELETE FILTER ERROR:", err);
    return res.status(500).json({ error: "Failed to delete filter" });
  }
};

/* ============================================================
   ⭐ UPDATE FILTER SETTINGS (enabled + mode)
   ============================================================ */
exports.updateSettings = (req, res) => {
  try {
    const { accountId } = req.params;
    const { enabled, mode } = req.body;

    db.prepare(`
      INSERT INTO account_filter_settings (account_id, enabled, mode)
      VALUES (?, ?, ?)
      ON CONFLICT(account_id)
        DO UPDATE SET enabled = excluded.enabled, mode = excluded.mode
    `).run(
      accountId,
      enabled ? 1 : 0,
      mode
    );

    return res.json({ success: true });

  } catch (err) {
    console.error("UPDATE SETTINGS ERROR:", err);
    return res.status(500).json({ error: "Failed to update settings" });
  }
};
