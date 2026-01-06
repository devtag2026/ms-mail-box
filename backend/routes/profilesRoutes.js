import express from "express";
import { listProfiles, deleteProfile, exportProfiles, importProfiles } from "../services/azure.js";

const router = express.Router();

router.get("/", async (req, res) => {
  res.json(await listProfiles());
});

router.delete("/:email", async (req, res) => {
  res.json(await deleteProfile(req.params.email));
});

router.get("/export/all", async (req, res) => {
  const file = await exportProfiles();
  res.download(file);
});

router.post("/import", async (req, res) => {
  const { data } = req.body;
  await importProfiles(data);
  res.json({ ok: true });
});

export default router;
