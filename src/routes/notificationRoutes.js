const express = require("express");
const router = express.Router();
const notificationController = require("../controllers/notificationController");
const { authenticate } = require("../middleware/auth");
const { validateObjectId } = require("../middleware/validation");

// All routes require authentication
router.use(authenticate);

// Notification routes
router.get("/", notificationController.getNotifications);
router.get("/unread-count", notificationController.getUnreadCount);
router.put("/read-all", notificationController.markAllAsRead);
router.put(
  "/:id/read",
  validateObjectId("id"),
  notificationController.markAsRead
);
router.delete(
  "/:id",
  validateObjectId("id"),
  notificationController.deleteNotification
);

module.exports = router;
