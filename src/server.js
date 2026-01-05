require("dotenv").config();
const http = require("http");
const { Server } = require("socket.io");
const app = require("./app");
const connectDB = require("./config/database");
const chatHandler = require("./socket/chatHandler");
const notificationHandler = require("./socket/notificationHandler");

const PORT = process.env.PORT || 5000;

// Create HTTP server
const server = http.createServer(app);

// Initialize Socket.io
const io = new Server(server, {
  cors: {
    origin: process.env.FRONTEND_URL || "http://localhost:3000",
    credentials: true,
  },
});

// Initialize chat handler
const { onlineUsers } = chatHandler(io);

// Initialize notification handler
const notificationEmitter = notificationHandler(io, onlineUsers);

// Make notification emitter available globally
global.notificationEmitter = notificationEmitter;

// Connect to database
connectDB();

// Start server
server.listen(PORT, () => {
  console.log("=".repeat(50));
  console.log(
    `🚀 Server running in ${process.env.NODE_ENV || "development"} mode`
  );
  console.log(`📡 HTTP Server: http://localhost:${PORT}`);
  console.log(`🔌 Socket.io Server: ws://localhost:${PORT}`);
  console.log(`📊 Health Check: http://localhost:${PORT}/health`);
  console.log("=".repeat(50));
});

// Handle unhandled promise rejections
process.on("unhandledRejection", (err) => {
  console.error("❌ Unhandled Promise Rejection:", err);
  server.close(() => process.exit(1));
});

// Handle uncaught exceptions
process.on("uncaughtException", (err) => {
  console.error("❌ Uncaught Exception:", err);
  server.close(() => process.exit(1));
});

module.exports = server;
