const multer = require("multer");
const path = require("path");

// Configure storage (memory storage for direct Cloudinary upload)
const storage = multer.memoryStorage();

// File filter function
const fileFilter = (req, file, cb) => {
  // Allowed file types
  const allowedImageTypes = /jpeg|jpg|png|gif|webp/;
  const allowedVideoTypes = /mp4|mov|avi|mkv|webm/;

  const extname = path.extname(file.originalname).toLowerCase();
  const mimetype = file.mimetype;

  // Check if file is image
  const isImage =
    allowedImageTypes.test(extname.substring(1)) &&
    mimetype.startsWith("image/");

  // Check if file is video
  const isVideo =
    allowedVideoTypes.test(extname.substring(1)) &&
    mimetype.startsWith("video/");

  if (isImage || isVideo) {
    cb(null, true);
  } else {
    cb(new Error("Only image and video files are allowed!"), false);
  }
};

// File size limit (from environment or default 10MB)
const maxSize = parseInt(process.env.MAX_FILE_SIZE) || 10 * 1024 * 1024;

// Configure multer
const upload = multer({
  storage: storage,
  limits: {
    fileSize: maxSize,
  },
  fileFilter: fileFilter,
});

/**
 * Middleware for single profile picture upload
 */
const uploadProfilePicture = upload.single("profilePicture");

/**
 * Middleware for multiple post media uploads (max 10 files)
 */
const uploadPostMedia = upload.array("media", 10);

/**
 * Middleware for single story media upload
 */
const uploadStoryMedia = upload.single("media");

/**
 * Error handler for multer errors
 */
const handleMulterError = (err, req, res, next) => {
  if (err instanceof multer.MulterError) {
    if (err.code === "LIMIT_FILE_SIZE") {
      return res.status(400).json({
        success: false,
        message: `File too large. Maximum size is ${maxSize / (1024 * 1024)}MB`,
      });
    }
    if (err.code === "LIMIT_FILE_COUNT") {
      return res.status(400).json({
        success: false,
        message: "Too many files. Maximum is 10 files per post.",
      });
    }
    return res.status(400).json({
      success: false,
      message: err.message,
    });
  }

  if (err) {
    return res.status(400).json({
      success: false,
      message: err.message,
    });
  }

  next();
};

module.exports = {
  uploadProfilePicture,
  uploadPostMedia,
  uploadStoryMedia,
  handleMulterError,
};
