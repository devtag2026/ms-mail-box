const express = require("express");
const { getAllEmails } = require("../../controllers/email.controller");
const router = express.Router();

router.get("/getAllEmails", getAllEmails);

module.exports = router;
