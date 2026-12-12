const mongoose = require("mongoose");
const Agent = require("../model/agent")
const User = require("../model/user")
const Account = require("../model/account")
const LOB = require("../model/lob")
const Carrier = require("../model/carrier")
const Policy = require("../model/policy")
const ScheduledMessage = require("../model/scheduledMessage");
const Message = require("../model/message");
require("dotenv").config();

const connectDb = async()=>{
    try{
        // await mongoose.connect("mongodb+srv://maithrirajashekarp_db_user:TdkOF1Jb1Rdy51Zv@cluster0.kwzkq1k.mongodb.net/insuranceDB")
        await mongoose.connect(process.env.MONGO_URI)

        console.log("MongoDB connected successfully")
         await Promise.all([
            Agent.init(),
            User.init(),
            Account.init(),
            LOB.init(),
            Carrier.init(),
            Policy.init(),
            ScheduledMessage.init(),
            Message.init()
        ]);

    }catch(error){
        console.log("MongoDB connection failed",error);
        process.exit(1);
    }
}

module.exports = connectDb;