const crypto = require("crypto");
const User = require("../models/User");
const { uploadToCloudinary } = require("../config/cloudinary");
const {
  generateAccessToken,
  generateRefreshToken,
  verifyRefreshToken,
} = require("../utils/jwt");
const { sendEmail } = require("../config/email");
const { passwordResetEmail, welcomeEmail } = require("../utils/emailTemplates");

/**
 * Register a new user
 */
const registerUser = async (userData, profilePictureFile) => {
  const { firstName, lastName, email, password } = userData;

  // Check if user already exists
  const existingUser = await User.findOne({ email });
  if (existingUser) {
    throw new Error("User with this email already exists");
  }

  // Upload profile picture to Cloudinary if provided
  let profilePicture = {
    url: "https://res.cloudinary.com/demo/image/upload/v1/default-avatar.png",
    publicId: null,
  };

  if (profilePictureFile) {
    const uploadResult = await uploadToCloudinary(
      profilePictureFile.path || profilePictureFile.buffer,
      "social-media/profiles",
      "image"
    );
    profilePicture = {
      url: uploadResult.url,
      publicId: uploadResult.publicId,
    };
  }

  // Create user
  const user = await User.create({
    firstName,
    lastName,
    email,
    password,
    profilePicture,
  });

  // Generate tokens
  const accessToken = generateAccessToken(user._id);
  const refreshToken = generateRefreshToken(user._id);

  // Save refresh token
  user.refreshToken = refreshToken;
  await user.save();

  // Send welcome email (async, don't wait)
  sendEmail({
    to: email,
    subject: "Welcome to Social Media App!",
    html: welcomeEmail(`${firstName} ${lastName}`),
  }).catch((err) => console.error("Failed to send welcome email:", err));

  // Return user without sensitive data
  const userObj = user.toObject();
  delete userObj.password;
  delete userObj.refreshToken;

  return {
    user: userObj,
    accessToken,
    refreshToken,
  };
};

/**
 * Login user
 */
const loginUser = async (email, password) => {
  // Find user with password field
  const user = await User.findOne({ email }).select("+password");

  if (!user) {
    throw new Error("Invalid email or password");
  }

  if (!user.isActive) {
    throw new Error("Account is deactivated");
  }

  // Check password
  const isPasswordValid = await user.comparePassword(password);
  if (!isPasswordValid) {
    throw new Error("Invalid email or password");
  }

  // Generate tokens
  const accessToken = generateAccessToken(user._id);
  const refreshToken = generateRefreshToken(user._id);

  // Save refresh token
  user.refreshToken = refreshToken;
  await user.save();

  // Return user without sensitive data
  const userObj = user.toObject();
  delete userObj.password;
  delete userObj.refreshToken;

  return {
    user: userObj,
    accessToken,
    refreshToken,
  };
};

/**
 * Refresh access token
 */
const refreshAccessToken = async (refreshToken) => {
  // Verify refresh token
  const decoded = verifyRefreshToken(refreshToken);

  // Find user and check if refresh token matches
  const user = await User.findById(decoded.userId).select("+refreshToken");

  if (!user || user.refreshToken !== refreshToken) {
    throw new Error("Invalid refresh token");
  }

  // Generate new access token
  const accessToken = generateAccessToken(user._id);

  return { accessToken };
};

/**
 * Initiate password reset
 */
const initiatePasswordReset = async (email) => {
  const user = await User.findOne({ email });

  if (!user) {
    // Don't reveal if user exists
    return {
      message: "If an account exists, a password reset link has been sent",
    };
  }

  // Generate reset token
  const resetToken = crypto.randomBytes(32).toString("hex");
  const hashedToken = crypto
    .createHash("sha256")
    .update(resetToken)
    .digest("hex");

  // Save hashed token and expiry
  user.resetPasswordToken = hashedToken;
  user.resetPasswordExpires = Date.now() + 3600000; // 1 hour
  await user.save();

  // Create reset link
  const resetLink = `${process.env.FRONTEND_URL}/reset-password/${resetToken}`;

  // Send email
  await sendEmail({
    to: email,
    subject: "Password Reset Request",
    html: passwordResetEmail(resetLink, user.fullName),
  });

  return { message: "Password reset link sent to email" };
};

/**
 * Reset password
 */
const resetPassword = async (token, newPassword) => {
  // Hash the token to compare with database
  const hashedToken = crypto.createHash("sha256").update(token).digest("hex");

  // Find user with valid token
  const user = await User.findOne({
    resetPasswordToken: hashedToken,
    resetPasswordExpires: { $gt: Date.now() },
  }).select("+resetPasswordToken +resetPasswordExpires");

  if (!user) {
    throw new Error("Invalid or expired reset token");
  }

  // Update password
  user.password = newPassword;
  user.resetPasswordToken = undefined;
  user.resetPasswordExpires = undefined;
  await user.save();

  return { message: "Password reset successful" };
};

/**
 * Logout user
 */
const logoutUser = async (userId) => {
  const user = await User.findById(userId);
  if (user) {
    user.refreshToken = undefined;
    await user.save();
  }
  return { message: "Logged out successfully" };
};

module.exports = {
  registerUser,
  loginUser,
  refreshAccessToken,
  initiatePasswordReset,
  resetPassword,
  logoutUser,
};
