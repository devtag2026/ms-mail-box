// backend/services/storage.js
import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const DB_PATH = path.join(__dirname, "../data/profiles.json");

/* ======================================================
   Ensure database folder + file exists
====================================================== */
function init() {
  const dir = path.dirname(DB_PATH);

  if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });

  if (!fs.existsSync(DB_PATH)) {
    fs.writeFileSync(
      DB_PATH,
      JSON.stringify({ smtpProfiles: [], outlookProfiles: [] }, null, 2)
    );
  }
}

init();

/* ======================================================
   Read database
====================================================== */
export function readDB() {
  try {
    const raw = fs.readFileSync(DB_PATH, "utf8");
    return JSON.parse(raw);
  } catch (err) {
    console.error("[STORAGE] Failed to read DB:", err);
    return { smtpProfiles: [], outlookProfiles: [] };
  }
}

/* ======================================================
   Write database
====================================================== */
export function writeDB(data) {
  try {
    fs.writeFileSync(DB_PATH, JSON.stringify(data, null, 2));
    return true;
  } catch (err) {
    console.error("[STORAGE] Failed to write DB:", err);
    return false;
  }
}

/* ======================================================
   SMTP Profile Functions
====================================================== */
export function getSMTPProfiles() {
  return readDB().smtpProfiles;
}

export function addSMTPProfile(profile) {
  const db = readDB();
  db.smtpProfiles.push(profile);
  writeDB(db);
}

export function deleteSMTPProfile(id) {
  const db = readDB();
  db.smtpProfiles = db.smtpProfiles.filter((p) => p.id !== id);
  writeDB(db);
}

/* ======================================================
   Outlook/Graph Profile Functions
====================================================== */
export function getOutlookProfiles() {
  return readDB().outlookProfiles;
}

export function saveOutlookProfile(profile) {
  const db = readDB();

  // overwrite if exists
  const existing = db.outlookProfiles.findIndex((p) => p.email === profile.email);
  if (existing !== -1) db.outlookProfiles[existing] = profile;
  else db.outlookProfiles.push(profile);

  writeDB(db);
}

export function deleteOutlookProfile(email) {
  const db = readDB();
  db.outlookProfiles = db.outlookProfiles.filter((p) => p.email !== email);
  writeDB(db);
}
