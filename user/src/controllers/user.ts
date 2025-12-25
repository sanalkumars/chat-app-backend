import generateToken from "../config/generateToken.js";
import { publichToQueue } from "../config/rabbitmq.js";
import TryCatch from "../config/TryCatch.js";
import { redisClient } from "../index.js";
import type { AuthRequest } from "../middlewares/isAuth.js";
import { User } from "../model/User.js";
import { usernameFromEmail } from "../utils/index.js";


export const LoginUser = TryCatch( async (req,res) => {
    
    const { email } = req.body;

    // before sending an otp first check the rate limit 

    const rateLimitKey = `otp:ratelimt:${email}`
    const rateLimit = await redisClient.get(rateLimitKey)

    if (rateLimit) {
        return res.status(429).json({
            message:"To many request for otp, Please wait before requesting ne Otp"
        })
    }

    const otp = Math.floor(100000 + Math.random()*900000).toString(); // creating an 6-digit otp
    console.log("otp generated",otp);
    // now we save the otp in the redis with the email
    const otpKey = `otp:${email}`;

    // saving otp to redis
    await redisClient.set(otpKey,otp,{
        EX:300 //expire in 5-mins
    });

    // saving the rate limit in redis
    await redisClient.set(rateLimitKey,"true",{
        EX:60
    });

    // now we create the message for the mail service , which will consume this and send the mail
    const message ={
        to:email,
        subject:"Your Otp For Verification",
        body:`Your otp is ,${otp},Valid for 5-mins`
    }
    // sending to rabbitmq
    await publichToQueue("send-otp",message);
    res.status(200).json({
        message:"Otp send successfully"
    })
    

})

// function for verifying the user

export const verifyUser = TryCatch(async (req,res) => {
    
    const { email , otp : EnteredOtp } = req.body;    
    

    if (!email || !EnteredOtp) {
        return res.status(400).json({
            message:"Missing Credentials❌❌❌"
        })
    }

    const otpKey = `otp:${email}`
            console.log("otpKey",otpKey);

    const storedOtp = await redisClient.get(otpKey);

    if (!storedOtp || storedOtp!==EnteredOtp) {
        return res.status(400).json({
            message:"Invalid  or Expired Otp"
        })
    }

    // if the above condition is not true then otp is valid and is checked , then we remove the otp from the redis ,and find the user

    await redisClient.del(otpKey); //removes the otp of this particular key
    let user = await User.findOne({email}); // returns the one user , if find is used returns an array of users

    if (!user) { //if the user is not found for the particular user we create a new user
        // const name = email.slice(0,8)
        const name = usernameFromEmail(email);
        user = await User.create({ email , name});
    }

    const token = generateToken(user);

    res.json({
        message:" User Verfied Successfully...",
        user,
        token
    })
})


export const getProfile = TryCatch(async (req:AuthRequest,res) => {
    const user = req.user

    res.json(user);
})

export const updateProfile = TryCatch( async (req:AuthRequest,res) => {
    
    const user = await User.findById( req.user?._id);

    if (!user) {
        res.status(400).json({ message:"User Not Found!!!"});
        return;
    }
    // update teh username 
    user.name = req.body.name

    await user.save();

    // create a new token that contains the updated data of the user

    const token =  generateToken(user);

    res.status(201).json({ 
        message:"Profile Updated Successfully...",
        user,
        token
    });
});

// api for fetching all users
export const getAllUsers = TryCatch(async (req:AuthRequest,res) => {
    
    const users = await User.find() // returns an array of users

    res.json({
        message:" Users fetched successfully...",
        users
    });
})
// api for fetching a particular user
export const getUser = TryCatch(async (req,res) => {
    
    const user = await User.findById(req.params.id) // returns an array of users

    res.json(user);
})