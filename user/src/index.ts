import express from "express";
import dotenv from "dotenv"
import connectDB from "./config/db.js";
import { createClient } from "redis";
import userRoutes from "./routes/user.js"
import { connectRabbitMQ } from "./config/rabbitmq.js";
import cors from "cors";

dotenv.config();

const app = express();

const port = process.env.PORT;
const redisUrl = process.env.REDIS_URL;




if (!redisUrl) {
    throw new Error('REDIS_URL environment variable is required');
}

connectDB()

connectRabbitMQ(); //

export const redisClient = createClient({
    url: redisUrl,
});

// Connect to Redis
redisClient.connect().then(() => {
    console.log('Connected to Redis');
}).catch((err) => {
    console.error('Redis connection error:', err);
});

app.use(express.json()); // helps to parse the json body from the request

app.use(cors()); // helps to make connection from front-end to backend 

app.use("/api/v1",userRoutes)

app.listen(port,()=>{
    console.log(`Server is running on port ${port}`);
    
});