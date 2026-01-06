// backend/routes/profiles.js
import express from "express";
import {
  getSMTPProfiles,
  addSMTPProfile,
  deleteSMTPProfile,
  getOutlookProfiles,
  saveOutlookProfile,
  deleteOutlookProfile
} from "../services/storage.js";

const router = express.Router();

/* ======================================================
   SMTP PROFILES
====================================================== */

// Get all SMTP profiles
router.get("/smtp", (req, res) => {
  try {
    const profiles = getSMTPProfiles();
    res.json({ success: true, profiles });
  } catch (err) {
    res.status(500).json({ success: false, error: "Failed to load SMTP profiles" });
  }
});

// Save new SMTP profile
router.post("/smtp", (req, res) => {
  try {
    const profile = req.body;

    if (!profile.id || !profile.host || !profile.port || !profile.username) {
      return res.status(400).json({ success: false, error: "Invalid SMTP profile" });
    }

    addSMTPProfile(profile);
    res.json({ success: true, message: "SMTP profile saved" });
  } catch (err) {
    res.status(500).json({ success: false, error: "Failed to save SMTP profile" });
  }
});

// Delete SMTP profile
router.delete("/smtp/:id", (req, res) => {
  try {
    const { id } = req.params;
    deleteSMTPProfile(id);
    res.json({ success: true, message: "SMTP profile deleted" });
  } catch (err) {
    res.status(500).json({ success: false, error: "Failed to delete SMTP profile" });
  }
});

/* ======================================================
   OUTLOOK / GRAPH PROFILES
====================================================== */

// Get list of connected Outlook accounts
router.get("/outlook", (req, res) => {
  try {
    const profiles = getOutlookProfiles();
    res.json({ success: true, profiles });
  } catch (err) {
    res.status(500).json({ success: false, error: "Failed to load Outlook profiles" });
  }
});

// Save Outlook account (token storage)
router.post("/outlook", (req, res) => {
  try {
    const profile = req.body;

    if (!profile.email || !profile.accessToken || !profile.refreshToken) {
      return res.status(400).json({
        success: false,
        error: "Invalid Outlook profile payload"
      });
    }

    saveOutlookProfile(profile);

    res.json({ success: true, message: "Outlook profile saved" });
  } catch (err) {
    console.log("Failed to save profile:", err);
    res.status(500).json({ success: false, error: "Failed to save Outlook profile" });
  }
});

// Delete Outlook profile
router.delete("/outlook/:email", (req, res) => {
  try {
    const { email } = req.params;
    deleteOutlookProfile(email);
    res.json({ success: true, message: "Outlook profile deleted" });
  } catch (err) {
    res.status(500).json({ success: false, error: "Failed to delete Outlook profile" });
  }
});

export default router;
