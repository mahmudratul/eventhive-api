import { Request, Response } from "express";
import AppError from "../../utils/AppError";
import getUser from "../../utils/getUser";
import sendResponse from "../../utils/sendResponse";
import { bookingService } from "./booking.service";
import { validateCreateBooking } from "./booking.validation";
import parseId from "../../utils/parseId";

const createBooking = async (req: Request, res: Response) => {
  const body = req.body ?? {

  };


  const errors = validateCreateBooking(body);
  if (errors.length > 0) { throw new AppError(400, "Validation Error", errors);}

  const booking = await bookingService.createBooking(
    body.event_id, body.tickets_booked, getUser(req).id
  );
  sendResponse(res, 201, "Tickets booked successfully", booking);
};



const getMyBookings = async (req: Request, res: Response) => {
  const bookings = await bookingService.getMyBookings(getUser(req).id);
  sendResponse(res, 200, "Bookings retrieved successfully", bookings);
};

const cancelBooking = async (req: Request, res: Response) => {
  const id = parseId(req.params.id as string);
  const booking = await bookingService.cancelBooking(id, getUser(req).id);
  sendResponse(res, 200, "Booking cancelled successfully", booking);
};

export const bookingController = { createBooking, getMyBookings, cancelBooking};