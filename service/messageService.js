const ScheduledMessage = require("../model/scheduledMessage");
const { logger } = require("../logs/logger");

const scheduleMessage = async (message, day, time) => {
  try {
    if (
      typeof message !== "string" ||
      !message.trim()
    ) {
      return {
        status: 0,
        error: "Message is required",
      };
    }

    //Validate day format: YYYY-MM-DD
    if (
      typeof day !== "string" ||
      !/^\d{4}-\d{2}-\d{2}$/.test(day)
    ) {
      return {
        status: 0,
        error: "Day must be in YYYY-MM-DD format",
      };
    }

    // Validate time format: HH:mm or HH:mm:ss
    if (
      typeof time !== "string" ||
      !/^([01]\d|2[0-3]):[0-5]\d(:[0-5]\d)?$/.test(time)
    ) {
      return {
        status: 0,
        error: "Time must be in HH:mm or HH:mm:ss format",
      };
    }

    // Validate calendar date
    const calendarDate = new Date(
      `${day}T00:00:00.000Z`
    );

    if (
      Number.isNaN(calendarDate.getTime()) ||
      calendarDate.toISOString().slice(0, 10) !== day
    ) {
      return {
        status: 0,
        error: "Invalid calendar date",
      };
    }

    // Normalize time
    const formattedTime =
      time.length === 5 ? `${time}:00` : time;

    // 6. Convert IST date and time into Date object
    const scheduledAt = new Date(
      `${day}T${formattedTime}+05:30`
    );

    if (Number.isNaN(scheduledAt.getTime())) {
      return {
        status: 0,
        error: "Invalid scheduled date or time",
      };
    }

    // Check if scheduled time is in the future
    if (scheduledAt.getTime() <= Date.now()) {
      return {
        status: 0,
        error: "Scheduled date and time must be in the future",
      };
    }

    // Store scheduling information
    const data = await ScheduledMessage.create({
      message: message.trim(),
      scheduledAt: scheduledAt,
      status: "pending",
    });

    return {
      status: 1,
      message: "Message scheduled successfully",
      results: data,
    };

  } catch (error) {
    logger.error(error.stack);
    console.error(error.stack);

    return {
      status: 0,
      error: "Failed to schedule message",
    };
  }
};

module.exports = {
  scheduleMessage,
};