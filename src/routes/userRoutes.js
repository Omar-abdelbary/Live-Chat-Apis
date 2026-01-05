const express = require("express");
const router = express.Router();
const userController = require("../controllers/userController");
const { authenticate } = require("../middleware/auth");
const {
  uploadProfilePicture,
  handleMulterError,
} = require("../middleware/upload");
const { validateObjectId } = require("../middleware/validation");

// All routes require authentication
router.use(authenticate);

// Profile routes
router.get("/profile", userController.getProfile);
router.put("/profile", userController.updateProfile);
router.put(
  "/profile-picture",
  uploadProfilePicture,
  handleMulterError,
  userController.updateProfilePicture
);

// User routes
router.get("/search", userController.searchUsers);
router.get("/:id", validateObjectId("id"), userController.getUserById);

// Friend request routes
router.post(
  "/:id/friend-request",
  validateObjectId("id"),
  userController.sendFriendRequest
);
router.post(
  "/friend-request/:requestId/accept",
  validateObjectId("requestId"),
  userController.acceptFriendRequest
);
router.delete(
  "/friend-request/:requestId",
  validateObjectId("requestId"),
  userController.rejectFriendRequest
);

module.exports = router;
