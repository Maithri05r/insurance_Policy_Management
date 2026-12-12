const User = require("../model/user");
const Policy = require("../model/policy");
const { logger } = require("../logs/logger");

require("../model/lob");
require("../model/carrier");

const getPolicyByUserName = async (userName) => {
  try {
     if (typeof userName !== "string" || !userName.trim()) {
    return {
      status: 0,
      error: "Username is required",
    };
  }
    // Escape special characters
    const searchName = userName.trim().replace(
      /[.*+?^${}()|[\]\\]/g,
      "\\$&"
    );

    // Find users by first name
    const users = await User.find({
      firstName: {
        $regex: `^${searchName}$`,
        $options: "i",
      },
    })
      .select("_id")
      .lean();

    // Check if users exist
    if (!users.length) {
      return {
        status: 0,
        error: "User not found",
      };
    }

    // Extract user IDs
    const userIds = users.map((user) => user._id);

    // Retrieve policy information
    const data = await Policy.find({
      userId: { $in: userIds },
    })
      .populate("userId", "firstName")
      .populate("categoryId", "category_name")
      .populate("companyId", "company_name")
      .lean();

    // Check if policies exist
    if (!data.length) {
      return {
        status: 0,
        error: "No policies found for this user",
      };
    }

    return {
      status: 1,
      results: data,
    };
  } catch (error) {
    console.error(error.stack);

    return {
      status: 0,
      error: "Failed to retrieve policy information",
    };
  }
};

const getAggregatedPoliciesByUser = async () => {
  try {
    const data = await Policy.aggregate([
      // Retrieve policy category information
      {
        $lookup: {
          from: "lobs",
          localField: "categoryId",
          foreignField: "_id",
          as: "category",
        },
      },

      // Retrieve policy carrier information
      {
        $lookup: {
          from: "carriers",
          localField: "companyId",
          foreignField: "_id",
          as: "carrier",
        },
      },

      // Convert lookup arrays into objects
      {
        $unwind: {
          path: "$category",
          preserveNullAndEmptyArrays: true,
        },
      },
      {
        $unwind: {
          path: "$carrier",
          preserveNullAndEmptyArrays: true,
        },
      },

      // Group policies by user ID
      {
        $group: {
          _id: "$userId",

          totalPolicies: {
            $sum: 1,
          },

          policies: {
            $push: {
              policyId: "$_id",
              policyNumber: "$policyNumber",
              policyStartDate: "$policyStartDate",
              policyEndDate: "$policyEndDate",
              category: "$category.category_name",
              carrier: "$carrier.company_name",
            },
          },
        },
      },

      // Retrieve user information
      {
        $lookup: {
          from: "users",
          localField: "_id",
          foreignField: "_id",
          as: "user",
        },
      },

      //Convert user array into an object
      {
        $unwind: {
          path: "$user",
          preserveNullAndEmptyArrays: true,
        },
      },

      //Format the final response
      {
        $project: {
          _id: 0,
          userId: "$_id",
          username: "$user.firstName",
          totalPolicies: 1,
          policies: 1,
        },
      },

      //Sort by total policies
      {
        $sort: {
          totalPolicies: -1,
          username: 1,
          userId: 1,
        },
      },
    ]);

    return {
      status: 1,
      totalUsers: data.length,
      results: data,
    };

  } catch (error) {
    logger.error(error.stack);
    console.error(error.stack);

    return {
      status: 0,
      error: "Failed to retrieve aggregated policy information",
    };
  }
};

module.exports = {
  getPolicyByUserName,
  getAggregatedPoliciesByUser,
};