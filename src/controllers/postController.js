const postService = require("../services/postService");
const Comment = require("../models/Comment");
const notificationService = require("../services/notificationService");
const { isOwner } = require("../utils/validators");

/**
 * Create a new post
 * POST /api/posts
 */
const createPost = async (req, res, next) => {
  try {
    const { content } = req.body;
    const mediaFiles = req.files;

    const post = await postService.createPost(
      req.user._id,
      content,
      mediaFiles
    );

    res.status(201).json({
      success: true,
      message: "Post created successfully",
      data: post,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * Get post by ID
 * GET /api/posts/:id
 */
const getPost = async (req, res, next) => {
  try {
    const post = await postService.getPostById(req.params.id, req.user._id);

    res.status(200).json({
      success: true,
      data: post,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * Get user feed
 * GET /api/posts/feed
 */
const getFeed = async (req, res, next) => {
  try {
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 10;

    const result = await postService.getFeed(req.user._id, page, limit);

    res.status(200).json({
      success: true,
      data: result,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * Update post
 * PUT /api/posts/:id
 */
const updatePost = async (req, res, next) => {
  try {
    const { content, visibility } = req.body;

    const post = await postService.updatePost(req.params.id, req.user._id, {
      content,
      visibility,
    });

    res.status(200).json({
      success: true,
      message: "Post updated successfully",
      data: post,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * Delete post
 * DELETE /api/posts/:id
 */
const deletePost = async (req, res, next) => {
  try {
    const result = await postService.deletePost(req.params.id, req.user._id);

    res.status(200).json({
      success: true,
      message: result.message,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * Like/Unlike post
 * POST /api/posts/:id/like
 */
const likePost = async (req, res, next) => {
  try {
    const result = await postService.toggleLike(req.params.id, req.user._id);

    // Create notification if liked
    if (
      result.liked &&
      result.postAuthor.toString() !== req.user._id.toString()
    ) {
      await notificationService.createNotification(
        result.postAuthor,
        req.user._id,
        "like",
        { postId: req.params.id }
      );
    }

    res.status(200).json({
      success: true,
      message: result.liked ? "Post liked" : "Post unliked",
      data: { liked: result.liked, likesCount: result.likesCount },
    });
  } catch (error) {
    next(error);
  }
};

/**
 * Share post
 * POST /api/posts/:id/share
 */
const sharePost = async (req, res, next) => {
  try {
    const { content } = req.body;

    const sharedPost = await postService.sharePost(
      req.params.id,
      req.user._id,
      content
    );

    res.status(201).json({
      success: true,
      message: "Post shared successfully",
      data: sharedPost,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * Get user posts
 * GET /api/posts/user/:userId
 */
const getUserPosts = async (req, res, next) => {
  try {
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 10;

    const result = await postService.getUserPosts(
      req.params.userId,
      page,
      limit
    );

    res.status(200).json({
      success: true,
      data: result,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * Create comment on post
 * POST /api/posts/:postId/comments
 */
const createComment = async (req, res, next) => {
  try {
    const { content, parentCommentId } = req.body;
    const { postId } = req.params;

    const comment = await Comment.create({
      post: postId,
      author: req.user._id,
      content,
      parentComment: parentCommentId || null,
    });

    await comment.populate("author", "firstName lastName profilePicture");

    // Get post to find author for notification
    const Post = require("../models/Post");
    const post = await Post.findById(postId);

    if (post && post.author.toString() !== req.user._id.toString()) {
      await notificationService.createNotification(
        post.author,
        req.user._id,
        "comment",
        { postId, commentId: comment._id }
      );
    }

    res.status(201).json({
      success: true,
      message: "Comment created successfully",
      data: comment,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * Get post comments
 * GET /api/posts/:postId/comments
 */
const getComments = async (req, res, next) => {
  try {
    const { postId } = req.params;
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 20;
    const skip = (page - 1) * limit;

    const comments = await Comment.find({
      post: postId,
      parentComment: null, // Only top-level comments
      isActive: true,
    })
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .populate("author", "firstName lastName profilePicture")
      .populate({
        path: "replies",
        populate: {
          path: "author",
          select: "firstName lastName profilePicture",
        },
      });

    const total = await Comment.countDocuments({
      post: postId,
      parentComment: null,
      isActive: true,
    });

    res.status(200).json({
      success: true,
      data: {
        comments,
        pagination: {
          total,
          page,
          limit,
          totalPages: Math.ceil(total / limit),
        },
      },
    });
  } catch (error) {
    next(error);
  }
};

/**
 * Update comment
 * PUT /api/comments/:id
 */
const updateComment = async (req, res, next) => {
  try {
    const { content } = req.body;
    const comment = await Comment.findById(req.params.id);

    if (!comment || !comment.isActive) {
      return res.status(404).json({
        success: false,
        message: "Comment not found",
      });
    }

    if (!isOwner(req.user._id, comment.author)) {
      return res.status(403).json({
        success: false,
        message: "You are not authorized to update this comment",
      });
    }

    comment.content = content;
    await comment.save();
    await comment.populate("author", "firstName lastName profilePicture");

    res.status(200).json({
      success: true,
      message: "Comment updated successfully",
      data: comment,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * Delete comment
 * DELETE /api/comments/:id
 */
const deleteComment = async (req, res, next) => {
  try {
    const comment = await Comment.findById(req.params.id);

    if (!comment) {
      return res.status(404).json({
        success: false,
        message: "Comment not found",
      });
    }

    if (!isOwner(req.user._id, comment.author)) {
      return res.status(403).json({
        success: false,
        message: "You are not authorized to delete this comment",
      });
    }

    comment.isActive = false;
    await comment.save();

    res.status(200).json({
      success: true,
      message: "Comment deleted successfully",
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  createPost,
  getPost,
  getFeed,
  updatePost,
  deletePost,
  likePost,
  sharePost,
  getUserPosts,
  createComment,
  getComments,
  updateComment,
  deleteComment,
};
