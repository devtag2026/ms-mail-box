const router = require("express").Router();
const { spawn } = require("child_process");
const { v4: uuidv4 } = require("uuid");
const { AzureCliService } = require("../../services/azure-cli.service");

const azureCliService = new AzureCliService();

let loginInProgress = false;

// Shared session storage (exported for use by auth controller)
const streamSessions = new Map();

router.get("/azure", async (req, res) => {
  console.log("Azure login request received");

  if (loginInProgress) {
    console.log("Azure login already running");
    res.setHeader("Content-Type", "text/event-stream");
    res.write(`data: ${JSON.stringify({ line: "Login already in progress" })}\n\n`);
    return;
  }

  loginInProgress = true;

  res.setHeader("Content-Type", "text/event-stream");
  res.setHeader("Cache-Control", "no-cache");
  res.setHeader("Connection", "keep-alive");
  res.flushHeaders();

  console.log("Azure SSE stream opened");

  const send = (line) => {
    res.write(`data: ${JSON.stringify({ line })}\n\n`);
  };

  const sendConsentUrl = (consentUrl) => {
    res.write(`data: ${JSON.stringify({ consentUrl })}\n\n`);
  };

  const pushChunk = (chunk, channel) => {
    const text = chunk.toString();
    text.split(/\r?\n/).filter(Boolean).forEach((line) => {
      console.log(`[az ${channel}] ${line}`);
      send(line);
    });
  };

  send("Starting Azure Device Login...");
  console.log("Spawning Azure CLI device login");

  const login = spawn(
    "az",
    ["login", "--use-device-code", "--allow-no-subscriptions"],
    { 
      env: process.env,
      shell: true
    }
  );

  login.on("error", (err) => {
    console.error("Failed to spawn Azure CLI:", err);
    loginInProgress = false;

    send(`Failed to start Azure CLI: ${err.code || ""} ${err.message}`);
    send("__DONE__");
    return res.end();
  });

  login.stdout.on("data", (data) => pushChunk(data, "stdout"));
  login.stderr.on("data", (data) => pushChunk(data, "stderr"));

  login.on("close", async (code) => {
    console.log(`Azure CLI login process closed with code ${code}`);
    loginInProgress = false;

    if (code !== 0) {
      send("Azure login failed.");
      send("__DONE__");
      return res.end();
    }

    send("Azure Login Successful.");

    try {
      // Step 1: Get tenant ID
      const tenantId = await azureCliService.ensureAzureLogin();
      send(`Tenant ID: ${tenantId}`);

      // Step 2: Create app registration with delegated permissions
      send("Creating Azure App Registration...");
      const appConfig = await azureCliService.createAppRegistration(tenantId);
      send(`Client ID: ${appConfig.clientId}`);
      send("App Registration created with delegated permissions!");

      // Step 3: Generate consent URL (user consent, not admin)
      const sessionId = uuidv4();
      const consentUrl = azureCliService.generateAuthUrl(
        appConfig.clientId,
        tenantId,
        sessionId
      );

      // Store session for later use by auth redirect handler
      streamSessions.set(sessionId, {
        appConfig,
        tenantId,
        createdAt: new Date()
      });

      // Also save to file as backup
      await azureCliService.saveAppConfig(`pending_${sessionId}`, {
        ...appConfig,
        tenantId,
        sessionId
      });

      send("Click the Consent Link below to authorize the app:");
      sendConsentUrl(consentUrl);

      send("Azure setup complete.");
      send("__DONE__");
    } catch (err) {
      send("Azure Setup Error: " + err.message);
      send("__DONE__");
    }

    res.end();
  });

  req.on("close", () => {
    console.log("SSE connection closed by client");
    loginInProgress = false;

    if (login && !login.killed) {
      try {
        login.kill("SIGINT");
      } catch {}
    }
  });
});

// Export session storage for auth controller
module.exports = router;
module.exports.streamSessions = streamSessions;
