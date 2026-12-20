import { Request, Response } from "express";
import AppError from "../../utils/AppError";
import sendResponse from "../../utils/sendResponse";
import { authService } from "./auth.service";
import { validateSignup, validateLogin} from "./auth.validation";

const signup = async (req: Request, res: Response) => {
  const body = req.body ?? {};

  const errors = validateSignup(body);
  if (errors.length > 0) {
    throw new AppError(400, "Validation Error", errors);
  }

  const user = await authService.signup(body);
  sendResponse(res, 201, "User registered successfully", user);
};

const login = async (req: Request, res: Response) => {
  const body = req.body ?? {};

  const errors = validateLogin(body);
  if (errors.length > 0) {
    throw new AppError(400, "Validation Error", errors);
  }

  const result = await authService.login(body.email, body.password);
  sendResponse(res, 200, "Login successful", result);
};



export const authController = { signup, login };