const { Worker } = require("worker_threads");
const path = require("path");
const fs = require("fs/promises");
const { logger } = require("../logs/logger");
const { configurations } = require("../config/config");

let importInProgress = false;

const uploadFile = async (req, res) => {
     logger.info(configurations.logger.uploadFileLogger);
     res.once("finish", () => {
        console.log("HTTP response finished:", res.statusCode);
    });

    res.once("close", () => {
        console.log("HTTP connection closed");
        console.log("Response completed:", res.writableFinished);
    });
    if (!req.file) {
        return res.status(400).json({
            success: false,
            message: "Please upload a file"
        });
    }

    if (importInProgress) {
        await fs.unlink(req.file.path).catch(console.error);

        return res.status(409).json({
            success: false,
            message: "Another import is in progress"
        });
    }

    importInProgress = true;

    try {
        const result = await new Promise((resolve, reject) => {

            const worker = new Worker(
                path.join(
                    __dirname,
                    "../worker/worker.js"
                ),
                {
                    workerData: {
                        filePath: req.file.path
                    }
                }
            );

            worker.once("message", (result) => {
                // console.log("Result received from worker");
                resolve(result);
            });
             worker.once("error", (error) => {
                console.error("Worker error:", error.message);
                reject(error);
            });

            worker.once("exit", (code) => {
                // console.log("Worker exited with code:", code);

                reject(new Error(
                    `Worker exited before returning a result: ${code}`
                ));
            });

        });
        // console.log("Total records:", result.totalRecords);
        // console.log("Successful records:", result.successCount);
        // console.log("Failed records:", result.failedCount);
        const status = result.success
            ? 200
            : result.totalRecords !== undefined
                ? 422
                : 500;

        // console.log("Headers already sent:", res.headersSent);
        // console.log("Connection destroyed:", res.destroyed);
        // console.log("Sending response to Postman");

        return res.status(status).json(result);

    } catch (error) {
         logger.error(error.stack);
        console.error("Worker error:", error.message);

        return res.status(500).json({
            success: false,
            message: "File processing failed"
        });

    } finally {
        // Delete temporary file after processing
        await fs.unlink(req.file.path).catch(console.error);

        importInProgress = false;
         console.log("Temporary file cleanup completed");
    }
};

module.exports = { uploadFile };