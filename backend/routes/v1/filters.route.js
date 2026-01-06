const router = require("express").Router();
const controller = require("../../controllers/filters.controller");

/* ============================================================
   ⭐ GET FILTERS + SETTINGS FOR SPECIFIC ACCOUNT
   ============================================================ */
router.get("/:accountId", controller.getFilters);

/* ============================================================
   ⭐ ADD FILTER RULE TO ACCOUNT
   ============================================================ */
router.post("/:accountId", controller.addFilter);

/* ============================================================
   ⭐ UPDATE SPECIFIC FILTER RULE
   ============================================================ */
router.put("/item/:id", controller.updateFilter);

/* ============================================================
   ⭐ DELETE FILTER RULE
   ============================================================ */
router.delete("/item/:id", controller.deleteFilter);

/* ============================================================
   ⭐ UPDATE FILTER SETTINGS (enable/mode)
   ============================================================ */
router.post("/settings/:accountId", controller.updateSettings);

module.exports = router;
