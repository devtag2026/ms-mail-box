/* ============================================================
   backend/index.js
============================================================ */
const express = require("express");
const bodyParser = require("body-parser");
const cors = require("cors");
const path = require("path");
const routes = require("./routes");
require("dotenv").config();

const appConfig = require("./config/app.config");
const { startPolling } = require("./services/email-poller");

const app = express();

/* ============================================================
   SSE TUNING
============================================================ */
app.set("etag", false);

app.use((req, res, next) => {
  res.setHeader("X-Accel-Buffering", "no");
  res.setHeader("Cache-Control", "no-cache");
  next();
});

setInterval(() => {}, 15000).unref();

/* ============================================================
   BODY PARSER / CORS
============================================================ */
app.use(bodyParser.json());

const corsOptions = {
  origin: (origin, callback) => callback(null, true),
  methods: "GET,POST,PUT,DELETE",
  allowedHeaders: "Content-Type,Authorization",
  credentials: true,
};

app.use(cors(corsOptions));
app.options("*", cors(corsOptions));

/* ============================================================
   SSE STREAM ROUTE
============================================================ */
app.use("/api/v1/stream", require("./routes/v1/stream.route"));

/* ============================================================
   STATIC UPLOADS
============================================================ */
app.use("/uploads", express.static(path.join(__dirname, "uploads")));

/* ============================================================
   STATIC FRONTEND
============================================================ */
const frontendPath = path.join(__dirname, "public"); 
app.use(express.static(frontendPath));

app.get("*", (req, res, next) => {
  if (req.originalUrl.startsWith("/api")) return next();
  res.sendFile(path.join(frontendPath, "index.html"));
});

/* ============================================================
   API ROUTES
============================================================ */
app.use("/api/v1", routes);

/* ============================================================
   EMAIL POLLER
============================================================ */
startPolling();

/* ============================================================
   START SERVER
============================================================ */
const PORT = process.env.PORT || appConfig.app.port || 8000;

const server = app.listen(PORT, () => {
  console.log(`Server is running on port ${PORT}`);
});

server.keepAliveTimeout = 1000 * 60 * 60 * 2;
server.headersTimeout = 1000 * 60 * 60 * 2;

server.on("connection", (socket) => {
  socket.setKeepAlive(true, 10000);
  socket.setNoDelay(true);
});

module.exports = app;
