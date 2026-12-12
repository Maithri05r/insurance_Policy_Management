
const { parentPort, workerData } = require("worker_threads");
const mongoose = require("mongoose");
const fs = require("fs");
const path = require("path");
const csv = require("csv-parser");
const XLSX = require("xlsx");

const connectDb = require("../db/connect");

const Agent = require("../model/agent");
const User = require("../model/user");
const Account = require("../model/account");
const LOB = require("../model/lob");
const Carrier = require("../model/carrier");
const Policy = require("../model/policy");

const BATCH_SIZE = 500;

// Read CSV file
const readCSV = (filePath) => {
    return new Promise((resolve, reject) => {
        const records = [];

        fs.createReadStream(filePath)
            .on("error", reject)
            .pipe(csv())
            .on("data", (row) => records.push(row))
            .on("end", () => resolve(records))
            .on("error", reject);
    });
};

// Read Excel file
const readExcel = (filePath) => {
    const workbook = XLSX.readFile(filePath, {
        cellDates: true
    });

    const sheetName = workbook.SheetNames[0];

    return XLSX.utils.sheet_to_json(
        workbook.Sheets[sheetName],
        { raw: false, defval: "", dateNF: "yyyy-mm-dd" }
    );
};

//  Normalize string values
const cleanString = (value) => {
    return String(value ?? "").trim();
};

// Validate date values
const parseDate = (value, fieldName) => {
    if (!value) {
        throw new Error(`${fieldName} is required`);
    }

    const date = new Date(value);

    if (Number.isNaN(date.getTime())) {
        throw new Error(`Invalid ${fieldName}`);
    }

    return date;
};

//  Generate unique user key
const getUserKey = (firstName, dob) => {
    return JSON.stringify([
        firstName,
        new Date(dob).toISOString()
    ]);
};

//  Validate documents before bulk operations
const validateDocument = async (Model, data) => {
    const document = new Model(data);
    await document.validate();
};


// Create reusable bulk upsert operation
const createUpsert = (filter, data) => {
    return {
        updateOne: {
            filter: filter,
            update: {
                $set: data
            },
            upsert: true
        }
    };
};

// 8. Execute bulk operations in batches
const executeBulkWrite = async (Model, operations) => {
    if (operations.length === 0) {
        return;
    }

    for (let i = 0; i < operations.length; i += BATCH_SIZE) {
        const batch = operations.slice(i, i + BATCH_SIZE);

        await Model.bulkWrite(batch, {
            ordered: true
        });

        // console.log(
        //     `${Model.modelName}: Processed ` +
        //     `${Math.min(i + BATCH_SIZE, operations.length)}` +
        //     `/${operations.length}`
        // );
    }
};

// 9. Prepare records and remove duplicate entities
const prepareRecords = async (records) => {

    const agentMap = new Map();
    const userMap = new Map();
    const accountMap = new Map();
    const categoryMap = new Map();
    const carrierMap = new Map();

    const validRecords = [];
    const errors = [];

    for (let i = 0; i < records.length; i++) {
        try {
            const row = records[i];

            const agent = {
                agentName: cleanString(row.agent)
            };

            const user = {
                firstName: cleanString(row.firstname),
                dob: parseDate(row.dob, "DOB"),
                address: cleanString(row.address),
                phoneNumber: cleanString(row.phone),
                state: cleanString(row.state),
                zipCode: cleanString(row.zip),
                email: cleanString(row.email).toLowerCase(),
                gender: cleanString(row.gender),
                userType: cleanString(row.userType)
            };

            const account = {
                accountName: cleanString(row.account_name)
            };

            const category = {
                category_name: cleanString(row.category_name)
            };

            const carrier = {
                company_name: cleanString(row.company_name)
            };

            const policy = {
                policyNumber: cleanString(row.policy_number),
                policyStartDate: parseDate(
                    row.policy_start_date,
                    "Policy start date"
                ),
                policyEndDate: parseDate(
                    row.policy_end_date,
                    "Policy end date"
                )
            };

            await Promise.all([
    validateDocument(Agent, agent),
    validateDocument(User, user),
    validateDocument(Account, account),
    validateDocument(LOB, category),
    validateDocument(Carrier, carrier),

    validateDocument(Policy, {
        ...policy,
        categoryId: new mongoose.Types.ObjectId(),
        companyId: new mongoose.Types.ObjectId(),
        userId: new mongoose.Types.ObjectId()
    })
]);


            const userKey = getUserKey(
                user.firstName,
                user.dob
            );

            // Store unique entities
            agentMap.set(agent.agentName, agent);
            userMap.set(userKey, user);
            accountMap.set(account.accountName, account);
            categoryMap.set(category.category_name, category);
            carrierMap.set(carrier.company_name, carrier);

            // Store policy information and reference keys
            validRecords.push({
                ...policy,
                userKey: userKey,
                categoryName: category.category_name,
                companyName: carrier.company_name
            });

        } catch (error) {
            errors.push({
                row: i + 2,
                message: error.name,
                reason: error.message
            });
        }
    }

    return {
        agentMap,
        userMap,
        accountMap,
        categoryMap,
        carrierMap,
        validRecords,
        errors
    };
};

// 10. Retrieve user IDs in batches
const retrieveUsers = async (userMap) => {

    const users = [...userMap.values()];
    const result = [];

    for (let i = 0; i < users.length; i += BATCH_SIZE) {

        const batch = users.slice(i, i + BATCH_SIZE);

        const filters = batch.map(user => ({
            firstName: user.firstName,
            dob: user.dob
        }));

        const documents = await User.find({
            $or: filters
        })
            .select("_id firstName dob")
            .lean();

        result.push(...documents);
    }

    return result;
};

// 11. Process all records using bulkWrite
const processRecords = async (prepared) => {

    const {
        agentMap,
        userMap,
        accountMap,
        categoryMap,
        carrierMap,
        validRecords
    } = prepared;

    // Prepare Agent operations
    const agentOperations = [...agentMap.values()].map(agent =>
        createUpsert(
            { agentName: agent.agentName },
            agent
        )
    );

    // Prepare User operations
    const userOperations = [...userMap.values()].map(user =>
        createUpsert(
            {
                firstName: user.firstName,
                dob: user.dob
            },
            user
        )
    );

    // Prepare Account operations
    const accountOperations = [...accountMap.values()].map(account =>
        createUpsert(
            { accountName: account.accountName },
            account
        )
    );

    // Prepare LOB operations
    const categoryOperations = [...categoryMap.values()].map(category =>
        createUpsert(
            { category_name: category.category_name },
            category
        )
    );

    // Prepare Carrier operations
    const carrierOperations = [...carrierMap.values()].map(carrier =>
        createUpsert(
            { company_name: carrier.company_name },
            carrier
        )
    );

    // console.log("Starting bulk database operations...");

    // Execute independent collection operations in parallel
    const writeResults = await Promise.allSettled([
        executeBulkWrite(Agent, agentOperations),
        executeBulkWrite(User, userOperations),
        executeBulkWrite(Account, accountOperations),
        executeBulkWrite(LOB, categoryOperations),
        executeBulkWrite(Carrier, carrierOperations)
    ]);

    // Wait for all writes before handling any failure
    const failedWrite = writeResults.find(
        result => result.status === "rejected"
    );

    if (failedWrite) {
        throw failedWrite.reason;
    }

    // console.log("First five collections processed successfully");

    if (validRecords.length === 0) {
        return;
    }

    // Retrieve actual MongoDB reference IDs
    const [users, categories, carriers] = await Promise.all([

        retrieveUsers(userMap),

        LOB.find({
            category_name: {
                $in: [...categoryMap.keys()]
            }
        })
            .select("_id category_name")
            .lean(),

        Carrier.find({
            company_name: {
                $in: [...carrierMap.keys()]
            }
        })
            .select("_id company_name")
            .lean()
    ]);

    // Create lookup maps for reference IDs
    const userIdMap = new Map(
        users.map(user => [
            getUserKey(user.firstName, user.dob),
            user._id
        ])
    );

    const categoryIdMap = new Map(
        categories.map(category => [
            category.category_name,
            category._id
        ])
    );

    const carrierIdMap = new Map(
        carriers.map(carrier => [
            carrier.company_name,
            carrier._id
        ])
    );

    // Prepare Policy operations
    const policyMap = new Map();

    for (const record of validRecords) {

        const userId = userIdMap.get(record.userKey);

        const categoryId = categoryIdMap.get(
            record.categoryName
        );

        const companyId = carrierIdMap.get(
            record.companyName
        );

        if (!userId || !categoryId || !companyId) {
            throw new Error(
                `Missing reference for policy ${record.policyNumber}`
            );
        }

        const policy = {
            policyNumber: record.policyNumber,
            policyStartDate: record.policyStartDate,
            policyEndDate: record.policyEndDate,
            categoryId: categoryId,
            companyId: companyId,
            userId: userId
        };

        policyMap.set(policy.policyNumber, policy);
    }

    const policyOperations = [...policyMap.values()].map(policy =>
        createUpsert(
            { policyNumber: policy.policyNumber },
            policy
        )
    );

    // Insert or update policies
    await executeBulkWrite(Policy, policyOperations);

    // console.log("Policies processed successfully");
};

// 12. Main worker function
const processFile = async () => {

    const startTime = Date.now();

    let result;

    try {
        await connectDb();

        const filePath = workerData.filePath;

        const extension = path.extname(filePath).toLowerCase();

        let records;

        if (extension === ".csv") {

            records = await readCSV(filePath);

        } else if (extension === ".xlsx") {

            records = readExcel(filePath);

        } else {

            throw new Error("Unsupported file format");
        }

        if (records.length === 0) {
            throw new Error("Uploaded file is empty");
        }

        // console.log(`Total records: ${records.length}`);

        // Validate and prepare records
        const prepared = await  prepareRecords(records);

        // console.log("Record preparation completed");
        // console.log("Unique agents:", prepared.agentMap.size);
        // console.log("Unique users:", prepared.userMap.size);
        // console.log("Unique accounts:", prepared.accountMap.size);
        // console.log("Unique categories:", prepared.categoryMap.size);
        // console.log("Unique carriers:", prepared.carrierMap.size);

        // Execute bulk database operations
        await processRecords(prepared);

        const successCount = prepared.validRecords.length;
        const failedCount = prepared.errors.length;

        result = {
            success: failedCount === 0,
            totalRecords: records.length,
            successCount: successCount,
            failedCount: failedCount,
            errors: prepared.errors
        };

    } catch (error) {

        console.error("Worker error:", error.message);

        result = {
            success: false,
            message: "File processing failed",
            partialWritesPossible: true
        };

    } finally {

        try {
            console.log("Disconnecting MongoDB...");

            await mongoose.disconnect();

            console.log("MongoDB disconnected successfully");

        } catch (error) {

            console.error(
                "MongoDB disconnection error:",
                error.message
            );
        }
    }

    const executionTime = (
        (Date.now() - startTime) / 1000
    ).toFixed(2);

    result.executionTime = `${executionTime} seconds`;

    // console.log("Total execution time:", result.executionTime);

    // console.log("Sending result to main thread...");

    parentPort.postMessage(result);

    console.log("Result sent successfully");
};

processFile();

