const User = require("../models/User");
const {
  uploadToCloudinary,
  deleteFromCloudinary,
} = require("../config/cloudinary");
const { sanitizeUser } = require("../utils/validators");

/**
 * Get current user profile
 * GET /api/users/profile
 */
const getProfile = async (req, res, next) => {
  try {
    const user = await User.findById(req.user._id)
      .populate("friends", "firstName lastName profilePicture")
      .populate("friendRequests.from", "firstName lastName profilePicture");

    res.status(200).json({
      success: true,
      data: sanitizeUser(user),
    });
  } catch (error) {
    next(error);
  }
};

/**
 * Update user profile
 * PUT /api/users/profile
 */
const updateProfile = async (req, res, next) => {
  try {
    const { firstName, lastName, bio, dateOfBirth, gender } = req.body;

    const user = await User.findById(req.user._id);

    if (firstName) user.firstName = firstName;
    if (lastName) user.lastName = lastName;
    if (bio !== undefined) user.bio = bio;
    if (dateOfBirth) user.dateOfBirth = dateOfBirth;
    if (gender) user.gender = gender;

    await user.save();

    res.status(200).json({
      success: true,
      message: "Profile updated successfully",
      data: sanitizeUser(user),
    });
  } catch (error) {
    next(error);
  }
};

/**
 * Update profile picture
 * PUT /api/users/profile-picture
 */
const updateProfilePicture = async (req, res, next) => {
  try {
    if (!req.file) {
      return res.status(400).json({
        success: false,
        message: "Profile picture is required",
      });
    }

    const user = await User.findById(req.user._id);

    // Delete old profile picture from Cloudinary (if not default)
    if (user.profilePicture.publicId) {
      try {
        await deleteFromCloudinary(user.profilePicture.publicId, "image");
      } catch (error) {
        console.error("Failed to delete old profile picture:", error);
      }
    }

    // Upload new profile picture
    const uploadResult = await uploadToCloudinary(
      req.file.buffer || req.file.path,
      "social-media/profiles",
      "image"
    );

    user.profilePicture = {
      url: uploadResult.url,
      publicId: uploadResult.publicId,
    };

    await user.save();

    res.status(200).json({
      success: true,
      message: "Profile picture updated successfully",
      data: { profilePicture: user.profilePicture },
    });
  } catch (error) {
    next(error);
  }
};

/**
 * Get user by ID
 * GET /api/users/:id
 */
const getUserById = async (req, res, next) => {
  try {
    const user = await User.findById(req.params.id)
      .select(
        "-password -refreshToken -resetPasswordToken -resetPasswordExpires"
      )
      .populate("friends", "firstName lastName profilePicture");

    if (!user || !user.isActive) {
      return res.status(404).json({
        success: false,
        message: "User not found",
      });
    }

    res.status(200).json({
      success: true,
      data: user,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * Search users
 * GET /api/users/search?q=query
 */
const searchUsers = async (req, res, next) => {
  try {
    const { q } = req.query;

    if (!q || q.trim().length === 0) {
      return res.status(400).json({
        success: false,
        message: "Search query is required",
      });
    }

    const users = await User.find({
      $or: [
        { firstName: { $regex: q, $options: "i" } },
        { lastName: { $regex: q, $options: "i" } },
        { email: { $regex: q, $options: "i" } },
      ],
      isActive: true,
    })
      .select("firstName lastName email profilePicture bio")
      .limit(20);

    res.status(200).json({
      success: true,
      data: users,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * Send friend request
 * POST /api/users/:id/friend-request
 */
const sendFriendRequest = async (req, res, next) => {
  try {
    const targetUserId = req.params.id;
    const currentUserId = req.user._id;

    if (targetUserId === currentUserId.toString()) {
      return res.status(400).json({
        success: false,
        message: "Cannot send friend request to yourself",
      });
    }

    const targetUser = await User.findById(targetUserId);

    if (!targetUser || !targetUser.isActive) {
      return res.status(404).json({
        success: false,
        message: "User not found",
      });
    }

    // Check if already friends
    if (targetUser.friends.includes(currentUserId)) {
      return res.status(400).json({
        success: false,
        message: "Already friends with this user",
      });
    }

    // Check if request already sent
    const existingRequest = targetUser.friendRequests.find(
      (req) => req.from.toString() === currentUserId.toString()
    );

    if (existingRequest) {
      return res.status(400).json({
        success: false,
        message: "Friend request already sent",
      });
    }

    // Add friend request
    targetUser.friendRequests.push({ from: currentUserId });
    await targetUser.save();

    // Create notification
    const notificationService = require("../services/notificationService");
    await notificationService.createNotification(
      targetUserId,
      currentUserId,
      "friend_request"
    );

    res.status(200).json({
      success: true,
      message: "Friend request sent successfully",
    });
  } catch (error) {
    next(error);
  }
};

/**
 * Accept friend request
 * POST /api/users/friend-request/:requestId/accept
 */
const acceptFriendRequest = async (req, res, next) => {
  try {
    const { requestId } = req.params;
    const currentUser = await User.findById(req.user._id);

    // Find the friend request
    const requestIndex = currentUser.friendRequests.findIndex(
      (req) => req._id.toString() === requestId
    );

    if (requestIndex === -1) {
      return res.status(404).json({
        success: false,
        message: "Friend request not found",
      });
    }

    const senderId = currentUser.friendRequests[requestIndex].from;

    // Add to friends list (both users)
    currentUser.friends.push(senderId);
    currentUser.friendRequests.splice(requestIndex, 1);
    await currentUser.save();

    const sender = await User.findById(senderId);
    sender.friends.push(currentUser._id);
    await sender.save();

    // Create notification
    const notificationService = require("../services/notificationService");
    await notificationService.createNotification(
      senderId,
      currentUser._id,
      "friend_accept"
    );

    res.status(200).json({
      success: true,
      message: "Friend request accepted",
    });
  } catch (error) {
    next(error);
  }
};

/**
 * Reject friend request
 * DELETE /api/users/friend-request/:requestId
 */
const rejectFriendRequest = async (req, res, next) => {
  try {
    const { requestId } = req.params;
    const currentUser = await User.findById(req.user._id);

    const requestIndex = currentUser.friendRequests.findIndex(
      (req) => req._id.toString() === requestId
    );

    if (requestIndex === -1) {
      return res.status(404).json({
        success: false,
        message: "Friend request not found",
      });
    }

    currentUser.friendRequests.splice(requestIndex, 1);
    await currentUser.save();

    res.status(200).json({
      success: true,
      message: "Friend request rejected",
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getProfile,
  updateProfile,
  updateProfilePicture,
  getUserById,
  searchUsers,
  sendFriendRequest,
  acceptFriendRequest,
  rejectFriendRequest,
};
