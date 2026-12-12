const mongoose = require("mongoose");

const scheduledMessageSchema = new mongoose.Schema(
  {
    message: {
      type: String,
      required: true,
      trim: true,
    },

    scheduledAt: {
      type: Date,
      required: true,
    },

    status: {
      type: String,
      enum: ["pending", "completed"],
      default: "pending",
    },

    executedAt: {
      type: Date,
      default: null,
    },
  },
  {
    timestamps: true,
    collection: "scheduledmessages",
  }
);

// Improve performance when searching for pending jobs
scheduledMessageSchema.index({
  status: 1,
  scheduledAt: 1,
});

module.exports = mongoose.model(
  "ScheduledMessage",
  scheduledMessageSchema
);