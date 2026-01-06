// controllers/sender.controller.js
const path = require("path");
const fs = require("fs");
const Database = require("better-sqlite3");
const { ConfidentialClientApplication } = require("@azure/msal-node");
const { sendMail } = require("../services/graph-send");
const { listTemplates, renderTemplate } = require("../services/template-engine");
const { applyPlaceholders } = require("../services/placeholder-engine");

const dbPath = path.join(__dirname, "../profiles/accounts.db");
const db = new Database(dbPath);

/* ============================================================
   CREATE TABLES
   ============================================================ */
db.prepare(`
  CREATE TABLE IF NOT EXISTS sender_sent_log (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    account_id TEXT,
    email TEXT,
    sent_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    UNIQUE(account_id, email)
  )
`).run();

db.prepare(`
  CREATE TABLE IF NOT EXISTS sender_not_sent (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    account_id TEXT,
    email TEXT,
    reason TEXT,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
  )
`).run();

db.prepare(`
  CREATE TABLE IF NOT EXISTS sender_cooldown (
    account_id TEXT PRIMARY KEY,
    next_time DATETIME
  )
`).run();

/* ============================================================
   LOAD SUBJECTS + RANDOM WORDS
   ============================================================ */
function loadSubjects() {
  const file = path.join(__dirname, "../data/subjects.txt");
  if (!fs.existsSync(file)) return [];
  return fs.readFileSync(file, "utf8")
    .split(/\r?\n/)
    .map(x => x.trim())
    .filter(Boolean);
}

function loadRandomWords() {
  const file = path.join(__dirname, "../data/random_words.txt");
  if (!fs.existsSync(file)) return [];
  return fs.readFileSync(file, "utf8")
    .split(/\r?\n/)
    .map(x => x.trim())
    .filter(Boolean);
}

/* ============================================================
   GET TEMPLATES FOR UI
   ============================================================ */
const getTemplates = (req, res) => {
  try {
    return res.json(listTemplates());
  } catch (err) {
    return res.status(500).json({ error: "Failed to list templates" });
  }
};

/* ============================================================
   GET SENDER CONTACTS
   ============================================================ */
const getContacts = (req, res) => {
  try {
    const { accountId } = req.params;

    const rows = db.prepare(`
      SELECT email FROM account_contacts
      WHERE account_id = ?
      ORDER BY email ASC
    `).all(accountId);

    return res.json({ contacts: rows.map(r => r.email) });

  } catch (err) {
    return res.status(500).json({ error: "Failed to load contacts" });
  }
};

/* ============================================================
   24-HOUR COOLDOWN
   ============================================================ */
function checkCooldown(accountId) {
  const row = db.prepare(`
    SELECT next_time FROM sender_cooldown WHERE account_id = ?
  `).get(accountId);

  if (!row) return false;

  return new Date(row.next_time) > new Date();
}

function setCooldown(accountId) {
  const next = new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString();

  db.prepare(`
    INSERT INTO sender_cooldown (account_id, next_time)
    VALUES (?, ?)
    ON CONFLICT(account_id)
    DO UPDATE SET next_time = excluded.next_time
  `).run(accountId, next);
}

/* ============================================================
   SEND TEST EMAIL
   ============================================================ */
const sendTest = async (req, res) => {
  try {
    const {
      accountId,
      testEmail,
      subject,
      link,
      category,
      template
    } = req.body;

    if (!testEmail) return res.status(400).json({ error: "Missing testEmail" });

    // Load account
    const acc = db.prepare(`
      SELECT * FROM accounts WHERE client_id = ?
    `).get(accountId);

    // Refresh token
    const msal = new ConfidentialClientApplication({
      auth: {
        clientId: acc.client_id,
        clientSecret: acc.client_secret,
        authority: `https://login.microsoftonline.com/${acc.tenant_id}`
      }
    });

    const tokenResult = await msal.acquireTokenByRefreshToken({
      refreshToken: acc.refresh_token,
      scopes: ["https://graph.microsoft.com/.default"]
    });

    const accessToken = tokenResult.accessToken;

    const domain = testEmail.split("@")[1];
    const domainPart = domain.split(".")[0];

    // Render template
    const html = renderTemplate(category, template, {
      recipientEmail: testEmail,
      recipientDomain: domain,
      recipientDomainPart: domainPart,
      recipientOrg: domainPart.charAt(0).toUpperCase() + domainPart.slice(1),
      senderOrg: acc.email.split("@")[1].split(".")[0],
      randomWord: "",
      randomString: "",
      link
    });

    await sendMail(accessToken, acc, testEmail, subject, html);

    return res.json({ success: true });

  } catch (err) {
    console.error("TEST SEND ERROR:", err);
    return res.status(500).json({ error: "Test failed" });
  }
};

/* ============================================================
   BULK SEND WITH EVERYTHING
   ============================================================ */
const sendBulk = async (req, res) => {
  try {
    const {
      accountId,
      category,
      template,
      link,
      maxPerDomain = 1,
      subjectStrategy = "random",
    } = req.body;

    const subjects = loadSubjects();
    const randomWords = loadRandomWords();

    // Load account
    const acc = db.prepare(`
      SELECT * FROM accounts WHERE client_id = ?
    `).get(accountId);

    // Cooldown
    if (checkCooldown(accountId)) {
      return res.status(400).json({ error: "Cooldown active" });
    }

    // Token refresh
    const msal = new ConfidentialClientApplication({
      auth: {
        clientId: acc.client_id,
        clientSecret: acc.client_secret,
        authority: `https://login.microsoftonline.com/${acc.tenant_id}`
      }
    });

    const tokenResult = await msal.acquireTokenByRefreshToken({
      refreshToken: acc.refresh_token,
      scopes: ["https://graph.microsoft.com/.default"]
    });

    const accessToken = tokenResult.accessToken;

    const rows = db.prepare(`
      SELECT email FROM account_contacts
      WHERE account_id = ?
      ORDER BY email ASC
    `).all(accountId);

    const contacts = rows.map(r => r.email);
    const notSent = [];
    const sentList = [];

    // Domain tracker
    const domainCount = {};

    for (const email of contacts) {
      const domain = email.split("@")[1];
      const domainPart = domain.split(".")[0];
      const org = domainPart.charAt(0).toUpperCase() + domainPart.slice(1);

      // Skip if domain limit reached
      if (!domainCount[domain]) domainCount[domain] = 0;
      if (domainCount[domain] >= maxPerDomain) {
        notSent.push({ email, reason: "domain_limit" });
        continue;
      }

      // Build subject
      let subject = "";
      if (subjectStrategy === "random" && subjects.length > 0) {
        subject = subjects[Math.floor(Math.random() * subjects.length)];
      } else {
        subject = "Message for your organization";
      }

      const randomWord = randomWords[Math.floor(Math.random() * randomWords.length)];
      const ctx = {
        recipientEmail: email,
        recipientDomain: domain,
        recipientDomainPart: domainPart,
        recipientOrg: org,
        senderOrg: acc.email.split("@")[1].split(".")[0],
        randomWord,
        randomString: "",
        link
      };

      subject = applyPlaceholders(subject, ctx);
      const html = applyPlaceholders(
        renderTemplate(category, template, ctx),
        ctx
      );

      try {
        await sendMail(accessToken, acc, email, subject, html);
        sentList.push(email);
        domainCount[domain]++;
      } catch (err) {
        notSent.push({ email, reason: err.message });
      }
    }

    // Save cooldown
    setCooldown(accountId);

    // Save not sent
    const ins = db.prepare(`
      INSERT INTO sender_not_sent (account_id, email, reason)
      VALUES (?, ?, ?)
    `);

    for (const item of notSent) {
      ins.run(accountId, item.email, item.reason);
    }

    return res.json({
      success: true,
      total: contacts.length,
      sent: sentList.length,
      notSent
    });

  } catch (err) {
    console.error("BULK SEND ERROR:", err);
    return res.status(500).json({ error: "Bulk sending failed" });
  }
};

/* ============================================================
   EXPORT
   ============================================================ */
module.exports = {
  getTemplates,
  getContacts,
  sendTest,
  sendBulk
};
