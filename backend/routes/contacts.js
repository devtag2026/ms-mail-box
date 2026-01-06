// backend/routes/contacts.js
import express from "express";
import {
  getContacts as graphGetContacts
} from "../services/graph.js";
import { getOutlookProfiles } from "../services/storage.js";

const router = express.Router();

/* ============================================================
   GET CONTACTS FOR OUTLOOK ACCOUNT
============================================================ */
router.get("/:email", async (req, res) => {
  try {
    const { email } = req.params;

    const profiles = getOutlookProfiles();
    const profile = profiles.find(p => p.email === email);

    if (!profile) {
      return res.status(404).json({
        success: false,
        error: "Outlook profile not found"
      });
    }

    const result = await graphGetContacts(profile.accessToken, email);

    res.json(result);

  } catch (err) {
    console.error("Contacts route error:", err);
    res.status(500).json({
      success: false,
      error: err.message
    });
  }
});

export default router;
