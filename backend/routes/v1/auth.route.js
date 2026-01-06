const {
  getAuthUrl,
  handleRedirect,
} = require("../../controllers/auth.controller");

const router = require("express").Router();

router.post("/connect", getAuthUrl);
router.get("/redirect", handleRedirect);

module.exports = router;
