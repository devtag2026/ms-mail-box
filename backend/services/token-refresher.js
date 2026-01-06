
const { db, upsertAccount } = require("../config/db.config");
const { ConfidentialClientApplication } = require("@azure/msal-node");

async function refreshAllTokens() {
  const accounts = db.prepare("SELECT * FROM accounts").all();
  const now = new Date();

  for (const account of accounts) {
    const expires = new Date(account.token_expires);
    const diffMin = (expires - now) / 60000;

    const shouldRefresh = diffMin <= 10;

    if (!shouldRefresh) {
      console.log(`🟢 ${account.email} — Valid (expires in ${Math.round(diffMin)} min at ${expires.toLocaleString()})`);
      continue;
    }

    const status = diffMin < 0 ? "Expired" : "Expiring Soon";
    console.log(`🟡 ${account.email} — ${status} (expires in ${Math.round(diffMin)} min at ${expires.toLocaleString()})`);

    try {
      const cca = new ConfidentialClientApplication({
        auth: {
          clientId: account.client_id,
          clientSecret: account.client_secret,
          authority: `https://login.microsoftonline.com/${account.tenant_id}`,
        },
      });

      const response = await cca.acquireTokenByRefreshToken({
        refreshToken: account.refresh_token,
        scopes: [
          "offline_access",
          "Mail.Read",
          "Mail.ReadWrite",
          "Mail.Send",
          "User.Read",
          "People.Read",
        ],
      });

      const newToken = response.accessToken;
      const newExpire = response.expiresOn.toISOString();

      await upsertAccount({
        ...account,
        access_token: newToken,
        token_expires: newExpire,
      });

      console.log(`✅ ${account.email} — Token refreshed. New expiry: ${new Date(newExpire).toLocaleString()}`);
    } catch (e) {
      console.error(`❌ ${account.email} — Refresh failed: ${e.message}`);
    }
  }
}

function startTokenRefresher(intervalMinutes = 5) {
  console.log(`🕓 Token refresher is running every ${intervalMinutes} minutes...`);
  setInterval(refreshAllTokens, intervalMinutes * 60000);
  refreshAllTokens(); // run immediately on start
}

module.exports = { startTokenRefresher };
