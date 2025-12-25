import express from "express";
import dotenv from "dotenv"
import { startSendOtpConsumer } from "./consumer.js";


dotenv.config();
// starting and listening to the queue for sending the mail
startSendOtpConsumer();

const app = express();

const port = process.env.PORT;


app.listen(port,()=>{
    console.log(`Server is running on port ${port}`);
    
});