const {
  getAggregatedPoliciesByUser ,
} = require("../service/policyService");
const { StatusCodes } = require("http-status-codes");
const asyncWrapper = require("../middleware/async");
const { logger } = require("../logs/logger");
const { configurations } = require("../config/config");

exports.getAggregatedPoliciesByUser  = asyncWrapper(async (req, res) => {
   logger.info(configurations.logger.getAggregatedPoliciesByUserLogger);
   const result = await getAggregatedPoliciesByUser();
  return res.status(StatusCodes.OK).json(result);
});
