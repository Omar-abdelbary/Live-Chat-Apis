const Message = require("../models/Message");
const { getPaginationMeta } = require("../utils/validators");

/**
 * Send a message
 */
const sendMessage = async (senderId, receiverId, content) => {
  if (senderId === receiverId) {
    throw new Error("Cannot send message to yourself");
  }

  const message = await Message.create({
    sender: senderId,
    receiver: receiverId,
    content,
  });

  await message.populate("sender", "firstName lastName profilePicture");
  await message.populate("receiver", "firstName lastName profilePicture");

  return message;
};

/**
 * Get conversation between two users
 */
const getConversation = async (user1Id, user2Id, page = 1, limit = 50) => {
  const skip = (page - 1) * limit;

  const messages = await Message.find({
    $or: [
      { sender: user1Id, receiver: user2Id },
      { sender: user2Id, receiver: user1Id },
    ],
    isActive: true,
  })
    .sort({ createdAt: -1 })
    .skip(skip)
    .limit(limit)
    .populate("sender", "firstName lastName profilePicture")
    .populate("receiver", "firstName lastName profilePicture");

  const total = await Message.countDocuments({
    $or: [
      { sender: user1Id, receiver: user2Id },
      { sender: user2Id, receiver: user1Id },
    ],
    isActive: true,
  });

  return {
    messages: messages.reverse(), // Reverse to show oldest first
    pagination: getPaginationMeta(total, page, limit),
  };
};

/**
 * Get all conversations for a user
 */
const getConversations = async (userId) => {
  // Get all unique users the current user has chatted with
  const sentMessages = await Message.distinct("receiver", {
    sender: userId,
    isActive: true,
  });
  const receivedMessages = await Message.distinct("sender", {
    receiver: userId,
    isActive: true,
  });

  const uniqueUserIds = [...new Set([...sentMessages, ...receivedMessages])];

  // Get last message for each conversation
  const conversations = [];

  for (const otherUserId of uniqueUserIds) {
    const lastMessage = await Message.findOne({
      $or: [
        { sender: userId, receiver: otherUserId },
        { sender: otherUserId, receiver: userId },
      ],
      isActive: true,
    })
      .sort({ createdAt: -1 })
      .populate("sender", "firstName lastName profilePicture")
      .populate("receiver", "firstName lastName profilePicture");

    // Count unread messages
    const unreadCount = await Message.countDocuments({
      sender: otherUserId,
      receiver: userId,
      read: false,
      isActive: true,
    });

    if (lastMessage) {
      conversations.push({
        user:
          lastMessage.sender._id.toString() === userId.toString()
            ? lastMessage.receiver
            : lastMessage.sender,
        lastMessage,
        unreadCount,
      });
    }
  }

  // Sort by last message time
  conversations.sort(
    (a, b) => b.lastMessage.createdAt - a.lastMessage.createdAt
  );

  return conversations;
};

/**
 * Mark message as read
 */
const markAsRead = async (messageId, userId) => {
  const message = await Message.findById(messageId);

  if (!message) {
    throw new Error("Message not found");
  }

  // Only receiver can mark as read
  if (message.receiver.toString() !== userId.toString()) {
    throw new Error("You are not authorized to mark this message as read");
  }

  message.read = true;
  message.readAt = new Date();
  await message.save();

  return message;
};

/**
 * Mark all messages in a conversation as read
 */
const markConversationAsRead = async (userId, otherUserId) => {
  await Message.updateMany(
    {
      sender: otherUserId,
      receiver: userId,
      read: false,
      isActive: true,
    },
    {
      read: true,
      readAt: new Date(),
    }
  );

  return { message: "Conversation marked as read" };
};

/**
 * Delete message (soft delete)
 */
const deleteMessage = async (messageId, userId) => {
  const message = await Message.findById(messageId);

  if (!message) {
    throw new Error("Message not found");
  }

  // Only sender can delete
  if (message.sender.toString() !== userId.toString()) {
    throw new Error("You are not authorized to delete this message");
  }

  message.isActive = false;
  await message.save();

  return { message: "Message deleted successfully" };
};

/**
 * Get unread messages count
 */
const getUnreadCount = async (userId) => {
  const count = await Message.countDocuments({
    receiver: userId,
    read: false,
    isActive: true,
  });

  return { unreadCount: count };
};

module.exports = {
  sendMessage,
  getConversation,
  getConversations,
  markAsRead,
  markConversationAsRead,
  deleteMessage,
  getUnreadCount,
};
