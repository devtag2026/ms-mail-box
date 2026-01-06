/**
 * controllers/contacts.controller.js
 */
const Database = require("better-sqlite3");
const path = require("path");
const fetch = require("node-fetch");
const graph = require("../services/graph");

const dbPath = path.join(__dirname, "../profiles/accounts.db");
const db = new Database(dbPath);

/* ============================================================
   BAD EMAIL PREFIXES
   ============================================================ */
const BAD = [
  "info@", "support@", "noreply@", "no-reply@", "newsletter@",
  "donotreply@", "updates@", "help@", "admin@"
];

/* ============================================================
   ⭐ GET FOLDER LIST WITH MESSAGE COUNT
   ============================================================ */
exports.getFolders = async (req, res) => {
  try {
    const { accountId } = req.body;

    const acc = db.prepare(
      "SELECT * FROM accounts WHERE client_id = ?"
    ).get(accountId);

    if (!acc) return res.status(404).json({ error: "Account not found" });

    const folders = await graph.listFolders(acc);

    return res.json({ folders });

  } catch (err) {
    console.error("FOLDER ERROR:", err);
    return res.status(500).json({ error: "Failed to load folders" });
  }
};

/* ============================================================
   ⭐ NON-STREAM EXTRACTION (fallback for disabled streaming)
   ============================================================ */
exports.extract = async (req, res) => {
  try {
    const { accountId, folderId } = req.body;

    const acc = db.prepare(
      "SELECT * FROM accounts WHERE client_id = ?"
    ).get(accountId);

    if (!acc) return res.status(404).json({ error: "Account not found" });

    const list = await graph.streamFolderEmails(
      acc,
      folderId || "all"
    );

    return res.json({ contacts: list });

  } catch (err) {
    console.error("EXTRACT ERROR:", err);
    return res.status(500).json({ error: "Extraction failed" });
  }
};

/* ============================================================
   ⭐ STREAMING VERSION — SSE
   ============================================================ */
exports.stream = async (req, res) => {
  try {
    const { accountId, folderId } = req.query;

    const acc = db.prepare(
      "SELECT * FROM accounts WHERE client_id = ?"
    ).get(accountId);

    if (!acc) return res.status(404).end();

    // --- SSE Headers ---
    res.writeHead(200, {
      "Content-Type": "text/event-stream",
      "Cache-Control": "no-cache",
      Connection: "keep-alive",
      "Access-Control-Allow-Origin": "*"
    });

    const push = (email) => {
      res.write(`data: ${email}\n\n`);
    };

    await graph.streamFolderEmails(
      acc,
      folderId || "all",
      push
    );

    // end of stream
    res.write("data: __END__\n\n");
    res.end();

  } catch (err) {
    console.error("STREAM ERROR:", err);
    res.end();
  }
};

/* ============================================================
   ⭐ CLEAN RESULTS
   ============================================================ */
exports.clean = (req, res) => {
  try {
    const { accountId, contacts } = req.body;

    const acc = db.prepare(
      "SELECT * FROM accounts WHERE client_id = ?"
    ).get(accountId);

    if (!acc) return res.status(404).json({ error: "Account not found" });

    const domain = acc.email.split("@")[1].toLowerCase();

    const cleaned = contacts.filter(email => {
      const lower = email.toLowerCase();

      // remove same-domain internal emails
      if (lower.includes(domain)) return false;

      // remove generic system addresses
      return !BAD.some(b => lower.includes(b));
    });

    return res.json({ cleaned });

  } catch (err) {
    console.error("CLEAN ERROR:", err);
    return res.status(500).json({ error: "Cleaning failed" });
  }
};

/* ============================================================
   ⭐ VALIDATE DOMAINS AGAINST MICROSOFT TENANT
   ============================================================ */
/* ============================================================
   ⭐ VALIDATE DOMAINS + AUTO-SAVE VALID RESULTS
   ============================================================ */
exports.validateDomains = async (req, res) => {
  try {
    const { contacts, accountId, folderId, folderName } = req.body;

    let valid = [];
    let invalid = [];

    for (const email of contacts) {
      const domain = email.split("@")[1];
      const url = `https://login.microsoftonline.com/${domain}/v2.0/.well-known/openid-configuration`;

      try {
        const r = await fetch(url);
        if (r.ok) valid.push(email);
        else invalid.push(email);
      } catch {
        invalid.push(email);
      }
    }

    /* ===========================================
       ⭐ AUTO-SAVE VALID CONTACTS
       =========================================== */
    if (valid.length > 0) {
      db.prepare(`
        CREATE TABLE IF NOT EXISTS account_contacts (
          id INTEGER PRIMARY KEY AUTOINCREMENT,
          account_id TEXT NOT NULL,
          email TEXT NOT NULL,
          folder_id TEXT,
          folder_name TEXT,
          added_at DATETIME DEFAULT CURRENT_TIMESTAMP,
          UNIQUE(account_id, email)
        )
      `).run();

      const insert = db.prepare(`
        INSERT OR IGNORE INTO account_contacts
        (account_id, email, folder_id, folder_name)
        VALUES (?, ?, ?, ?)
      `);

      for (const email of valid) {
        insert.run(accountId, email, folderId || null, folderName || null);
      }
    }

    return res.json({ valid, invalid });

  } catch (err) {
    console.error("VALIDATE ERROR:", err);
    return res.status(500).json({ error: "Validation failed" });
  }
};

/* ============================================================
   ⭐ SAVE VALIDATED CONTACTS TO DB (AUTO-MERGE)
   ============================================================ */
exports.saveToDB = (req, res) => {
  try {
    const { accountId, contacts, folderId, folderName } = req.body;

    if (!accountId || !Array.isArray(contacts)) {
      return res.status(400).json({ error: "Invalid payload" });
    }

    // ensure table exists
    db.prepare(`
      CREATE TABLE IF NOT EXISTS account_contacts (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        account_id TEXT NOT NULL,
        email TEXT NOT NULL,
        folder_id TEXT,
        folder_name TEXT,
        added_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        UNIQUE(account_id, email)
      )
    `).run();

    const insert = db.prepare(`
      INSERT OR IGNORE INTO account_contacts
      (account_id, email, folder_id, folder_name)
      VALUES (?, ?, ?, ?)
    `);

    let added = 0;

    for (const email of contacts) {
      const r = insert.run(
        accountId,
        email,
        folderId || null,
        folderName || null
      );

      if (r.changes > 0) added++;
    }

    return res.json({
      success: true,
      added,
      total: contacts.length
    });

  } catch (err) {
    console.error("SAVE CONTACTS ERROR:", err);
    return res.status(500).json({ error: "Failed to save contacts" });
  }
};


/* ============================================================
   ⭐ GET STORED MERGED CONTACTS FOR ACCOUNT
   ============================================================ */
exports.getStored = (req, res) => {
  try {
    const { accountId } = req.params;

    db.prepare(`
      CREATE TABLE IF NOT EXISTS account_contacts (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        account_id TEXT NOT NULL,
        email TEXT NOT NULL,
        folder_id TEXT,
        folder_name TEXT,
        added_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        UNIQUE(account_id, email)
      )
    `).run();

    const rows = db.prepare(`
      SELECT email, folder_name, folder_id, added_at
      FROM account_contacts
      WHERE account_id = ?
      ORDER BY email ASC
    `).all(accountId);

    return res.json({ contacts: rows });

  } catch (err) {
    console.error("GET STORED CONTACTS ERROR:", err);
    return res.status(500).json({ error: "Failed to fetch stored contacts" });
  }
};
