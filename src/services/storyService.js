const Story = require("../models/Story");
const {
  uploadToCloudinary,
  deleteFromCloudinary,
} = require("../config/cloudinary");
const { isOwner } = require("../utils/validators");

/**
 * Create a new story
 */
const createStory = async (userId, mediaFile, caption) => {
  if (!mediaFile) {
    throw new Error("Story must have media (image or video)");
  }

  // Upload media to Cloudinary
  const resourceType = mediaFile.mimetype.startsWith("video/")
    ? "video"
    : "image";
  const uploadResult = await uploadToCloudinary(
    mediaFile.buffer || mediaFile.path,
    "social-media/stories",
    resourceType
  );

  // Create story with 24-hour expiration
  const story = await Story.create({
    author: userId,
    media: {
      url: uploadResult.url,
      publicId: uploadResult.publicId,
      resourceType: uploadResult.resourceType,
      format: uploadResult.format,
    },
    caption: caption || "",
    expiresAt: new Date(Date.now() + 24 * 60 * 60 * 1000), // 24 hours
  });

  await story.populate("author", "firstName lastName profilePicture");

  return story;
};

/**
 * Get active stories from user and friends
 */
const getActiveStories = async (userId) => {
  // Get user to access friends list
  const User = require("../models/User");
  const user = await User.findById(userId);

  // Get stories from user and friends
  const authorIds = [userId, ...user.friends];

  const stories = await Story.find({
    author: { $in: authorIds },
    expiresAt: { $gt: new Date() },
    isActive: true,
  })
    .sort({ createdAt: -1 })
    .populate("author", "firstName lastName profilePicture");

  // Group stories by author
  const storiesByAuthor = {};
  stories.forEach((story) => {
    const authorId = story.author._id.toString();
    if (!storiesByAuthor[authorId]) {
      storiesByAuthor[authorId] = {
        author: story.author,
        stories: [],
      };
    }
    storiesByAuthor[authorId].stories.push(story);
  });

  return Object.values(storiesByAuthor);
};

/**
 * Get story by ID
 */
const getStoryById = async (storyId) => {
  const story = await Story.findById(storyId)
    .populate("author", "firstName lastName profilePicture")
    .populate("viewers.user", "firstName lastName profilePicture");

  if (!story || !story.isActive) {
    throw new Error("Story not found");
  }

  // Check if story has expired
  if (story.expiresAt < new Date()) {
    throw new Error("Story has expired");
  }

  return story;
};

/**
 * View a story (add viewer)
 */
const viewStory = async (storyId, userId) => {
  const story = await Story.findById(storyId);

  if (!story || !story.isActive) {
    throw new Error("Story not found");
  }

  // Check if story has expired
  if (story.expiresAt < new Date()) {
    throw new Error("Story has expired");
  }

  // Check if user already viewed
  const alreadyViewed = story.viewers.some(
    (viewer) => viewer.user.toString() === userId.toString()
  );

  if (!alreadyViewed) {
    story.viewers.push({
      user: userId,
      viewedAt: new Date(),
    });
    await story.save();
  }

  await story.populate("author", "firstName lastName profilePicture");

  return story;
};

/**
 * Delete story
 */
const deleteStory = async (storyId, userId) => {
  const story = await Story.findById(storyId);

  if (!story) {
    throw new Error("Story not found");
  }

  // Check ownership
  if (!isOwner(userId, story.author)) {
    throw new Error("You are not authorized to delete this story");
  }

  // Delete media from Cloudinary
  try {
    await deleteFromCloudinary(story.media.publicId, story.media.resourceType);
  } catch (error) {
    console.error("Failed to delete story media from Cloudinary:", error);
  }

  // Soft delete
  story.isActive = false;
  await story.save();

  return { message: "Story deleted successfully" };
};

/**
 * Delete expired stories (cleanup function)
 */
const deleteExpiredStories = async () => {
  const expiredStories = await Story.find({
    expiresAt: { $lt: new Date() },
    isActive: true,
  });

  for (const story of expiredStories) {
    try {
      await deleteFromCloudinary(
        story.media.publicId,
        story.media.resourceType
      );
      story.isActive = false;
      await story.save();
    } catch (error) {
      console.error("Failed to delete expired story:", error);
    }
  }

  return { deleted: expiredStories.length };
};

module.exports = {
  createStory,
  getActiveStories,
  getStoryById,
  viewStory,
  deleteStory,
  deleteExpiredStories,
};
