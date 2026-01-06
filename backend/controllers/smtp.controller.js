const nodemailer = require("nodemailer");
const { db } = require("../config/db.config");

// Load SMTP config
const getSMTPConfig = (req, res) => {
  const row = db.prepare(`SELECT * FROM smtp_settings WHERE id = 1`).get();
  res.json(row || {});
};

// Save/Update config
const updateSMTPConfig = (req, res) => {
  const {
    smtpHost, smtpPort, smtpUsername, smtpPassword,
    smtpSecure, fromName, fromEmail, targetEmail
  } = req.body;

  const stmt = db.prepare(`
    INSERT INTO smtp_settings (
      id, smtpHost, smtpPort, smtpUsername, smtpPassword,
      smtpSecure, fromName, fromEmail, targetEmail
    ) VALUES (
      1, @smtpHost, @smtpPort, @smtpUsername, @smtpPassword,
      @smtpSecure, @fromName, @fromEmail, @targetEmail
    ) ON CONFLICT(id) DO UPDATE SET
      smtpHost=@smtpHost, smtpPort=@smtpPort, smtpUsername=@smtpUsername,
      smtpPassword=@smtpPassword, smtpSecure=@smtpSecure,
      fromName=@fromName, fromEmail=@fromEmail, targetEmail=@targetEmail
  `);

  stmt.run({
    smtpHost, smtpPort, smtpUsername, smtpPassword,
    smtpSecure, fromName, fromEmail, targetEmail
  });

  res.json({ success: true });
};

// Toggle forwarding
const toggleForwarding = (req, res) => {
  const { enabled } = req.body;

  db.prepare(`UPDATE smtp_settings SET forwardingEnabled = ? WHERE id = 1`).run(enabled ? 1 : 0);
  res.json({ success: true });
};

// Test SMTP
const testSMTP = async (req, res) => {
  const {
    smtpHost, smtpPort, smtpUsername, smtpPassword,
    smtpSecure, fromName, fromEmail, testEmail
  } = req.body;

  try {
    const transporter = nodemailer.createTransport({
      host: smtpHost,
      port: Number(smtpPort),
      secure: smtpSecure === "ssl",
      auth: {
        user: smtpUsername,
        pass: smtpPassword
      },
      tls: smtpSecure === "tls" ? { rejectUnauthorized: false } : undefined
    });

    await transporter.sendMail({
      from: `"${fromName || smtpUsername}" <${fromEmail || smtpUsername}>`,
      to: testEmail,
      subject: "SMTP Test",
      text: "This is a test email from your SMTP settings."
    });

    res.json({ success: true });
  } catch (error) {
    console.error("SMTP Test Failed", error);
    res.json({ success: false, error: error.message });
  }
};

module.exports = {
  getSMTPConfig,
  updateSMTPConfig,
  toggleForwarding,
  testSMTP
};
