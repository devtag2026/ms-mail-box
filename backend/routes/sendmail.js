// backend/routes/sendmail.js
import express from "express";
import nodemailer from "nodemailer";
import { sendGraphEmail } from "../services/graph.js";
import {
  getSMTPProfiles,
  getOutlookProfiles
} from "../services/storage.js";

const router = express.Router();

/* ============================================================
   SMTP SENDER
============================================================ */
async function sendViaSMTP(payload) {
  const { smtpProfileId, to, subject, html, from } = payload;

  const smtpProfiles = getSMTPProfiles();
  const profile = smtpProfiles.find(p => p.id === smtpProfileId);

  if (!profile) {
    throw new Error("SMTP profile not found");
  }

  const transporter = nodemailer.createTransport({
    host: profile.host,
    port: parseInt(profile.port),
    secure: profile.port === "465",
    auth: {
      user: profile.username,
      pass: profile.password
    },
    tls: { rejectUnauthorized: false }
  });

  return await transporter.sendMail({
    from,
    to,
    subject,
    html
  });
}

/* ============================================================
   GRAPH SENDER
============================================================ */
async function sendViaGraph(payload) {
  const { outlookEmail, to, subject, html } = payload;

  const outlookProfiles = getOutlookProfiles();
  const profile = outlookProfiles.find(p => p.email === outlookEmail);

  if (!profile) {
    throw new Error("Outlook profile not found");
  }

  return await sendGraphEmail({
    from: outlookEmail,
    accessToken: profile.accessToken,
    refreshToken: profile.refreshToken,
    to,
    subject,
    html
  });
}

/* ============================================================
   MAIN SEND ROUTE
============================================================ */
router.post("/", async (req, res) => {
  try {
    const payload = req.body;

    if (!payload.to || !payload.subject || !payload.html) {
      return res.status(400).json({
        success: false,
        error: "Missing required fields"
      });
    }

    let result;

    if (payload.method === "smtp") {
      result = await sendViaSMTP(payload);
    }

    else if (payload.method === "graph") {
      result = await sendViaGraph(payload);
    }

    else {
      return res.status(400).json({
        success: false,
        error: "Unknown send method"
      });
    }

    res.json({ success: true, result });

  } catch (err) {
    console.error("Send Mail Error:", err);
    res.status(500).json({
      success: false,
      error: err.message || "Send failed"
    });
  }
});

export default router;
