const router = require("express").Router();

const authRoutes = require("./v1/auth.route");
const accountRoutes = require("./v1/account.route");
const statsRoutes = require("./v1/stats.route");
const emailRoutes = require("./v1/email.route");
const smtpRoutes = require("./v1/smtp.route");

// Contacts Route
const contactsRoutes = require("./v1/contacts.route");

// Filters Route
const filterRoutes = require("./v1/filters.route");

// Sender Route
const senderRoutes = require("./v1/sender.route");

// Note: Stream route is registered directly in index.js to avoid SSE buffering issues

/* ============================================================
   REGISTER ALL ROUTES HERE
============================================================ */
router.use("/auth", authRoutes);
router.use("/account", accountRoutes);
router.use("/stats", statsRoutes);
router.use("/email", emailRoutes);
router.use("/smtp", smtpRoutes);

// Contacts
router.use("/contacts", contactsRoutes);

// Filters
router.use("/filters", filterRoutes);

// Sender
router.use("/sender", senderRoutes);

/* ============================================================
   EXPORT ONLY ONCE AFTER REGISTERING ROUTES
============================================================ */
module.exports = router;
