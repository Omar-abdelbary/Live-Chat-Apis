const express = require("express");
const router = express.Router();
const storyController = require("../controllers/storyController");
const { authenticate } = require("../middleware/auth");
const { uploadStoryMedia, handleMulterError } = require("../middleware/upload");
const { validateStory, validateObjectId } = require("../middleware/validation");

// All routes require authentication
router.use(authenticate);

// Story routes
router.post(
  "/",
  uploadStoryMedia,
  handleMulterError,
  validateStory,
  storyController.createStory
);
router.get("/", storyController.getStories);
router.get("/:id", validateObjectId("id"), storyController.getStory);
router.post("/:id/view", validateObjectId("id"), storyController.viewStory);
router.delete("/:id", validateObjectId("id"), storyController.deleteStory);

module.exports = router;
