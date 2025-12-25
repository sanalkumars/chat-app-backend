// this file is for creating a boiler plate code for try-catch statement since its is used in every controller

import type { NextFunction, Request, RequestHandler, Response } from "express";


const TryCatch = (handler : RequestHandler) :RequestHandler => {
        return async (req:Request, res: Response,next:NextFunction) => {
            
            try {
                await handler(req,res,next);
            } catch (error:any) {
                console.log("error occured is ",error);
                
                res.status(500).json({message : error?.message ||"Internl Server Error!!!, Please Try Later"})
            }
        }
}

export default TryCatch;