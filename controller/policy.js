const {
  getPolicyByUserName,
} = require("../service/policyService");
const { StatusCodes } = require("http-status-codes");
const asyncWrapper = require("../middleware/async");
const { logger } = require("../logs/logger");
const { configurations } = require("../config/config");

exports.getPolicyByUserName = asyncWrapper(async (req, res) => {
   logger.info(configurations.logger.getPolicyByUserNameLogger);
  const { username } = req.body;
  const result = await getPolicyByUserName(username);
  return res.status(StatusCodes.OK).json(result);
});
