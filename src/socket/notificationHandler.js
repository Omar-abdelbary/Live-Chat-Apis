/**
 * Socket.io notification handler
 * Manages real-time notifications for likes, comments, friend requests, etc.
 */
const notificationHandler = (io, onlineUsers) => {
  /**
   * Emit notification to a specific user
   * @param {string} userId - Recipient user ID
   * @param {object} notification - Notification data
   */
  const emitNotification = (userId, notification) => {
    const socketId = onlineUsers.get(userId.toString());

    if (socketId) {
      io.to(socketId).emit("new_notification", notification);
      console.log(`🔔 Notification sent to user ${userId}`);
    }
  };

  /**
   * Emit like notification
   */
  const emitLikeNotification = (recipientId, notification) => {
    emitNotification(recipientId, {
      type: "like",
      ...notification,
    });
  };

  /**
   * Emit comment notification
   */
  const emitCommentNotification = (recipientId, notification) => {
    emitNotification(recipientId, {
      type: "comment",
      ...notification,
    });
  };

  /**
   * Emit message notification
   */
  const emitMessageNotification = (recipientId, notification) => {
    emitNotification(recipientId, {
      type: "message",
      ...notification,
    });
  };

  /**
   * Emit friend request notification
   */
  const emitFriendRequestNotification = (recipientId, notification) => {
    emitNotification(recipientId, {
      type: "friend_request",
      ...notification,
    });
  };

  /**
   * Emit friend accept notification
   */
  const emitFriendAcceptNotification = (recipientId, notification) => {
    emitNotification(recipientId, {
      type: "friend_accept",
      ...notification,
    });
  };

  /**
   * Emit share notification
   */
  const emitShareNotification = (recipientId, notification) => {
    emitNotification(recipientId, {
      type: "share",
      ...notification,
    });
  };

  return {
    emitNotification,
    emitLikeNotification,
    emitCommentNotification,
    emitMessageNotification,
    emitFriendRequestNotification,
    emitFriendAcceptNotification,
    emitShareNotification,
  };
};

module.exports = notificationHandler;
