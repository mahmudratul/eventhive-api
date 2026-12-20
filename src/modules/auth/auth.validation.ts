import { FieldError } from "../../utils/AppError";

//email validation kore nibo.
const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export const validateSignup = (body: any): FieldError[] => {
  const errors: FieldError[] = [];

  //no null name
  if (typeof body.name !== "string" || body.name.trim() === "") {
    errors.push({ field: "name", message: "Name is required" });
  } else if (body.name.length > 85) {
    errors.push({ field: "name", message: "Name must be at most 85 characters" });
  }

  if (typeof body.email !== "string" || !emailRegex.test(body.email.trim())) {
    errors.push({ field: "email", message: "A valid email is required" });
  } else if (body.email.length > 95) {
    errors.push({ field: "email", message: "Email must be at most 95 characters" });
  }

  if (typeof body.password !== "string" || body.password.length < 6) {
    errors.push({ field: "password", message: "Password must be at least 6 characters" });
  }

  if (body.role !== undefined && body.role !== "attendee" && body.role !== "organizer") {
    errors.push({ field: "role", message: "Role must be attendee or organizer" });
  }

  return errors;
};

//login validation
export const validateLogin = (body: any): FieldError[] => {
  const errors: FieldError[] = [];

  if (typeof body.email !== "string" || body.email.trim() === "") {
    errors.push({ field: "email", message: "Email is required" });
  }
  if (typeof body.password !== "string" || body.password === "") {
    errors.push({ field: "password", message: "Password is required" });
  }

  return errors;
};