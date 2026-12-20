import { NextFunction, Request, Response } from "express";
import jwt from "jsonwebtoken";
import config from "../config/env";
import AppError from "../utils/AppError";

type Role = "attendee" | "organizer";

const auth = (...allowedRoles: Role[]) => {
    
  return (req: Request, res: Response, next: NextFunction) => {
    const header = req.headers.authorization;


    if (!header) {
      throw new AppError(401, "Unauthorized: token is missing");
    }

    const token = header.startsWith("Bearer ") ? header.slice(7) : header;

    let decoded: { id: number; role: Role };
    try {
      decoded = jwt.verify(token, config.jwtSecret) as { id: number; role: Role };
    } catch {
      throw new AppError(401, "Unauthorized: invalid or expired token");
    }

    req.user = { id: decoded.id, role: decoded.role };

    if (allowedRoles.length > 0 && !allowedRoles.includes(decoded.role)) {
      throw new AppError(403, "Forbidden: you do not have permission");
    }

    next();
  };
};

export default auth;