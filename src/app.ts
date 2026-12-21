import express, { Request, Response } from "express";
import { errorHandler, notFound } from "./middleware/error.middleware";
import authRoutes from "./modules/auth/auth.route";
import auth from "./middleware/auth.middleware";
import eventRoutes from "./modules/event/event.route";
import bookingRoutes from "./modules/booking/booking.route";

const app = express();

// Middleware 
app.use(express.json());

//  Routes
app.get("/", (req: Request, res: Response) => {
  res.json({ success: true, message: "EventHive API is running" });
});


app.use("/api/v1/auth", authRoutes);



app.use("/api/v1/events", eventRoutes);

app.use("/api/v1/bookings", bookingRoutes);
app.use(notFound);
app.use(errorHandler);

export default app;