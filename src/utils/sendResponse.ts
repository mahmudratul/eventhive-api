import { Response } from "express";

const sendResponse=(
    res: Response,
    statuscode: number,
    message: string,
    data: unknown,
   
)=>{
    res.status(statuscode).json({
        success: true,
        message,
        data,
    });

}
export default sendResponse;