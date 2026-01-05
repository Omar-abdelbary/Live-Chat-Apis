const mongoose = require("mongoose");

/**
 * Check if a string is a valid MongoDB ObjectId
 * @param {string} id - ID to validate
 * @returns {boolean} True if valid ObjectId
 */
const isValidObjectId = (id) => {
  return mongoose.Types.ObjectId.isValid(id);
};

/**
 * Check if user is the owner of a resource
 * @param {string} userId - Current user ID
 * @param {string} resourceOwnerId - Resource owner ID
 * @returns {boolean} True if user is owner
 */
const isOwner = (userId, resourceOwnerId) => {
  return userId.toString() === resourceOwnerId.toString();
};

/**
 * Sanitize user object (remove sensitive fields)
 * @param {object} user - User object
 * @returns {object} Sanitized user object
 */
const sanitizeUser = (user) => {
  const userObj = user.toObject ? user.toObject() : user;
  delete userObj.password;
  delete userObj.refreshToken;
  delete userObj.resetPasswordToken;
  delete userObj.resetPasswordExpires;
  return userObj;
};

/**
 * Calculate pagination metadata
 * @param {number} total - Total number of items
 * @param {number} page - Current page
 * @param {number} limit - Items per page
 * @returns {object} Pagination metadata
 */
const getPaginationMeta = (total, page, limit) => {
  const totalPages = Math.ceil(total / limit);
  return {
    total,
    page,
    limit,
    totalPages,
    hasNextPage: page < totalPages,
    hasPrevPage: page > 1,
  };
};

module.exports = {
  isValidObjectId,
  isOwner,
  sanitizeUser,
  getPaginationMeta,
};
