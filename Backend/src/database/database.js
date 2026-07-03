const mongoose = require("mongoose");
const dotenv = require("dotenv").config();

const DbConnect = async ()=>{
    await mongoose.connect(process.env.DATABASE_API);
};


module.exports = DbConnect;