import bcrypt from "bcrypt";
import { pool } from "../../config/db";
import AppError from "../../utils/AppError";

type SignupInput ={
  name: string;
  email: string;
  password: string;
  role?: "attendee" | "organizer";
};
//role ooptional jekono ekta hote pare default an

const signup = async (input: SignupInput) => {
  const email = input.email.trim().toLowerCase();

  const existing = await pool.query("SELECT id FROM users WHERE email = $1", [email]);
  if (existing.rows.length > 0) {
    throw new AppError(409, "Email is already registered");
  }

  const hashedPassword = await bcrypt.hash(input.password, 10);

  const result = await pool.query(
    `INSERT INTO users (name, email, password, role)
     VALUES ($1, $2, $3, $4)
     RETURNING id, name, email, role, created_at, updated_at`,
    [input.name.trim(), email, hashedPassword, input.role || "attendee"]
  );

  return result.rows[0];
};


export const authService = { signup };