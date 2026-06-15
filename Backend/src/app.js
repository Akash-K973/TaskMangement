const express = require("express");
const cors = require("cors");
const cookieParser = require("cookie-parser");

const DbConnect = require("./database/database"); 
const taskRouter = require("./routes/taskRouter");
const authRouter = require("./routes/auth");

const Task = require("./module/task");

DbConnect().then(()=>{
    console.log("Database Connected");
    app.listen(PORT,()=>{
    console.log(`Server is successfull listening on ${PORT}`);
})
}).catch((err)=>{
    console.log("Database not connected")
})

const app = express();


const PORT = 5000;

app.use(cors());
app.use(express.json())
app.use(cookieParser())


app.use("/",taskRouter);
app.use("/",authRouter);

app.get("/", (req, res) => {
    res.send("Home Page");
});


