// backend/services/azure-setup.service.js
const EventEmitter = require("events");
const { spawnSync } = require("child_process");

class AzureSetup extends EventEmitter {
  parseJson(output) {
    try {
      return JSON.parse(output);
    } catch {
      return null;
    }
  }

  //-------------------------------------------------------------------
  // STEP 1 — Create App Registration
  //-------------------------------------------------------------------
  createApp() {
    this.emit("line", "Creating Azure App Registration...");

    const reg = spawnSync("az", [
      "ad", "app", "create",
      "--display-name", "MailboxManager",
      "--available-to-other-tenants", "true",
      "--query", "{clientId:appId, objectId:id}",
      "-o", "json",
    ]);

    if (!reg.stdout.toString()) {
      this.emit("line", "❌ Failed to create app. You must login with an admin account.");
      return null;
    }

    const app = this.parseJson(reg.stdout.toString());
    if (!app) {
      this.emit("line", "❌ Azure did not return valid JSON. App creation failed.");
      return null;
    }

    this.emit("line", `App created: Client ID = ${app.clientId}`);
    return app;
  }

  //-------------------------------------------------------------------
  // STEP 2 — Get tenant information
  //-------------------------------------------------------------------
  getTenantId() {
    const acc = spawnSync("az", [
      "account", "show",
      "--query", "{tenantId:tenantId}",
      "-o", "json",
    ]);

    const info = this.parseJson(acc.stdout.toString());
    if (!info || !info.tenantId) {
      this.emit("line", "❌ Failed to retrieve tenantId");
      return null;
    }

    this.emit("line", `Tenant ID: ${info.tenantId}`);
    return info.tenantId;
  }

  //-------------------------------------------------------------------
  // STEP 3 — Generate admin consent URL
  //-------------------------------------------------------------------
  generateAdminConsentUrl(clientId, tenantId) {
    const url =
      `https://login.microsoftonline.com/${tenantId}/v2.0/adminconsent` +
      `?client_id=${clientId}` +
      `&scope=https://graph.microsoft.com/.default` +
      `&redirect_uri=http://localhost`;

    this.emit("line", `Admin Consent Required: ${url}`);
    return url;
  }

  //-------------------------------------------------------------------
  // STEP 4 — Generate user OAuth URL for login
  //-------------------------------------------------------------------
  generateUserAuthUrl(clientId, tenantId) {
    const url =
      `https://login.microsoftonline.com/${tenantId}/oauth2/v2.0/authorize` +
      `?client_id=${clientId}` +
      `&response_type=code` +
      `&scope=offline_access%20openid%20profile%20email%20https://graph.microsoft.com/.default` +
      `&redirect_uri=https://last0auth-production.up.railway.app/api/v1/auth/callback`;

    this.emit("line", `User Authorization URL: ${url}`);
    return url;
  }
}

module.exports = new AzureSetup();
