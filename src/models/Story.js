const mongoose = require("mongoose");

const storySchema = new mongoose.Schema(
  {
    author: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    media: {
      url: {
        type: String,
        required: true,
      },
      publicId: {
        type: String,
        required: true,
      },
      resourceType: {
        type: String,
        enum: ["image", "video"],
        required: true,
      },
      format: String,
    },
    caption: {
      type: String,
      trim: true,
      maxlength: [200, "Story caption cannot exceed 200 characters"],
    },
    viewers: [
      {
        user: {
          type: mongoose.Schema.Types.ObjectId,
          ref: "User",
        },
        viewedAt: {
          type: Date,
          default: Date.now,
        },
      },
    ],
    expiresAt: {
      type: Date,
      required: true,
      index: { expires: 0 }, // TTL index - MongoDB will auto-delete when expiresAt is reached
    },
    isActive: {
      type: Boolean,
      default: true,
    },
  },
  {
    timestamps: true,
    toJSON: { virtuals: true },
    toObject: { virtuals: true },
  }
);

// Virtual for viewers count
storySchema.virtual("viewersCount").get(function () {
  return this.viewers ? this.viewers.length : 0;
});

// Set expiration time to 24 hours from creation
storySchema.pre("save", function (next) {
  if (this.isNew && !this.expiresAt) {
    this.expiresAt = new Date(Date.now() + 24 * 60 * 60 * 1000); // 24 hours
  }
  next();
});

// Indexes for faster queries
storySchema.index({ author: 1, createdAt: -1 });
storySchema.index({ expiresAt: 1 });
storySchema.index({ createdAt: -1 });

const Story = mongoose.model("Story", storySchema);

module.exports = Story;
