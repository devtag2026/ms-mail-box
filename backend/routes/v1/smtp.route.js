const express = require("express");
const {
  getSMTPConfig,
  updateSMTPConfig,
  testSMTP,
  toggleForwarding,
} = require("../../controllers/smtp.controller");

const router = express.Router();

router.get("/getSMTPConfig", getSMTPConfig);
router.post("/updateSMTPConfig", updateSMTPConfig);
router.post("/test", testSMTP);
router.post("/toggle", toggleForwarding);

module.exports = router;
