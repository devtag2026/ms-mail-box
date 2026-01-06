import express from "express";
import { extractContacts } from "../services/contacts.js";

const router = express.Router();

router.post("/extract", async (req, res) => {
  const { email, filter } = req.body;
  const result = await extractContacts(email, filter);
  res.json(result);
});

export default router;
