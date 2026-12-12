const {
  scheduleMessage,
} = require("../service/messageService");
const { StatusCodes } = require("http-status-codes");
const asyncWrapper = require("../middleware/async");
const { logger } = require("../logs/logger");
const { configurations } = require("../config/config");

exports.scheduleMessage = asyncWrapper(async (req, res) => {
   logger.info(configurations.logger.scheduleMessage);
  const { message, day, time } = req.body || {};

  // Calling the service to schedule the message
  const result = await scheduleMessage(
    message,
    day,
    time
  );

  return res.status(StatusCodes.OK).json(result);
});