import express from "express";
import { Request, Response } from "express";
import { errorHandler, notFound } from "./middleware/error.middleware";


const app = express();

app.use(express.json());
app.use(notFound);
app.use(errorHandler);


app.get("/", (req: Request, res: Response) => {
  res.json({ success: true, message: "EventHive API is running" });
});










export default app;