const { verifyAccessToken } = require("../utils/jwt");
const User = require("../models/User");

/**
 * Socket.io chat handler
 * Manages real-time messaging between users
 */
const chatHandler = (io) => {
  // Store online users
  const onlineUsers = new Map(); // userId -> socketId

  io.on("connection", async (socket) => {
    console.log("🔌 New socket connection:", socket.id);

    // Authenticate socket connection
    const token = socket.handshake.auth.token;

    if (!token) {
      console.log("❌ No token provided");
      socket.disconnect();
      return;
    }

    try {
      const decoded = verifyAccessToken(token);
      const user = await User.findById(decoded.userId);

      if (!user) {
        console.log("❌ User not found");
        socket.disconnect();
        return;
      }

      // Store user connection
      socket.userId = user._id.toString();
      onlineUsers.set(socket.userId, socket.id);

      console.log(`✅ User authenticated: ${user.fullName} (${socket.userId})`);

      // Join user's personal room
      socket.join(socket.userId);

      // Emit online status to friends
      socket.broadcast.emit("user_online", { userId: socket.userId });

      /**
       * Join a conversation room
       */
      socket.on("join_conversation", (data) => {
        const { otherUserId } = data;
        const roomId = [socket.userId, otherUserId].sort().join("_");
        socket.join(roomId);
        console.log(
          `📥 User ${socket.userId} joined conversation room: ${roomId}`
        );
      });

      /**
       * Send message
       */
      socket.on("send_message", async (data) => {
        try {
          const { receiverId, content, tempId } = data;

          // Emit to receiver if online
          const receiverSocketId = onlineUsers.get(receiverId);
          if (receiverSocketId) {
            io.to(receiverSocketId).emit("new_message", {
              senderId: socket.userId,
              content,
              createdAt: new Date(),
              tempId,
            });
          }

          // Emit back to sender for confirmation
          socket.emit("message_sent", {
            tempId,
            success: true,
          });

          console.log(`💬 Message sent from ${socket.userId} to ${receiverId}`);
        } catch (error) {
          console.error("Error sending message:", error);
          socket.emit("message_error", {
            tempId: data.tempId,
            error: error.message,
          });
        }
      });

      /**
       * Typing indicator
       */
      socket.on("typing", (data) => {
        const { receiverId, isTyping } = data;
        const receiverSocketId = onlineUsers.get(receiverId);

        if (receiverSocketId) {
          io.to(receiverSocketId).emit("user_typing", {
            userId: socket.userId,
            isTyping,
          });
        }
      });

      /**
       * Message read receipt
       */
      socket.on("message_read", (data) => {
        const { messageId, senderId } = data;
        const senderSocketId = onlineUsers.get(senderId);

        if (senderSocketId) {
          io.to(senderSocketId).emit("message_read_receipt", {
            messageId,
            readBy: socket.userId,
            readAt: new Date(),
          });
        }
      });

      /**
       * Disconnect handler
       */
      socket.on("disconnect", () => {
        console.log(`🔌 User disconnected: ${socket.userId}`);
        onlineUsers.delete(socket.userId);

        // Emit offline status to friends
        socket.broadcast.emit("user_offline", { userId: socket.userId });
      });
    } catch (error) {
      console.error("Socket authentication error:", error);
      socket.disconnect();
    }
  });

  return { onlineUsers };
};

module.exports = chatHandler;
