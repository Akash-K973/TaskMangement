const mongoose = require("mongoose");

const taskSchema = new mongoose.Schema({
    userId : {
        type : mongoose.Types.ObjectId,
        required:true
    },
    name : {
        type : String
    },
    description : {
        type : String
    },
    catagory : {
        type : String
    },
    date : {
        type : String
    },
    status : {
        type : String
    }
},{
    timestamps:true,
}
)


module.exports = mongoose.model("Task",taskSchema);