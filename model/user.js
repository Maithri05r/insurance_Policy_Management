const mongoose = require("mongoose");

const userSchema = new mongoose.Schema({
    firstName:{
        type: String,
        required:true,
        unquie:true,
        trim:true,
        index:true
    },
    dob: {
        type: Date
    },
    address: {
        type: String,
        trim: true
    },
    phoneNumber: {
        type: String
    },
    state: {
        type: String
    },
    zipCode: {
        type: String
    },
    email: {
        type: String,
        required: true,
        trim: true,
        lowercase: true
    },
    gender: {
        type: String
    },
    userType: {
        type: String
    }
},{
    timestamps: true
})

module.exports = mongoose.model("User",userSchema,"users")