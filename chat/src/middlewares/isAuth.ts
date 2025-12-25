import type { NextFunction, Request, Response } from "express";
import jwt, { type JwtPayload } from "jsonwebtoken"



interface IUser  extends Document {
    _id:string;
    name:string;
    email:string
}
export type AuthenticatedRequest = Request & {
  user?: IUser | null;
};

// using :Promise<void> means that this function does not return any value 
export const isAuth = async (req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> => {

    try {
        const authHeader = req.headers.authorization;
        console.log("auth header is ", authHeader);
        
        if (!authHeader || !authHeader.startsWith("Bearer ")) {
            res.status(401).json({ message: "UnAutherized user" })
            return
        }

        const token = authHeader.split(" ")[1];
        if (!token) {
            res.status(401).json({ message: "Token missing" });
            return;
        }

        if (!process.env.JWT_SECRET) {
            throw new Error("JWT_SECRET is not defined in environment variables");
        }

        const decodedToken = jwt.verify(token, process.env.JWT_SECRET) as JwtPayload;

        if (!decodedToken || !decodedToken.user) {
            res.status(401).json({ message: "Invalid Token" })
            return
        }

        req.user = decodedToken.user;

        next();
    } catch (error) {
        console.log("error occured is ", error);
        res.status(401).json({ message: "Please Login - JWT  Error" })

    }
} 

