import express, { Request, Response } from "express";
import { errorHandler, notFound } from "./middleware/error.middleware";
import authRoutes from "./modules/auth/auth.route";
import auth from "./middleware/auth.middleware";
import eventRoutes from "./modules/event/event.route";

const app = express();

// Middleware 
app.use(express.json());

//  Routes
app.get("/", (req: Request, res: Response) => {
  res.json({ success: true, message: "EventHive API is running" });
});


//auth
app.use("/api/v1/auth", authRoutes);

// error Catch
app.use("/api/v1/events", eventRoutes);
app.use(notFound);
app.use(errorHandler);

export default app;