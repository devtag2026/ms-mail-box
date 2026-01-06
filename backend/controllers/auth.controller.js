const fs = require("fs");
const path = require("path");
const { v4: uuidv4 } = require("uuid");
const { upsertAccount } = require("../config/db.config");
const { ConfidentialClientApplication } = require("@azure/msal-node");
const { AzureCliService } = require("../services/azure-cli.service");
const appConfigModule = require("../config/app.config");

const redirectUri = appConfigModule.mailbox.redirect_uri;

const scopes = [
  "offline_access",
  "Mail.Read",
  "Mail.ReadWrite",
  "Mail.Send",
  "User.Read",
  "People.Read",
];

const oauthSessions = new Map();
const azureCliService = new AzureCliService();

// Import stream sessions from stream route
let streamSessions = null;
try {
  streamSessions = require("../routes/v1/stream.route").streamSessions;
} catch (e) {
  console.log("Stream sessions not available yet");
}

const getAuthUrl = async (req, res) => {
  try {
    const { email, forceNew = false } = req.body;

    if (!email) {
      return res.status(400).json({ error: "Email is required" });
    }

    const sessionId = uuidv4();
    oauthSessions.set(sessionId, {
      email,
      status: "initiated",
      createdAt: new Date(),
      step: "azure_login",
    });

    console.log(`Starting OAuth flow for: ${email} (Session: ${sessionId})`);

    console.log("Ensuring Azure CLI authentication...");
    const tenantId = await azureCliService.ensureFreshAzureLogin();

    oauthSessions.set(sessionId, {
      ...oauthSessions.get(sessionId),
      tenantId,
      step: "app_registration",
    });

    let appConfig = null;

    if (!forceNew) {
      appConfig = await azureCliService.loadAppConfig(email);

      if (appConfig && appConfig.tenantId === tenantId) {
        try {
          console.log("Using existing app registration...");
        } catch (error) {
          console.log("Existing app unusable → Creating new one...");
          appConfig = null;
        }
      }
    }

    if (!appConfig || appConfig.tenantId !== tenantId || forceNew) {
      console.log("Creating new app registration...");
      appConfig = await azureCliService.createAppRegistration(tenantId);
      await azureCliService.saveAppConfig(email, appConfig);
    }

    const authUrl = azureCliService.generateAuthUrl(
      appConfig.clientId,
      tenantId,
      sessionId,
      email
    );

    oauthSessions.set(sessionId, {
      ...oauthSessions.get(sessionId),
      appConfig,
      status: "auth_url_generated",
      step: "user_consent",
    });

    return res.json({
      authUrl,
      sessionId,
      message: "App registration completed successfully",
    });
  } catch (error) {
    console.error("getAuthUrl error:", error);
    return res.status(500).json({
      error: "Failed to generate auth URL",
      details: error.message,
    });
  }
};

const handleRedirect = async (req, res) => {
  const { code, state, error: oauthError } = req.query;

  console.log("redirecting....");
  if (oauthError || !code || !state) {
    console.error("OAuth error or missing params:", { oauthError, hasCode: !!code, hasState: !!state });
    return res.status(500).json({ message: "OAuth error or missing parameters" });
  }

  try {
    const sessionId = state;
    
    // Try to find session data from multiple sources
    let sessionData = oauthSessions.get(sessionId);
    let appConfig = null;
    let tenantId = null;

    if (sessionData) {
      // Found in oauthSessions (from POST /auth/connect flow)
      appConfig = sessionData.appConfig;
      tenantId = sessionData.tenantId;
    } else if (streamSessions && streamSessions.get(sessionId)) {
      // Found in streamSessions (from SSE /stream/azure flow)
      const streamData = streamSessions.get(sessionId);
      appConfig = streamData.appConfig;
      tenantId = streamData.tenantId;
      console.log("Found session in streamSessions");
    } else {
      // Try to load from saved file
      const savedConfig = await azureCliService.loadAppConfig(`pending_${sessionId}`);
      if (savedConfig) {
        appConfig = savedConfig;
        tenantId = savedConfig.tenantId;
        console.log("Loaded session from saved file");
      }
    }

    if (!appConfig) {
      console.error("No session found for:", sessionId);
      return res.status(400).json({ message: "Session expired or invalid. Please try again." });
    }

    console.log("Processing OAuth redirect for session:", sessionId);

    const msalConfig = {
      auth: {
        clientId: appConfig.clientId,
        clientSecret: appConfig.clientSecret,
        authority: `https://login.microsoftonline.com/organizations`,
      },
    };

    const cca = new ConfidentialClientApplication(msalConfig);

    const tokenResponse = await cca.acquireTokenByCode({
      code,
      scopes,
      redirectUri,
    });

    const tokenCache = cca.getTokenCache().serialize();
    const parsedCache = JSON.parse(tokenCache);

    const rtKey = Object.keys(parsedCache.RefreshToken || {}).find(
      (key) =>
        parsedCache.RefreshToken[key].home_account_id ===
        tokenResponse.account.homeAccountId
    );

    const refreshToken = rtKey ? parsedCache.RefreshToken[rtKey]?.secret : null;
    const userEmail = tokenResponse.account.username;

    console.log("Token acquired for:", userEmail);

    // Save account to database
    await upsertAccount({
      email: userEmail,
      tenant_id: tenantId,
      client_id: appConfig.clientId,
      client_secret: appConfig.clientSecret,
      redirect_uri: redirectUri,
      access_token: tokenResponse.accessToken,
      token_expires: tokenResponse.expiresOn?.toISOString(),
      refresh_token: refreshToken,
    });

    console.log("Account saved to database:", userEmail);

    // Save profile file
    const profileDir = path.join(__dirname, "../profiles");
    if (!fs.existsSync(profileDir)) fs.mkdirSync(profileDir, { recursive: true });

    const iniPath = path.join(profileDir, `${userEmail}.ini`);
    fs.writeFileSync(
      iniPath,
      [
        `client_email=${userEmail}`,
        `client_id=${appConfig.clientId}`,
        `client_secret=${appConfig.clientSecret}`,
        `tenant=${tenantId}`,
        `redirect_uri=${redirectUri}`,
        `access_token=${tokenResponse.accessToken}`,
        `refresh_token=${refreshToken}`,
        `token_expires=${tokenResponse.expiresOn?.toISOString()}`,
      ].join("\n")
    );

    // Clean up sessions
    oauthSessions.delete(sessionId);
    if (streamSessions) streamSessions.delete(sessionId);
    
    // Clean up temp file
    try {
      await azureCliService.deleteAppConfig(`pending_${sessionId}`);
    } catch (e) {}

    console.log("OAuth flow completed successfully for:", userEmail);

    // Redirect to frontend
    return res.redirect(`${process.env.FRONTEND_URL}/`);

  } catch (error) {
    console.error("Token exchange failed:", error);
    return res.status(500).json({ message: "Token exchange failed: " + error.message });
  }
};

setInterval(() => {
  const now = new Date();
  for (const [sessionId, sessionData] of oauthSessions.entries()) {
    if (sessionData.createdAt < new Date(now - 10 * 60000)) {
      oauthSessions.delete(sessionId);
    }
  }
}, 60000);

module.exports = { getAuthUrl, handleRedirect };
