import { Request, Response } from "express";
import AppError from "../../utils/AppError";
import getUser from "../../utils/getUser";
import parseId from "../../utils/parseId";
import sendResponse from "../../utils/sendResponse";
import { eventService } from "./event.service";
import { validateCreateEvent } from "./event.validation"; 
import { validateUpdateEvent } from "./event.validation";

const createEvent = async (req: Request, res: Response) => {
  const body = req.body ?? {};

  const errors = validateCreateEvent(body);
  if (errors.length > 0) {
    throw new AppError(400, "Validation Error", errors);
  }

  const event = await eventService.createEvent(body, getUser(req).id);
  sendResponse(res, 201, "Event created successfully", event);
};

const getAllEvents = async (req: Request, res: Response) => {
  const search = typeof req.query.search === "string" ? req.query.search : undefined;
  const events = await eventService.getAllEvents(search);
  sendResponse(res, 200, "Events retrieved successfully", events);
};

const getEventById = async (req: Request, res: Response) => {
  const id = parseId(req.params.id as string);
  const event = await eventService.getEventById(id);
  sendResponse(res, 200, "Event retrieved successfully", event);
};


const updateEvent = async (req: Request, res: Response) => {
  const id = parseId(req.params.id as string);
  const body = req.body ?? {};

  const errors = validateUpdateEvent(body);
  if (errors.length > 0) {
    throw new AppError(400, "Validation Error", errors);
  }

  const event = await eventService.updateEvent(id, getUser(req).id, body);
  sendResponse(res, 200, "Event updated successfully", event);
};




const deleteEvent = async (req: Request, res: Response) => {
  const id = parseId(req.params.id as string);
  await eventService.deleteEvent(id, getUser(req).id);
  sendResponse(res, 200, "Event deleted successfully", null);
};

export const eventController = {
  createEvent, getAllEvents, getEventById, updateEvent, deleteEvent,
};