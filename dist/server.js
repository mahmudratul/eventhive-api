
      import { createRequire } from 'module';
      const require = createRequire(import.meta.url);
    

// src/config/db.ts
import pg from "pg";

// src/config/env.ts
import dotenv from "dotenv";
dotenv.config();
var config = {
  port: Number(process.env.PORT),
  //process.env reads data from env file. url and others 
  databaseUrl: process.env.DATABASE_URL,
  jwtSecret: process.env.JWT_SECRET,
  jwtExpiresIn: process.env.JWT_EXPIRES_IN
};
var env_default = config;

// src/config/db.ts
var { Pool } = pg;
var pool = new Pool({
  connectionString: env_default.databaseUrl
});
var initDB = async () => {
  await pool.query(`
    CREATE TABLE IF NOT EXISTS users (
      id SERIAL PRIMARY KEY,
        name VARCHAR(85) NOT NULL,
      email VARCHAR(95) NOT NULL UNIQUE,
      password TEXT NOT NULL,
      role VARCHAR(20) NOT NULL DEFAULT 'attendee'
     CHECK (role IN ('attendee', 'organizer')),
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
      updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    );
  `);
  await pool.query(`
    CREATE TABLE IF NOT EXISTS events (
      id SERIAL PRIMARY KEY,
      title VARCHAR(200) NOT NULL,
      description TEXT NOT NULL,
      category VARCHAR(50) NOT NULL,
      date TIMESTAMPTZ NOT NULL,
      location VARCHAR(255) NOT NULL,
      total_seats INT NOT NULL CHECK (total_seats > 0),
      available_seats INT NOT NULL
        CHECK (available_seats >= 0 AND available_seats <= total_seats),
      price NUMERIC(10, 2) NOT NULL CHECK (price >= 0),
      organizer_id INT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
      updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    );
  `);
  await pool.query(`
    CREATE TABLE IF NOT EXISTS bookings (
      id SERIAL PRIMARY KEY,
      event_id INT NOT NULL REFERENCES events(id) ON DELETE CASCADE,
    attendee_id INT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      tickets_booked INT NOT NULL CHECK (tickets_booked > 0),
      total_price NUMERIC(10, 2) NOT NULL CHECK (total_price >= 0),
      status VARCHAR(20) NOT NULL DEFAULT 'confirmed'
        CHECK (status IN ('confirmed', 'cancelled')),
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
      updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    );
  `);
  console.log("Database initialized successfully.");
};

// src/app.ts
import express from "express";

// src/utils/AppError.ts
var AppError = class extends Error {
  statusCode;
  errors;
  constructor(statusCode, message, errors) {
    super(message);
    this.statusCode = statusCode;
    this.errors = errors;
  }
};
var AppError_default = AppError;

// src/middleware/error.middleware.ts
var notFound = (req, res) => {
  res.status(404).json({
    success: false,
    message: `Route not found: ${req.method} ${req.originalUrl}`
  });
};
var errorHandler = (err, req, res, next) => {
  if (err instanceof AppError_default) {
    const body = { success: false, message: err.message };
    if (err.errors) {
      body.errors = err.errors;
    }
    return res.status(err.statusCode).json(body);
  }
  if (err.type === "entity.parse.failed") {
    return res.status(400).json({ success: false, message: "Invalid JSON in request body" });
  }
  if (err.code === "23505") {
    return res.status(409).json({ success: false, message: "Duplicate value" });
  }
  if (err.code === "23514") {
    return res.status(400).json({ success: false, message: "Invalid data" });
  }
  console.error(err);
  res.status(500).json({ success: false, message: "Internal Server Error" });
};

// src/modules/auth/auth.route.ts
import { Router } from "express";

// src/utils/sendResponse.ts
var sendResponse = (res, statuscode, message, data) => {
  res.status(statuscode).json({
    success: true,
    message,
    data
  });
};
var sendResponse_default = sendResponse;

// src/modules/auth/auth.service.ts
import bcrypt from "bcrypt";
import jwt from "jsonwebtoken";
var signup = async (input) => {
  const email = input.email.trim().toLowerCase();
  const existing = await pool.query("SELECT id FROM users WHERE email = $1", [email]);
  if (existing.rows.length > 0) {
    throw new AppError_default(409, "Email is already registered");
  }
  const hashedPassword = await bcrypt.hash(input.password, 10);
  const result = await pool.query(
    `INSERT INTO users (name, email, password, role)
     VALUES ($1, $2, $3, $4)
     RETURNING id, name, email, role, created_at, updated_at`,
    [input.name.trim(), email, hashedPassword, input.role || "attendee"]
  );
  return result.rows[0];
};
var login = async (emailInput, password) => {
  const email = emailInput.trim().toLowerCase();
  const result = await pool.query("SELECT * FROM users WHERE email = $1", [email]);
  const user = result.rows[0];
  if (!user) {
    throw new AppError_default(401, "Invalid email or password");
  }
  const isMatch = await bcrypt.compare(password, user.password);
  if (!isMatch) {
    throw new AppError_default(401, "Invalid email or password");
  }
  const token = jwt.sign({ id: user.id, role: user.role }, env_default.jwtSecret, {
    expiresIn: env_default.jwtExpiresIn
  });
  return {
    token,
    user: {
      id: user.id,
      name: user.name,
      email: user.email,
      role: user.role
    }
  };
};
var authService = { signup, login };

// src/modules/auth/auth.validation.ts
var emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
var validateSignup = (body) => {
  const errors = [];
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
  if (body.role !== void 0 && body.role !== "attendee" && body.role !== "organizer") {
    errors.push({ field: "role", message: "Role must be attendee or organizer" });
  }
  return errors;
};
var validateLogin = (body) => {
  const errors = [];
  if (typeof body.email !== "string" || body.email.trim() === "") {
    errors.push({ field: "email", message: "Email is required" });
  }
  if (typeof body.password !== "string" || body.password === "") {
    errors.push({ field: "password", message: "Password is required" });
  }
  return errors;
};

// src/modules/auth/auth.controller.ts
var signup2 = async (req, res) => {
  const body = req.body ?? {};
  const errors = validateSignup(body);
  if (errors.length > 0) {
    throw new AppError_default(400, "Validation Error", errors);
  }
  const user = await authService.signup(body);
  sendResponse_default(res, 201, "User registered successfully", user);
};
var login2 = async (req, res) => {
  const body = req.body ?? {};
  const errors = validateLogin(body);
  if (errors.length > 0) {
    throw new AppError_default(400, "Validation Error", errors);
  }
  const result = await authService.login(body.email, body.password);
  sendResponse_default(res, 200, "Login successful", result);
};
var authController = { signup: signup2, login: login2 };

// src/modules/auth/auth.route.ts
var router = Router();
router.post("/signup", authController.signup);
router.post("/login", authController.login);
var auth_route_default = router;

// src/modules/event/event.route.ts
import { Router as Router2 } from "express";

// src/middleware/auth.middleware.ts
import jwt2 from "jsonwebtoken";
var auth = (...allowedRoles) => {
  return (req, res, next) => {
    const header = req.headers.authorization;
    if (!header) {
      throw new AppError_default(401, "Unauthorized: token is missing");
    }
    const token = header.startsWith("Bearer ") ? header.slice(7) : header;
    let decoded;
    try {
      decoded = jwt2.verify(token, env_default.jwtSecret);
    } catch {
      throw new AppError_default(401, "Unauthorized: invalid or expired token");
    }
    req.user = { id: decoded.id, role: decoded.role };
    if (allowedRoles.length > 0 && !allowedRoles.includes(decoded.role)) {
      throw new AppError_default(403, "Forbidden: you do not have permission");
    }
    next();
  };
};
var auth_middleware_default = auth;

// src/utils/parseId.ts
var parseId = (value) => {
  const id = Number(value);
  if (!Number.isInteger(id) || id <= 0) {
    throw new AppError_default(400, "Invalid id", [
      {
        field: "id",
        message: "Id must be a positive integer"
      }
    ]);
  }
  return id;
};
var parseId_default = parseId;

// src/modules/event/event.validation.ts
var EVENT_FIELDS = [
  "title",
  "description",
  "category",
  "date",
  "location",
  "total_seats",
  "price"
];
var checkField = (field, value, errors) => {
  if (["title", "description", "category", "location"].includes(field)) {
    if (typeof value !== "string" || value.trim() === "") {
      errors.push({
        field,
        message: `${field} must be a non-empty string`
      });
    }
  }
  if (field === "date") {
    if (typeof value !== "string" || isNaN(new Date(value).getTime())) {
      errors.push({
        field,
        message: "date must be a valid date"
      });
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
var validateCreateEvent = (body) => {
  const errors = [];
  for (const field of EVENT_FIELDS) {
    if (body[field] === void 0) {
      errors.push({ field, message: `${field} is required` });
    } else {
      checkField(field, body[field], errors);
    }
  }
  return errors;
};
var validateUpdateEvent = (body) => {
  const errors = [];
  const sentFields = EVENT_FIELDS.filter((field) => body[field] !== void 0);
  if (sentFields.length === 0) {
    errors.push({ field: "body", message: "Provide at least one field to update" });
  }
  for (const field of sentFields) {
    checkField(field, body[field], errors);
  }
  return errors;
};

// src/modules/event/event.service.ts
var createEvent = async (input, organizerId) => {
  const result = await pool.query(
    `INSERT INTO events
       (title, description, category, date, location, total_seats, available_seats, price, organizer_id)
     VALUES ($1, $2, $3, $4, $5, $6, $6, $7, $8)
     RETURNING *`,
    [
      input.title,
      input.description,
      input.category,
      input.date,
      input.location,
      input.total_seats,
      input.price,
      organizerId
    ]
  );
  return result.rows[0];
};
var getAllEvents = async (search) => {
  if (search) {
    const result2 = await pool.query(
      `SELECT * FROM events
       WHERE title ILIKE $1 OR description ILIKE $1
       ORDER BY created_at DESC`,
      [`%${search}%`]
    );
    return result2.rows;
  }
  const result = await pool.query("SELECT * FROM events ORDER BY created_at DESC");
  return result.rows;
};
var getEventById = async (id) => {
  const result = await pool.query(
    `SELECT e.*, u.name AS organizer_name, u.email AS organizer_email
     FROM events e
     JOIN users u ON e.organizer_id = u.id
     WHERE e.id = $1`,
    [id]
  );
  const row = result.rows[0];
  if (!row) {
    throw new AppError_default(404, "Event not found");
  }
  return {
    id: row.id,
    title: row.title,
    description: row.description,
    category: row.category,
    date: row.date,
    location: row.location,
    total_seats: row.total_seats,
    available_seats: row.available_seats,
    price: row.price,
    organizer_id: row.organizer_id,
    organizer: {
      id: row.organizer_id,
      name: row.organizer_name,
      email: row.organizer_email
    },
    created_at: row.created_at,
    updated_at: row.updated_at
  };
};
var findOwnedEvent = async (eventId, userId) => {
  const result = await pool.query("SELECT * FROM events WHERE id = $1", [eventId]);
  const event = result.rows[0];
  if (!event) {
    throw new AppError_default(404, "Event not found");
  }
  if (event.organizer_id !== userId) {
    throw new AppError_default(403, "Forbidden: you are not the organizer of this event");
  }
  return event;
};
var updateEvent = async (eventId, userId, body) => {
  await findOwnedEvent(eventId, userId);
  const setParts = [];
  const values = [];
  for (const field of EVENT_FIELDS) {
    if (body[field] !== void 0) {
      values.push(body[field]);
      setParts.push(`${field} = $${values.length}`);
    }
  }
  if (body.total_seats !== void 0) {
    const soldResult = await pool.query(
      `SELECT COALESCE(SUM(tickets_booked), 0)::int AS sold
       FROM bookings
       WHERE event_id = $1 AND status = 'confirmed'`,
      [eventId]
    );
    const sold = soldResult.rows[0].sold;
    const newAvailable = body.total_seats - sold;
    if (newAvailable < 0) {
      throw new AppError_default(400, `total_seats cannot be lower than tickets already sold (${sold})`);
    }
    values.push(newAvailable);
    setParts.push(`available_seats = $${values.length}`);
  }
  setParts.push("updated_at = NOW()");
  values.push(eventId);
  const sql = `UPDATE events SET ${setParts.join(", ")} WHERE id = $${values.length} RETURNING *`;
  const result = await pool.query(sql, values);
  return result.rows[0];
};
var deleteEvent = async (eventId, userId) => {
  await findOwnedEvent(eventId, userId);
  const confirmed = await pool.query(
    "SELECT COUNT(*)::int AS count FROM bookings WHERE event_id = $1 AND status = 'confirmed'",
    [eventId]
  );
  if (confirmed.rows[0].count > 0) {
    throw new AppError_default(400, "Cannot delete an event that has confirmed bookings");
  }
  await pool.query("DELETE FROM events WHERE id = $1", [eventId]);
};
var eventService = { createEvent, getAllEvents, getEventById, updateEvent, deleteEvent };

// src/modules/event/event.controller.ts
var createEvent2 = async (req, res) => {
  const body = req.body ?? {};
  const errors = validateCreateEvent(body);
  if (errors.length > 0) {
    throw new AppError_default(400, "Validation Error", errors);
  }
  const event = await eventService.createEvent(body, req.user.id);
  sendResponse_default(res, 201, "Event created successfully", event);
};
var getAllEvents2 = async (req, res) => {
  const search = typeof req.query.search === "string" ? req.query.search : void 0;
  const events = await eventService.getAllEvents(search);
  sendResponse_default(res, 200, "Events retrieved successfully", events);
};
var getEventById2 = async (req, res) => {
  const id = parseId_default(req.params.id);
  const event = await eventService.getEventById(id);
  sendResponse_default(res, 200, "Event retrieved successfully", event);
};
var updateEvent2 = async (req, res) => {
  const id = parseId_default(req.params.id);
  const body = req.body ?? {};
  const errors = validateUpdateEvent(body);
  if (errors.length > 0) {
    throw new AppError_default(400, "Validation Error", errors);
  }
  const event = await eventService.updateEvent(id, req.user.id, body);
  sendResponse_default(res, 200, "Event updated successfully", event);
};
var deleteEvent2 = async (req, res) => {
  const id = parseId_default(req.params.id);
  await eventService.deleteEvent(id, req.user.id);
  sendResponse_default(res, 200, "Event deleted successfully", null);
};
var eventController = {
  createEvent: createEvent2,
  getAllEvents: getAllEvents2,
  getEventById: getEventById2,
  updateEvent: updateEvent2,
  deleteEvent: deleteEvent2
};

// src/modules/event/event.route.ts
var router2 = Router2();
router2.post("/", auth_middleware_default("organizer"), eventController.createEvent);
router2.get("/", eventController.getAllEvents);
router2.get("/:id", eventController.getEventById);
router2.patch("/:id", auth_middleware_default(), eventController.updateEvent);
router2.delete("/:id", auth_middleware_default(), eventController.deleteEvent);
var event_route_default = router2;

// src/app.ts
var app = express();
app.use(express.json());
app.get("/", (req, res) => {
  res.json({ success: true, message: "EventHive API is running" });
});
app.use("/api/v1/auth", auth_route_default);
app.use("/api/v1/events", event_route_default);
app.use(notFound);
app.use(errorHandler);
var app_default = app;

// src/server.ts
initDB().catch((error) => {
  console.error("Failed to initialise database:", error);
});
if (!process.env.VERCEL) {
  app_default.listen(env_default.port, () => {
    console.log(`Server is running on port ${env_default.port}`);
  });
}
var server_default = app_default;
export {
  server_default as default
};
//# sourceMappingURL=server.js.map