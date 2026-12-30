const router = require("express").Router();
const controller = require("../controllers/notificationController");
const { authenticate } = require("../middleware/authMiddleware");

router.use(authenticate);
router.get("/", controller.list);
router.patch("/:id/read", controller.markRead);
router.delete("/:id", controller.remove);

module.exports = router;
