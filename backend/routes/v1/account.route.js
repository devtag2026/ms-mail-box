const {
  getAccounts,
  refreshToken,
  removeAccount,
} = require("../../controllers/account.controller");

const router = require("express").Router();

router.get("/getAccounts", getAccounts);
router.post("/refreshToken/:clientId", refreshToken);
router.delete("/:clientId", removeAccount);

module.exports = router;
