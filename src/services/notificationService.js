const Notification = require("../models/Notification");
const { getPaginationMeta } = require("../utils/validators");

/**
 * Create a notification
 */
const createNotification = async (recipientId, senderId, type, data = {}) => {
  // Don't create notification if user is notifying themselves
  if (recipientId.toString() === senderId.toString()) {
    return null;
  }

  // Generate message based on type
  const User = require("../models/User");
  const sender = await User.findById(senderId);
  const senderName = sender.fullName;

  let message = "";
  switch (type) {
    case "like":
      message = `${senderName} liked your post`;
      break;
    case "comment":
      message = `${senderName} commented on your post`;
      break;
    case "message":
      message = `${senderName} sent you a message`;
      break;
    case "friend_request":
      message = `${senderName} sent you a friend request`;
      break;
    case "friend_accept":
      message = `${senderName} accepted your friend request`;
      break;
    case "share":
      message = `${senderName} shared your post`;
      break;
    default:
      message = `${senderName} interacted with your content`;
  }

  const notification = await Notification.create({
    recipient: recipientId,
    sender: senderId,
    type,
    message,
    relatedPost: data.postId || null,
    relatedComment: data.commentId || null,
  });

  await notification.populate("sender", "firstName lastName profilePicture");

  return notification;
};

/**
 * Get user notifications
 */
const getNotifications = async (userId, page = 1, limit = 20) => {
  const skip = (page - 1) * limit;

  const notifications = await Notification.find({
    recipient: userId,
  })
    .sort({ createdAt: -1 })
    .skip(skip)
    .limit(limit)
    .populate("sender", "firstName lastName profilePicture")
    .populate("relatedPost", "content media")
    .populate("relatedComment", "content");

  const total = await Notification.countDocuments({
    recipient: userId,
  });

  const unreadCount = await Notification.countDocuments({
    recipient: userId,
    read: false,
  });

  return {
    notifications,
    unreadCount,
    pagination: getPaginationMeta(total, page, limit),
  };
};

/**
 * Mark notification as read
 */
const markAsRead = async (notificationId, userId) => {
  const notification = await Notification.findById(notificationId);

  if (!notification) {
    throw new Error("Notification not found");
  }

  // Only recipient can mark as read
  if (notification.recipient.toString() !== userId.toString()) {
    throw new Error("You are not authorized to mark this notification as read");
  }

  notification.read = true;
  notification.readAt = new Date();
  await notification.save();

  return notification;
};

/**
 * Mark all notifications as read
 */
const markAllAsRead = async (userId) => {
  await Notification.updateMany(
    {
      recipient: userId,
      read: false,
    },
    {
      read: true,
      readAt: new Date(),
    }
  );

  return { message: "All notifications marked as read" };
};

/**
 * Delete notification
 */
const deleteNotification = async (notificationId, userId) => {
  const notification = await Notification.findById(notificationId);

  if (!notification) {
    throw new Error("Notification not found");
  }

  // Only recipient can delete
  if (notification.recipient.toString() !== userId.toString()) {
    throw new Error("You are not authorized to delete this notification");
  }

  await notification.deleteOne();

  return { message: "Notification deleted successfully" };
};

/**
 * Get unread notifications count
 */
const getUnreadCount = async (userId) => {
  const count = await Notification.countDocuments({
    recipient: userId,
    read: false,
  });

  return { unreadCount: count };
};

module.exports = {
  createNotification,
  getNotifications,
  markAsRead,
  markAllAsRead,
  deleteNotification,
  getUnreadCount,
};
