
const ScheduledMessage = require("../model/scheduledMessage");
const Message = require("../model/message");
const { logger } = require("../logs/logger");

const SCHEDULER_INTERVAL = 1000;

let schedulerInterval = null;
let isProcessing = false;

const processScheduledMessages = async () => {
  // Prevent overlapping scheduler executions
  if (isProcessing) {
    return;
  }

  isProcessing = true;

  try {
    const currentTime = new Date();

    // Find pending messages that are due
    const pendingMessages = await ScheduledMessage.find({
      status: "pending",
      scheduledAt: {
        $lte: currentTime,
      },
    })
      .sort({ scheduledAt: 1 })
      .limit(100)
      .lean();

    // Process each scheduled message
    for (const job of pendingMessages) {
      try {
        const insertedAt = new Date();

        // Insert the actual message into MongoDB
        // Upsert prevents duplicate message insertion
        const savedMessage = await Message.findOneAndUpdate(
          {
            scheduledMessageId: job._id,
          },
          {
            $setOnInsert: {
              message: job.message,
              scheduledMessageId: job._id,
              scheduledAt: job.scheduledAt,
              insertedAt: insertedAt,
            },
          },
          {
            upsert: true,
            returnDocument: "after",
            runValidators: true,
          }
        );

        //Mark the scheduled job as completed
        await ScheduledMessage.updateOne(
          {
            _id: job._id,
            status: "pending",
          },
          {
            $set: {
              status: "completed",
              executedAt: savedMessage.insertedAt,
            },
          }
        );

        // console.log(
        //   `Scheduled message inserted: ${job._id}`
        // );

        // console.log(
        //   `Execution time: ${savedMessage.insertedAt.toISOString()}`
        // );

      } catch (error) {
        console.error(
          `Failed to process job ${job._id}:`,
          error.message
        );
      }
    }

  } catch (error) {
    logger.error(error);
    console.error(
      "Scheduler error:",
      error.message
    );

  } finally {
    isProcessing = false;
  }
};

const startScheduler = () => {
  // Prevent multiple scheduler intervals
  if (schedulerInterval) {
    return;
  }

  // console.log("Message scheduler started");

  // Process any overdue messages immediately
  processScheduledMessages();

  // Check for scheduled messages every second
  schedulerInterval = setInterval(
    processScheduledMessages,
    SCHEDULER_INTERVAL
  );
};

const stopScheduler = () => {
  if (schedulerInterval) {
    clearInterval(schedulerInterval);
    schedulerInterval = null;

    // console.log("Message scheduler stopped");
  }
};

module.exports = {
  startScheduler,
  stopScheduler,
};
