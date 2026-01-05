const Post = require("../models/Post");
const Comment = require("../models/Comment");
const {
  uploadToCloudinary,
  deleteFromCloudinary,
} = require("../config/cloudinary");
const { isOwner, getPaginationMeta } = require("../utils/validators");

/**
 * Create a new post
 */
const createPost = async (userId, content, mediaFiles) => {
  // Validate that either content or media is provided
  if (!content && (!mediaFiles || mediaFiles.length === 0)) {
    throw new Error("Post must have either content or media");
  }

  // Upload media files to Cloudinary
  const media = [];
  if (mediaFiles && mediaFiles.length > 0) {
    for (const file of mediaFiles) {
      const resourceType = file.mimetype.startsWith("video/")
        ? "video"
        : "image";
      const uploadResult = await uploadToCloudinary(
        file.buffer || file.path,
        "social-media/posts",
        resourceType
      );

      media.push({
        url: uploadResult.url,
        publicId: uploadResult.publicId,
        resourceType: uploadResult.resourceType,
        format: uploadResult.format,
      });
    }
  }

  // Create post
  const post = await Post.create({
    author: userId,
    content: content || "",
    media,
  });

  // Populate author details
  await post.populate("author", "firstName lastName profilePicture");

  return post;
};

/**
 * Get post by ID
 */
const getPostById = async (postId, userId) => {
  const post = await Post.findById(postId)
    .populate("author", "firstName lastName profilePicture")
    .populate({
      path: "comments",
      populate: { path: "author", select: "firstName lastName profilePicture" },
      options: { sort: { createdAt: -1 }, limit: 5 },
    });

  if (!post || !post.isActive) {
    throw new Error("Post not found");
  }

  return post;
};

/**
 * Get user feed (posts from user and friends)
 */
const getFeed = async (userId, page = 1, limit = 10) => {
  const skip = (page - 1) * limit;

  // Get user to access friends list
  const User = require("../models/User");
  const user = await User.findById(userId);

  // Get posts from user and friends
  const authorIds = [userId, ...user.friends];

  const posts = await Post.find({
    author: { $in: authorIds },
    isActive: true,
  })
    .sort({ createdAt: -1 })
    .skip(skip)
    .limit(limit)
    .populate("author", "firstName lastName profilePicture")
    .populate("commentsCount");

  const total = await Post.countDocuments({
    author: { $in: authorIds },
    isActive: true,
  });

  return {
    posts,
    pagination: getPaginationMeta(total, page, limit),
  };
};

/**
 * Update post
 */
const updatePost = async (postId, userId, updates) => {
  const post = await Post.findById(postId);

  if (!post || !post.isActive) {
    throw new Error("Post not found");
  }

  // Check ownership
  if (!isOwner(userId, post.author)) {
    throw new Error("You are not authorized to update this post");
  }

  // Update allowed fields
  if (updates.content !== undefined) {
    post.content = updates.content;
  }
  if (updates.visibility !== undefined) {
    post.visibility = updates.visibility;
  }

  await post.save();
  await post.populate("author", "firstName lastName profilePicture");

  return post;
};

/**
 * Delete post
 */
const deletePost = async (postId, userId) => {
  const post = await Post.findById(postId);

  if (!post) {
    throw new Error("Post not found");
  }

  // Check ownership
  if (!isOwner(userId, post.author)) {
    throw new Error("You are not authorized to delete this post");
  }

  // Delete media from Cloudinary
  if (post.media && post.media.length > 0) {
    for (const mediaItem of post.media) {
      try {
        await deleteFromCloudinary(mediaItem.publicId, mediaItem.resourceType);
      } catch (error) {
        console.error("Failed to delete media from Cloudinary:", error);
      }
    }
  }

  // Soft delete
  post.isActive = false;
  await post.save();

  // Delete associated comments
  await Comment.updateMany({ post: postId }, { isActive: false });

  return { message: "Post deleted successfully" };
};

/**
 * Like/Unlike post
 */
const toggleLike = async (postId, userId) => {
  const post = await Post.findById(postId);

  if (!post || !post.isActive) {
    throw new Error("Post not found");
  }

  const likeIndex = post.likes.indexOf(userId);

  if (likeIndex > -1) {
    // Unlike
    post.likes.splice(likeIndex, 1);
    await post.save();
    return { liked: false, likesCount: post.likes.length };
  } else {
    // Like
    post.likes.push(userId);
    await post.save();

    // Create notification (handled by controller/socket)
    return {
      liked: true,
      likesCount: post.likes.length,
      postAuthor: post.author,
    };
  }
};

/**
 * Share post
 */
const sharePost = async (postId, userId, content) => {
  const originalPost = await Post.findById(postId);

  if (!originalPost || !originalPost.isActive) {
    throw new Error("Post not found");
  }

  // Increment share count
  originalPost.shares += 1;
  await originalPost.save();

  // Create new post as a share
  const sharedPost = await Post.create({
    author: userId,
    content: content || `Shared a post from ${originalPost.author}`,
    originalPost: postId,
    media: [],
  });

  await sharedPost.populate("author", "firstName lastName profilePicture");
  await sharedPost.populate({
    path: "originalPost",
    populate: { path: "author", select: "firstName lastName profilePicture" },
  });

  return sharedPost;
};

/**
 * Get user's posts
 */
const getUserPosts = async (userId, page = 1, limit = 10) => {
  const skip = (page - 1) * limit;

  const posts = await Post.find({
    author: userId,
    isActive: true,
  })
    .sort({ createdAt: -1 })
    .skip(skip)
    .limit(limit)
    .populate("author", "firstName lastName profilePicture");

  const total = await Post.countDocuments({
    author: userId,
    isActive: true,
  });

  return {
    posts,
    pagination: getPaginationMeta(total, page, limit),
  };
};

module.exports = {
  createPost,
  getPostById,
  getFeed,
  updatePost,
  deletePost,
  toggleLike,
  sharePost,
  getUserPosts,
};
