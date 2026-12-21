import { Router } from "express";
import auth from "../../middleware/auth.middleware";
import { bookingController } from "./booking.controller";

const router = Router();

router.post("/", auth("attendee", "organizer"), bookingController.createBooking);

export default router;