const router = require("express").Router();
const controller = require("../../controllers/contacts.controller");

/* ============================================================
   ⭐ FOLDER LIST
   ============================================================ */
router.post("/folders", controller.getFolders);

/* ============================================================
   ⭐ NON-STREAM EXTRACTION (fallback)
   ============================================================ */
router.post("/extract", controller.extract);

/* ============================================================
   ⭐ STREAMING SSE EXTRACTION
   ============================================================ */
router.get("/stream", controller.stream);

/* ============================================================
   ⭐ CLEAN CONTACT SET
   ============================================================ */
router.post("/clean", controller.clean);

/* ============================================================
   ⭐ VALIDATE DOMAINS
   ============================================================ */
router.post("/validate", controller.validateDomains);

/* ============================================================
   ⭐ SAVE MERGED CONTACTS INTO DB (AFTER VALIDATION)
   ============================================================ */
router.post("/save", controller.saveToDB);

/* ============================================================
   ⭐ GET STORED CONTACTS FOR ACCOUNT (MERGED)
   ============================================================ */
router.get("/stored/:accountId", controller.getStored);

/* ============================================================
   EXPORT ROUTER (AFTER ALL ROUTES)
   ============================================================ */
module.exports = router;
