const storyService = require("../services/storyService");

/**
 * Create a new story
 * POST /api/stories
 */
const createStory = async (req, res, next) => {
  try {
    const { caption } = req.body;
    const mediaFile = req.file;

    if (!mediaFile) {
      return res.status(400).json({
        success: false,
        message: "Story media is required",
      });
    }

    const story = await storyService.createStory(
      req.user._id,
      mediaFile,
      caption
    );

    res.status(201).json({
      success: true,
      message: "Story created successfully",
      data: story,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * Get active stories from friends
 * GET /api/stories
 */
const getStories = async (req, res, next) => {
  try {
    const stories = await storyService.getActiveStories(req.user._id);

    res.status(200).json({
      success: true,
      data: stories,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * Get story by ID
 * GET /api/stories/:id
 */
const getStory = async (req, res, next) => {
  try {
    const story = await storyService.getStoryById(req.params.id);

    res.status(200).json({
      success: true,
      data: story,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * View a story
 * POST /api/stories/:id/view
 */
const viewStory = async (req, res, next) => {
  try {
    const story = await storyService.viewStory(req.params.id, req.user._id);

    res.status(200).json({
      success: true,
      data: story,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * Delete story
 * DELETE /api/stories/:id
 */
const deleteStory = async (req, res, next) => {
  try {
    const result = await storyService.deleteStory(req.params.id, req.user._id);

    res.status(200).json({
      success: true,
      message: result.message,
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  createStory,
  getStories,
  getStory,
  viewStory,
  deleteStory,
};
