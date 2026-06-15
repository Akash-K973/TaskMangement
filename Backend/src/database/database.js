const mongoose = require("mongoose");

const DbConnect = async ()=>{
    await mongoose.connect("mongodb+srv://akash973:zGKu3fvnjsmGEXY@cluster0.o6gnbzk.mongodb.net/TaskManagement");
};


module.exports = DbConnect;