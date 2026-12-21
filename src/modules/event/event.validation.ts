import { FieldError } from "../../utils/AppError";

export const EVENT_FIELDS = [
  "title",
  "description",
  "category",
  "date",
  "location",
  "total_seats",
  "price",
];

const checkField = (field: string, value: any, errors: FieldError[]) => {
  if (["title", "description", "category", "location"].includes(field)) {
   
    if (typeof value !== "string" || value.trim() === "") {
      errors.push({ field, 
        message: `${field} must be a non-empty string` });
    }
  }
  if (field === "date") {
    if (typeof value !== "string" || isNaN(new Date(value).getTime())) {
      errors.push({ field, 
        message: "date must be a valid date" });
    }
  }
  if (field === "total_seats") {
    if (!Number.isInteger(value) || value <= 0) {
      errors.push({ field, message: "total_seats must be an integer greater than 0" });
    }
  }
  if (field === "price") {
    if (typeof value !== "number" || isNaN(value) || value < 0) {
      errors.push({ field, message: "price must be a number 0 or greater" });
    }
  }
};

export const validateCreateEvent = (body: any): FieldError[] => {
  const errors: FieldError[] = [];

  for (const field of EVENT_FIELDS) {
    if (body[field] === undefined) {
      errors.push({ field, message: `${field} is required` });
    } 
    else {
      checkField(field, body[field], errors);
    }
  }

  return errors;
};


export const validateUpdateEvent = (body: any): FieldError[] => {
  const errors: FieldError[] =[];

  const sentFields =EVENT_FIELDS.filter((field) => body[field] !== undefined);

  if (sentFields.length === 0) {
    errors.push({ field: "body", message: "Provide at least one field to update" });
  }
  for (const field of sentFields) {
    checkField(field, body[field], errors);
  }

  return errors;
};