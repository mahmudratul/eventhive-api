import { Request, Response } from "express";
import AppError from "../../utils/AppError";
import sendResponse from "../../utils/sendResponse";
import { authService } from "./auth.service";
import { validateSignup } from "./auth.validation";

const signup = async (req: Request, res: Response) => {
  const body = req.body ?? {};

  const errors = validateSignup(body);
  if (errors.length > 0) {
    throw new AppError(400, "Validation Error", errors);
  }

  const user = await authService.signup(body);
  sendResponse(res, 201, "User registered successfully", user);
};

export const authController = { signup };