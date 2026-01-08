require("dotenv").config();

// Hardcoded redirect URI for Railway deployment
const RAILWAY_REDIRECT_URI = "https://ms-mail-box-production.up.railway.app/api/v1/auth/redirect";
const LOCAL_REDIRECT_URI = "http://localhost:8000/api/v1/auth/redirect";

module.exports = {
  app: {
    env: process.env.NODE_ENV || "production",
    port: process.env.PORT || 8000,
    jwtEncrypt: process.env.JWT_ENCRYPT,
  },
  mailbox: {
    client_id: process.env.MICROSOFT_CLIENT_ID,
    client_secret: process.env.MICROSOFT_CLIENT_SECRET,
    // Use Railway URL in production, localhost for development
    redirect_uri: process.env.NODE_ENV === "development" ? RAILWAY_REDIRECT_URI : LOCAL_REDIRECT_URI,
  },
};
