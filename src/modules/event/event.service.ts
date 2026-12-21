import { pool } from "../../config/db";
import AppError from "../../utils/AppError";
import { EVENT_FIELDS } from "./event.validation";

type EventInput = {
  title: string;
  description: string;
  category: string;
  date: string;
  location: string;
  total_seats: number;
  price: number;
};

const createEvent = async (input: EventInput, organizerId: number) => {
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
      organizerId,
    ]
  );
  return result.rows[0];
};

const getAllEvents = async (search?: string) => {
  if (search) {
    const result = await pool.query(
      `SELECT * FROM events
       WHERE title ILIKE $1 OR description ILIKE $1
       ORDER BY created_at DESC`,
      [`%${search}%`]
    );
    return result.rows;
  }

  const result = await pool.query("SELECT * FROM events ORDER BY created_at DESC");
  return result.rows;
};

const getEventById = async (id: number) => {
  const result = await pool.query(
    `SELECT e.*, u.name AS organizer_name, u.email AS organizer_email
     FROM events e
     JOIN users u ON e.organizer_id = u.id
     WHERE e.id = $1`,
    [id]
  );

  const row = result.rows[0];
  if (!row) {
    throw new AppError(404, "Event not found");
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
      email: row.organizer_email,
    },
    created_at: row.created_at,
    updated_at: row.updated_at,
  };
};


const findOwnedEvent = async (eventId: number, userId: number) => {
  const result = await pool.query("SELECT * FROM events WHERE id = $1", [eventId]);
  const event = result.rows[0];

  if (!event) {
    throw new AppError(404, "Event not found");
  }
  if (event.organizer_id !== userId) {
    throw new AppError(403, "Forbidden: you are not the organizer of this event");
  }
  return event;
};




const updateEvent = async (eventId: number, userId: number, body: any) => {
  await findOwnedEvent(eventId, userId);

  const setParts: string[] =[];
  const values: unknown[] = [];

  for (const field of EVENT_FIELDS) {

    if (body[field] !== undefined) {
      values.push(body[field]);
      setParts.push(`${field} = $${values.length}`);
    }
  }
    if (body.total_seats !== undefined) {
    const soldResult = await pool.query(
      `SELECT COALESCE(SUM(tickets_booked), 0)::int AS sold
       FROM bookings
       WHERE event_id = $1 AND status = 'confirmed'`,[eventId]
    );
    const sold: number = soldResult.rows[0].sold;
    const newAvailable = body.total_seats - sold;

    if (newAvailable < 0) {
      throw new AppError(400, `total_seats cannot be lower than tickets already sold (${sold})`);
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



const deleteEvent = async (eventId: number, userId: number) => {
  await findOwnedEvent(eventId, userId);

  const confirmed = await pool.query(
    "SELECT COUNT(*)::int AS count FROM bookings WHERE event_id = $1 AND status = 'confirmed'",
    [eventId]
  );
  if (confirmed.rows[0].count > 0) {
   
    throw new AppError(400, "Cannot delete an event that has confirmed bookings");
  }



  await pool.query("DELETE FROM events WHERE id = $1", [eventId]);
};









export const eventService = { createEvent, getAllEvents, getEventById, updateEvent, deleteEvent, };