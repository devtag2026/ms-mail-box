const router = require("express").Router();
const controller = require("../../controllers/sender.controller");

/* Templates list */
router.get("/templates", controller.getTemplates);

/* Contacts */
router.get("/contacts/:accountId", controller.getContacts);

/* Test email */
router.post("/test", controller.sendTest);

/* Bulk send */
router.post("/send", controller.sendBulk);

module.exports = router;
