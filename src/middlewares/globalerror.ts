import { NextFunction,Request,Response } from "express";
import { AppError } from "../services/errorhandler";
import { success } from "zod";

export function globalerror(err:AppError,req:Request,res:Response,next:NextFunction){
    const message=err.message
    const statusCode=err.statusCode||500
res.status(statusCode).json({
    success:false,
    message
})

}
