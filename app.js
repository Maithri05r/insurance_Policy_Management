const express = require("express");
const app = express();
const bodyParser = require("body-parser");

//Cross-connection middleware
const cors = require("cors");
const connectDb = require("./db/connect")
const corsOptions = {
  origin: "*", // Replace with your own domain
};
app.use(cors(corsOptions));
connectDb();
const upload = require("./middleware/multer");
const payloadLimit = 500 * 1024 * 1024;
app.use(bodyParser.json({ limit: payloadLimit })); // Adjust the limit as needed
app.use(bodyParser.urlencoded({ limit: payloadLimit, extended: true }));

const { uploadFile } = require("./controller/uploadFile");
const { getPolicyByUserName } = require(
    "./controller/policy"
);
const { getAggregatedPoliciesByUser } = require(
    "./controller/getAggregatedPoliciesByUser "
);
const {
  scheduleMessage,
} = require("./controller/message");


app.post(
    "/upload",
    upload.single("file"),
    uploadFile
);
app.get("/getPolicyByUserName", getPolicyByUserName);
app.get("/getAggregatedPoliciesByUser",getAggregatedPoliciesByUser)
app.post("/scheduleMessage", scheduleMessage);

module.exports = app;