
import { FieldError } from "../../utils/AppError";



export const validateCreateBooking = (body: any): FieldError[] => {
  const errors: FieldError[]= [];

  if (!Number.isInteger(body.event_id) || body.event_id <= 0) {
    errors.push({ field: "event_id", message: "event_id must be a positive integer" });
  }
  if (!Number.isInteger(body.tickets_booked) || body.tickets_booked < 1) {
    errors.push({ field: "tickets_booked", message: "Must be at least 1" });
  }

  return errors;
};