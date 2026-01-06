const nodemailer = require("nodemailer");
const { ConfidentialClientApplication } = require("@azure/msal-node");
const axios = require("axios");
const { db } = require("../config/db.config");

/* ============================================================
   ⭐ PREDEFINED BOUNCE/AUTORESPONSE FILTERS
   ============================================================ */
const PREDEFINED_FILTERS = [
  "delivery has failed",
  "delivery failed",
  "undeliverable",
  "mail delivery subsystem",
  "mail delivery failed",
  "delivery status notification",
  "dsn",
  "returned mail",
  "could not be delivered",
  "no such user",
  "recipient not found",
  "mailer-daemon",
  "postmaster",
  "automatic reply",
  "auto reply",
  "autoreply",
  "out of office"
];

function isBounce(msg) {
  const text = `${msg.subject || ""} ${msg.bodyPreview || ""}`.toLowerCase();
  return PREDEFINED_FILTERS.some(k => text.includes(k));
}

/* ============================================================
   ⭐ DB HELPERS — custom filtering
   ============================================================ */
function getAccountFilterRules(accountId) {
  return db.prepare(`
    SELECT * FROM account_filter_rules WHERE account_id = ?
  `).all(accountId);
}

function getAccountFilterSettings(accountId) {
  let row = db.prepare(`
    SELECT enabled, mode 
    FROM account_filter_settings 
    WHERE account_id = ?
  `).get(accountId);

  if (!row) {
    // create defaults if missing
    row = { enabled: 1, mode: "any" };
    db.prepare(`
      INSERT OR IGNORE INTO account_filter_settings (account_id, enabled, mode)
      VALUES (?, 1, 'any')
    `).run(accountId);
  }

  return {
    enabled: row.enabled === 1,
    mode: row.mode
  };
}

/* ============================================================
   ⭐ MATCHING LOGIC FOR CUSTOM FILTERS
   ============================================================ */
function messageFieldValue(field, fullMessage) {
  switch (field) {
    case "subject":
      return fullMessage.subject || "";
    case "body":
      return fullMessage.body?.content || fullMessage.bodyPreview || "";
    case "sender":
      return fullMessage.from?.emailAddress?.name || "";
    case "senderEmail":
      return fullMessage.from?.emailAddress?.address || "";
    default:
      return "";
  }
}

function compareRule(fieldValue, rule) {
  let val = fieldValue;
  let keyword = rule.keyword;

  if (!rule.caseSensitive) {
    val = val.toLowerCase();
    keyword = keyword.toLowerCase();
  }

  switch (rule.condition) {
    case "contains":
      return val.includes(keyword);

    case "equals":
      return val === keyword;

    case "startsWith":
      return val.startsWith(keyword);

    case "endsWith":
      return val.endsWith(keyword);

    case "regex":
      try {
        const re = new RegExp(keyword, rule.caseSensitive ? "" : "i");
        return re.test(val);
      } catch {
        return false;
      }

    default:
      return false;
  }
}

function evaluateFilters(fullMessage, rules, mode) {
  if (rules.length === 0) return true; // nothing to filter

  const results = rules.map(rule => {
    const val = messageFieldValue(rule.field, fullMessage);
    return compareRule(val, rule);
  });

  if (mode === "any") return results.some(Boolean);
  if (mode === "all") return results.every(Boolean);

  return true;
}

/* ============================================================
   ⭐ POLLER + FILTER INTEGRATION
   ============================================================ */

function incrementBounce() {
  try {
    db.prepare(`UPDATE smtp_settings SET bounceSkipped = bounceSkipped + 1`).run();
  } catch {}
}

function incrementContentSkip() {
  try {
    db.prepare(`UPDATE smtp_settings SET contentSkipped = contentSkipped + 1`).run();
  } catch {}
}

/* ============================================================
   ⭐ MAIN POLLER
   ============================================================ */
async function pollEmailsAndForward() {
  const accounts = db.prepare("SELECT * FROM accounts").all();
  const smtpConfig = db.prepare("SELECT * FROM smtp_settings LIMIT 1").get();

  if (!smtpConfig || !smtpConfig.forwardingEnabled) {
    console.log("Forwarding disabled or SMTP missing");
    return;
  }

  const transporter = nodemailer.createTransport({
    host: smtpConfig.smtpHost,
    port: smtpConfig.smtpPort,
    secure: smtpConfig.smtpSecure === "ssl",
    auth: {
      user: smtpConfig.smtpUsername,
      pass: smtpConfig.smtpPassword,
    },
  });

  for (const account of accounts) {

    /* ============================================================
       🔥 Load custom filters for this mailbox
       ============================================================ */
    const filterRules = getAccountFilterRules(account.client_id);
    const filterSettings = getAccountFilterSettings(account.client_id);

    /* ============================================================
       MSAL token refresh
       ============================================================ */
    const msalInstance = new ConfidentialClientApplication({
      auth: {
        clientId: account.client_id,
        clientSecret: account.client_secret,
        authority: `https://login.microsoftonline.com/${account.tenant_id}`,
      },
    });

    try {
      const tokenResult = await msalInstance.acquireTokenByRefreshToken({
        refreshToken: account.refresh_token,
        scopes: ["https://graph.microsoft.com/.default"],
      });

      const accessToken = tokenResult.accessToken;

      const deltaUrl =
        account.delta_link ||
        "https://graph.microsoft.com/v1.0/me/mailFolders/inbox/messages/delta?$top=10";

      const res = await axios.get(deltaUrl, {
        headers: { Authorization: `Bearer ${accessToken}` },
      });

      const messages = res.data.value;

      for (const message of messages) {

        // skip removed / draft
        const isNew =
          message.subject &&
          message.bodyPreview &&
          !message.isDraft &&
          !message.hasOwnProperty("@removed");

        if (!isNew) continue;

        /* ============================================================
           1️⃣ Bounce Skip
           ============================================================ */
        if (isBounce(message)) {
          incrementBounce();
          console.log(`💥 Skipped bounce: ${message.subject}`);
          continue;
        }

        /* ============================================================
           2️⃣ Already forwarded?
           ============================================================ */
        const already = db
          .prepare("SELECT 1 FROM forwarded_emails WHERE message_id = ?")
          .get(message.id);
        if (already) continue;

        /* ============================================================
           Fetch full message
           ============================================================ */
        const fullMessageRes = await axios.get(
          `https://graph.microsoft.com/v1.0/me/messages/${message.id}`,
          { headers: { Authorization: `Bearer ${accessToken}` } }
        );
        const fullMessage = fullMessageRes.data;

        /* ============================================================
           3️⃣ APPLY CUSTOM FILTERS
           ============================================================ */
        if (filterSettings.enabled) {
          const ok = evaluateFilters(fullMessage, filterRules, filterSettings.mode);

          if (!ok) {
            incrementContentSkip();

            console.log(
              `⛔ Content-skip (${filterSettings.mode}) [${account.email}] → ${fullMessage.subject}`
            );
            continue;
          }
        }

        /* ============================================================
           Fetch attachments
           ============================================================ */
        const attachmentRes = await axios.get(
          `https://graph.microsoft.com/v1.0/me/messages/${message.id}/attachments`,
          { headers: { Authorization: `Bearer ${accessToken}` } }
        );

        const attachments = attachmentRes.data.value || [];

        const originalMeta = `
From: ${fullMessage.from?.emailAddress?.name} <${fullMessage.from?.emailAddress?.address}>
To: ${fullMessage.toRecipients.map(r => `${r.emailAddress.name} <${r.emailAddress.address}>`).join(", ")}
Date: ${new Date(fullMessage.sentDateTime).toLocaleString()}
Subject: ${fullMessage.subject}
-------------------------------`;

        const emailText = originalMeta + "\n\n" + fullMessage.bodyPreview;

        const nodemailerAttachments = attachments
          .filter(a => a["@odata.mediaContentType"] && a.contentBytes)
          .map(a => ({
            filename: a.name,
            content: Buffer.from(a.contentBytes, "base64"),
            contentType: a.contentType,
          }));

        /* ============================================================
           SEND EMAIL
           ============================================================ */
        try {
          await transporter.sendMail({
            from: `"${smtpConfig.fromName}" <${smtpConfig.fromEmail}>`,
            to: smtpConfig.targetEmail,
            subject: fullMessage.subject,
            text: emailText,
            attachments: nodemailerAttachments,
          });

          db.prepare("INSERT INTO forwarded_emails (message_id) VALUES (?)")
            .run(message.id);

        } catch (err) {
          console.error(`Failed to forward ${fullMessage.subject}:`, err.message);
        }
      }

      /* ============================================================
         Save new delta link
         ============================================================ */
      const newDelta =
        res.data["@odata.deltaLink"] || res.data["@odata.nextLink"];

      if (newDelta) {
        db.prepare("UPDATE accounts SET delta_link = ? WHERE email = ?")
          .run(newDelta, account.email);
      }

    } catch (err) {
      if (err.response?.status === 410) {
        console.warn(`Delta expired, resetting for ${account.email}`);
        db.prepare("UPDATE accounts SET delta_link = NULL WHERE email = ?")
          .run(account.email);
      } else {
        console.error(`Error processing ${account.email}:`, err.message);
      }
    }
  }
}

module.exports = {
  startPolling: () => {
    setInterval(pollEmailsAndForward, 60 * 1000);
  },
};
