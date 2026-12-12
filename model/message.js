const mongoose = require("mongoose");

const messageSchema = new mongoose.Schema(
  {
    message: {
      type: String,
      required: true,
      trim: true,
    },

    scheduledMessageId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "ScheduledMessage",
      required: true,
      unique: true,
    },

    scheduledAt: {
      type: Date,
      required: true,
    },

    insertedAt: {
      type: Date,
      required: true,
    },
  },
  {
    timestamps: true,
    collection: "messages",
  }
);

module.exports = mongoose.model(
  "Message",
  messageSchema
);