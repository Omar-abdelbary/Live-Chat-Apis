const express = require("express");
const router = express.Router();
const chatController = require("../controllers/chatController");
const { authenticate } = require("../middleware/auth");
const {
  validateMessage,
  validateObjectId,
} = require("../middleware/validation");

// All routes require authentication
router.use(authenticate);

// Chat routes
router.get("/conversations", chatController.getConversations);
router.get(
  "/conversations/:userId",
  validateObjectId("userId"),
  chatController.getConversation
);
router.post("/messages", validateMessage, chatController.sendMessage);
router.put(
  "/messages/:id/read",
  validateObjectId("id"),
  chatController.markAsRead
);
router.put(
  "/conversations/:userId/read",
  validateObjectId("userId"),
  chatController.markConversationAsRead
);
router.delete(
  "/messages/:id",
  validateObjectId("id"),
  chatController.deleteMessage
);
router.get("/unread-count", chatController.getUnreadCount);

module.exports = router;
