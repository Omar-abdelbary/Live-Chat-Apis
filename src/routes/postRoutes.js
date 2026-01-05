const express = require("express");
const router = express.Router();
const postController = require("../controllers/postController");
const { authenticate } = require("../middleware/auth");
const { uploadPostMedia, handleMulterError } = require("../middleware/upload");
const {
  validatePost,
  validateComment,
  validateObjectId,
} = require("../middleware/validation");

// All routes require authentication
router.use(authenticate);

// Post routes
router.post(
  "/",
  uploadPostMedia,
  handleMulterError,
  validatePost,
  postController.createPost
);
router.get("/feed", postController.getFeed);
router.get(
  "/user/:userId",
  validateObjectId("userId"),
  postController.getUserPosts
);
router.get("/:id", validateObjectId("id"), postController.getPost);
router.put(
  "/:id",
  validateObjectId("id"),
  validatePost,
  postController.updatePost
);
router.delete("/:id", validateObjectId("id"), postController.deletePost);

// Post interactions
router.post("/:id/like", validateObjectId("id"), postController.likePost);
router.post("/:id/share", validateObjectId("id"), postController.sharePost);

// Comment routes
router.post(
  "/:postId/comments",
  validateObjectId("postId"),
  validateComment,
  postController.createComment
);
router.get(
  "/:postId/comments",
  validateObjectId("postId"),
  postController.getComments
);
router.put(
  "/comments/:id",
  validateObjectId("id"),
  validateComment,
  postController.updateComment
);
router.delete(
  "/comments/:id",
  validateObjectId("id"),
  postController.deleteComment
);

module.exports = router;
