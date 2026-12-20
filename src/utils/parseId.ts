import AppError from "./AppError";

const parseId = (value: string): number => {
  const id = Number(value);
  if (!Number.isInteger(id) || id <= 0) {
    throw new AppError(400, "Invalid id", [
      { field: "id",
         message: "Id must be a positive integer" },
    ]);
  }
  return id;
};

export default parseId;