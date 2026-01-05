const chatService = require("../services/chatService");
const notificationService = require("../services/notificationService");

/**
 * Get all conversations
 * GET /api/chat/conversations
 */
const getConversations = async (req, res, next) => {
  try {
    const conversations = await chatService.getConversations(req.user._id);

    res.status(200).json({
      success: true,
      data: conversations,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * Get conversation with specific user
 * GET /api/chat/conversations/:userId
 */
const getConversation = async (req, res, next) => {
  try {
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 50;

    const result = await chatService.getConversation(
      req.user._id,
      req.params.userId,
      page,
      limit
    );

    res.status(200).json({
      success: true,
      data: result,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * Send message
 * POST /api/chat/messages
 */
const sendMessage = async (req, res, next) => {
  try {
    const { receiverId, content } = req.body;

    const message = await chatService.sendMessage(
      req.user._id,
      receiverId,
      content
    );

    // Create notification
    await notificationService.createNotification(
      receiverId,
      req.user._id,
      "message"
    );

    res.status(201).json({
      success: true,
      message: "Message sent successfully",
      data: message,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * Mark message as read
 * PUT /api/chat/messages/:id/read
 */
const markAsRead = async (req, res, next) => {
  try {
    const message = await chatService.markAsRead(req.params.id, req.user._id);

    res.status(200).json({
      success: true,
      message: "Message marked as read",
      data: message,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * Mark conversation as read
 * PUT /api/chat/conversations/:userId/read
 */
const markConversationAsRead = async (req, res, next) => {
  try {
    const result = await chatService.markConversationAsRead(
      req.user._id,
      req.params.userId
    );

    res.status(200).json({
      success: true,
      message: result.message,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * Delete message
 * DELETE /api/chat/messages/:id
 */
const deleteMessage = async (req, res, next) => {
  try {
    const result = await chatService.deleteMessage(req.params.id, req.user._id);

    res.status(200).json({
      success: true,
      message: result.message,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * Get unread messages count
 * GET /api/chat/unread-count
 */
const getUnreadCount = async (req, res, next) => {
  try {
    const result = await chatService.getUnreadCount(req.user._id);

    res.status(200).json({
      success: true,
      data: result,
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getConversations,
  getConversation,
  sendMessage,
  markAsRead,
  markConversationAsRead,
  deleteMessage,
  getUnreadCount,
};
