const express = require("express");
const router = express.Router();
const authController = require("../controllers/authController");
const {
  uploadProfilePicture,
  handleMulterError,
} = require("../middleware/upload");
const {
  validateRegistration,
  validateLogin,
  validateEmail,
  validatePasswordReset,
} = require("../middleware/validation");
const { authenticate } = require("../middleware/auth");

// Public routes
router.post(
  "/register",
  uploadProfilePicture,
  handleMulterError,
  validateRegistration,
  authController.register
);
router.post("/login", validateLogin, authController.login);
router.post("/refresh", authController.refreshToken);
router.post("/forgot-password", validateEmail, authController.forgotPassword);
router.post(
  "/reset-password/:token",
  validatePasswordReset,
  authController.resetPassword
);

// Protected routes
router.post("/logout", authenticate, authController.logout);

module.exports = router;
