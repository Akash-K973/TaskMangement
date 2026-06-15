const jwt = require("jsonwebtoken")
const User = require("../module/user")

const userAuth = async (req,res,next)=>{
    try{
        const {token}=req.cookies;
    if(!token){
        return res.send("Please login!");
    }
    const decObject = jwt.verify(token,"Akash@973");
    const {_id} = decObject;
    const user = await User.findById(_id);
    if(!user){
        return res.send("User Invalid");
    }
    req.user=user;
    console.log();
    next();
    }
    catch(err){
        console.log("Error:"+err);
    }
}

module.exports = {userAuth}