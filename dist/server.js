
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
    [input.name.trim(), email, hashedPassword, input.role]
  );
  return result.rows[0];
};
var authService = { signup };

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
var authController = { signup: signup2 };

// src/modules/auth/auth.route.ts
var router = Router();
router.post("/signup", authController.signup);
var auth_route_default = router;

// src/app.ts
var app = express();
app.use(express.json());
app.use(notFound);
app.use(errorHandler);
app.use("/api/v1/auth", auth_route_default);
app.get("/", (req, res) => {
  res.json({ success: true, message: "EventHive API is running" });
});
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