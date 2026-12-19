import { Response } from "express";

const sendResponse=(
    res: Response,
    statuscode: number,
    success: boolean,
    message: string,
    data?: any,
   
)=>{
    res.status(statuscode).json({
        success,
        message,
        data,
    });

}
export default sendResponse;