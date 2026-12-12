const multer = require("multer");
const path = require("path");
const crypto = require("crypto");

const storage = multer.diskStorage({
    destination: function (req, file, cb) {
        cb(null, path.join(__dirname, "../uploads"));
    },

    filename: function (req, file, cb) {
        const extension = path.extname(file.originalname);

        cb(null, crypto.randomUUID() + extension);
    }
});

const fileFilter = (req, file, cb) => {
    const extension = path.extname(
        file.originalname
    ).toLowerCase();

    if (extension === ".csv" || extension === ".xlsx") {
        cb(null, true);
    } else {
        cb(new Error("Only CSV and XLSX files are allowed"));
    }
};

const upload = multer({
    storage: storage,
    fileFilter: fileFilter,
    limits: {
        fileSize: 10 * 1024 * 1024,
        files: 1
    }
});

module.exports = upload;