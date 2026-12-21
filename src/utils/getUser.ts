import { Request } from "express";
import AppError from "./AppError";

const getUser = (req: Request) => {
  if (!req.user) {
    throw new AppError(401, "Unauthorized");
  }
  return req.user;
};

export default getUser;