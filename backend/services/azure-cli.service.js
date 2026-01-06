const { exec } = require("child_process");
const util = require("util");
const fs = require("fs");
const path = require("path");
const appConfig = require("../config/app.config");
require("dotenv").config();

const execAsync = util.promisify(exec);

class AzureCliService {
  constructor() {
    this.appName = `MailboxManager-${Date.now()}`;
    this.redirectUri = appConfig.mailbox.redirect_uri;
    this.secretName = "ClientSecret";
  }

  async ensureFreshAzureLogin() {
    try {
      console.log(`Forcing fresh Azure login for user`);

      console.log("Logging out from existing Azure CLI session...");
      try {
        await execAsync("az logout");
        console.log("Successfully logged out from Azure CLI");
      } catch (logoutError) {
        console.log("No active session to logout from");
      }

      console.log("Clearing Azure CLI cache...");
      try {
        await execAsync("az account clear");
      } catch (clearError) {
        console.log("No cache to clear");
      }

      console.log("Initiating fresh Azure CLI login...");
      console.log("MANUAL ACTION REQUIRED: Please login with admin rights");

      await execAsync("az login --allow-no-subscriptions");

      const { stdout } = await execAsync("az account show --query tenantId -o tsv");
      const tenantId = stdout.trim();

      console.log(`Successfully logged into tenant: ${tenantId}`);
      return tenantId;
    } catch (error) {
      console.error("Fresh login failed:", error);
      throw new Error(`Failed to perform fresh Azure login: ${error.message}`);
    }
  }

  async ensureAzureLogin() {
    try {
      const { stdout } = await execAsync("az account show --query tenantId -o tsv");
      return stdout.trim();
    } catch (error) {
      console.log("Azure CLI not authenticated. Attempting login...");
      await execAsync("az login --allow-no-subscriptions");
      const { stdout } = await execAsync("az account show --query tenantId -o tsv");
      return stdout.trim();
    }
  }

  async createAppRegistration(tenantId) {
    try {
      console.log("[1/6] Creating Multi-Tenant App Registration...");

      const createAppCmd = `az ad app create --display-name "${this.appName}" --web-redirect-uris "${this.redirectUri}" --sign-in-audience "AzureADMyOrg" --query "{appId:appId, id:id}" -o json`;
      const { stdout: appResult } = await execAsync(createAppCmd);
      const app = JSON.parse(appResult);

      if (!app || !app.appId) {
        throw new Error("Failed to create app registration");
      }

      const clientId = app.appId;
      const objectId = app.id;

      console.log(`[2/6] Created: clientId = ${clientId}`);

      console.log("[3/6] Generating client secret...");
      const endDate = new Date();
      endDate.setMonth(endDate.getMonth() + 24);
      const endDateStr = endDate.toISOString().split("T")[0];

      const createSecretCmd = `az ad app credential reset --id ${clientId} --append --display-name "${this.secretName}" --end-date ${endDateStr} --query "password" -o tsv`;
      const { stdout: clientSecret } = await execAsync(createSecretCmd);

      console.log("[4/6] Client secret created.");

      console.log("[5/6] Adding Microsoft Graph delegated permissions...");
      const graphApiId = "00000003-0000-0000-c000-000000000000";
      const permissions = [
        "570282fd-fa5c-430d-a7fd-fc8dc98a9dca=Scope",
        "024d486e-b451-40bb-833d-3e66d98c5c73=Scope",
        "e383f46e-2787-4529-855e-0e479a3ffac0=Scope",
        "7427e0e9-2fba-42fe-b0c0-848c9e6a8182=Scope",
        "ba47897c-39ec-4d83-8086-ee8256fa737d=Scope",
        "e1fe6dd8-ba31-4d61-89e7-88639da4683d=Scope",
      ];

      for (const perm of permissions) {
        const addPermCmd = `az ad app permission add --id ${clientId} --api ${graphApiId} --api-permissions ${perm}`;
        await execAsync(addPermCmd);
      }

      console.log("[6/6] Granting admin consent...");
      try {
        await execAsync(`az ad app permission admin-consent --id ${clientId}`);
        console.log("Admin consent granted!");
      } catch {
        console.warn("Admin consent may require manual approval.");
      }

      return {
        clientId,
        clientSecret: clientSecret.trim(),
        tenantId,
        objectId,
        multiTenant: true,
        adminConsentGranted: true,
      };
    } catch (error) {
      console.error("Error creating app registration:", error);
      throw new Error(`Failed to create app registration: ${error.message}`);
    }
  }

  generateAuthUrl(clientId, tenantId, sessionId, email = null) {
    const scopes = [
      "offline_access",
      "Mail.Read",
      "Mail.ReadWrite",
      "Mail.Send",
      "People.Read",
      "User.Read",
    ].join("%20");

    let authEndpoint = email ? "organizations" : tenantId || "organizations";

    return `https://login.microsoftonline.com/${authEndpoint}/oauth2/v2.0/authorize?client_id=${clientId}&response_type=code&redirect_uri=${encodeURIComponent(
      this.redirectUri
    )}&response_mode=query&scope=${scopes}&state=${sessionId}`;
  }

  async saveAppConfig(email, appConfig) {
    const profileDir = path.join(__dirname, "../profiles");
    if (!fs.existsSync(profileDir)) {
      fs.mkdirSync(profileDir, { recursive: true });
    }

    const configPath = path.join(profileDir, `${email}_app_config.json`);
    fs.writeFileSync(configPath, JSON.stringify(appConfig, null, 2));

    return configPath;
  }

  async loadAppConfig(email) {
    const profileDir = path.join(__dirname, "../profiles");
    const configPath = path.join(profileDir, `${email}_app_config.json`);

    if (!fs.existsSync(configPath)) {
      return null;
    }

    return JSON.parse(fs.readFileSync(configPath, "utf8"));
  }

  async validateAppRegistration(clientId) {
    try {
      const checkAppCmd = `az ad app show --id ${clientId} --query "appId" -o tsv`;
      const { stdout } = await execAsync(checkAppCmd);
      return stdout.trim() === clientId;
    } catch {
      return false;
    }
  }

  async deleteAppConfig(email) {
    const profileDir = path.join(__dirname, "../profiles");
    const configPath = path.join(profileDir, `${email}_app_config.json`);
    const iniPath = path.join(profileDir, `${email}.ini`);

    try {
      if (fs.existsSync(configPath)) fs.unlinkSync(configPath);
      if (fs.existsSync(iniPath)) fs.unlinkSync(iniPath);
    } catch (error) {
      console.error(`Error deleting config files: ${error.message}`);
    }
  }
}

module.exports = { AzureCliService };

