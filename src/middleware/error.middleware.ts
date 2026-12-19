import {  Request, Response, NextFunction} from "express";
import AppError from "../utils/AppError";

export const notFound = (req: Request, res: Response) => {
  res.status(404).json({
    success: false,
    message: `Route not found: ${req.method} ${req.originalUrl}`,
  });
};


//req handler create korbo. express 4 ta parameter niye error handle kore


export const errorHandler = (
  err: any,
  req: Request,
  res: Response,
  next: NextFunction
) => {
  // 1. Errors threw on purpose
  if (err instanceof AppError) {
    //instanceof check which class an object was created from.
    const body: any = { success: false, message: err.message };
    if (err.errors) {
      body.errors = err.errors;
    }
    return res.status(err.statusCode).json(body);
  }

  // 2. Broken JSON in the request body
  if (err.type === "entity.parse.failed") {
    return res.status(400).json({ success: false, message: "Invalid JSON in request body" });
  }

  // 3. PostgreSQL errors
  if (err.code === "23505") {
    return res.status(409).json({ success: false, message: "Duplicate value" });
  }
  if (err.code === "23514") {
    return res.status(400).json({ success: false, message: "Invalid data" });
  }

  // 4. Anything else
  console.error(err);
  res.status(500).json({ success: false, message: "Internal Server Error" });
};