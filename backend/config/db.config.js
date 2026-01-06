const Database = require("better-sqlite3");
const db = new Database("./profiles/accounts.db");

// Init table
db.prepare(
  `
  CREATE TABLE IF NOT EXISTS accounts (
    email TEXT PRIMARY KEY,
    tenant_id TEXT,
    client_id TEXT,
    client_secret TEXT,
    redirect_uri TEXT,
    access_token TEXT,
    refresh_token TEXT,
    token_expires TEXT,
    delta_link TEXT,
    updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
  )
`
).run();

function upsertAccount(data) {
  const stmt = db.prepare(`
    INSERT INTO accounts (email, tenant_id, client_id, client_secret, redirect_uri, access_token, refresh_token, token_expires)
    VALUES (@email, @tenant_id, @client_id, @client_secret, @redirect_uri, @access_token, @refresh_token, @token_expires)
    ON CONFLICT(email) DO UPDATE SET
      tenant_id = excluded.tenant_id,
      client_id = excluded.client_id,
      client_secret = excluded.client_secret,
      redirect_uri = excluded.redirect_uri,
      access_token = excluded.access_token,
      refresh_token = excluded.refresh_token,
      token_expires = excluded.token_expires,
      updated_at = CURRENT_TIMESTAMP
  `);
  stmt.run(data);
}

db.prepare(
  `
  CREATE TABLE IF NOT EXISTS smtp_settings (
    id INTEGER PRIMARY KEY,
    smtpHost TEXT,
    smtpPort INTEGER,
    smtpUsername TEXT,
    smtpPassword TEXT,
    smtpSecure TEXT,
    fromName TEXT,
    fromEmail TEXT,
    targetEmail TEXT,
    forwardingEnabled INTEGER DEFAULT 0
  )
`
).run();

db.prepare(
  `
  CREATE TABLE IF NOT EXISTS forwarded_emails (
    message_id TEXT PRIMARY KEY,
    forwarded_at DATETIME DEFAULT CURRENT_TIMESTAMP
  )
`
).run();

module.exports = { upsertAccount, db };
