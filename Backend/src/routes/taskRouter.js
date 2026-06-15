const express = require("express");
const taskRouter = express.Router();
const {userAuth}  = require("../middleware/auth")

const Task = require("../module/task");


taskRouter.post("/task/add",userAuth,async (req,res)=>{
    try{
        const user = req.user;
        const userId = req.user._id;
        console.log(userId);
        const {name,description,catagory} = req.body;
    const currentDate = await new Date();
    const task = new Task({
        userId,
        name,
        description,
        catagory,
        date:currentDate,
        status:"pending"
    })

    const saveTask = task.save();
    res.send(task);
    }
    catch(err){
        res.status(401).send(err);
        console.log("Error :"+err);
    }
})

taskRouter.put("/task/update/:taskId",userAuth,async (req,res)=>{
    try{
        const user = req.user;
        const userId = user._id;
        console.log(userId)
        const {taskId} = req.params;
    const updateTask = await Task.findOneAndUpdate(
        {_id:taskId,userId:userId},
        req.body,
        {new:true}
    )

    if(!updateTask){
        res.status(400).send("Task not found!");
    }
    res.json({
        message:"Task updated successfully",
        Task : updateTask
    })

    }
    catch(err){
        console.log("Error :"+err);
    }
})

taskRouter.delete("/task/delete/:taskId",userAuth,async(req,res)=>{
    try{
        const user = req.user;
        const userId = user._id;
        const {taskId} = req.params;
        const deleteTask = await Task.findOneAndDelete(
            {_id:taskId,userId:userId}
        )
        if(!deleteTask){
            res.status(400).send("Task Not found!");
        }
        res.json({
            message:"Delete successfully!",
        })
    }
    catch(err){
        console.log("Error :"+err);
    }
})

taskRouter.get("/task/search/:taskName",userAuth,async (req,res)=>{
    try{
        const {taskName} = req.params;
        const user = req.user;
        const userId = user._id;
        const searchTask = await Task.findOne({
            name : taskName,
            userId:userId
        })
        if(!searchTask){
            res.send("Task Not found!");
        }
        res.json({
            message : "Task Found!",
            Task : searchTask
        })
    }
    catch(err){
        console.log("Error:"+err);
    }
})

taskRouter.get("/task/all",userAuth,async (req,res)=>{
    const user = req.user;
    const userId = user._id;
    const tasks = await Task.find({userId});
    console.log(tasks);
    res.send(tasks);
})

taskRouter.use("/task",async(req,res)=>{
    res.send("Task Router");
})

module.exports = taskRouter;