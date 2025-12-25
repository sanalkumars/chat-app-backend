import mongoose from "mongoose";


const connectDB = async () => {
    const url = process.env.MONGO_URI // atlas uri
    const url2 = process.env.MONGODB_URI // compose uri for local testing 

    if (!url2) {
         throw new Error("MongoDB Connection URI is Missing!!!")
    }

    try {
        await mongoose.connect(url2,{
            dbName:"MicroServiceChatApp"
        })
        console.log("DB Connected Successfully....");
    } catch (error) {
        console.error("Fail to Connect to DB",error);
        process.exit(1); //existing from this function 
        
    }
}

export default connectDB;