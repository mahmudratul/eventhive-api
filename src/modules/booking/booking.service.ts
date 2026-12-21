import { pool } from "../../config/db";
import AppError from "../../utils/AppError";

const createBooking = async (eventId: number, ticketsBooked: number, userId: number) => {
  const client = await pool.connect();

  try {
    await client.query("BEGIN");

    const eventResult = await client.query(
      "SELECT * FROM events WHERE id = $1 FOR UPDATE",[eventId]);


    const event = eventResult.rows[0];

    if (!event) {
      throw new AppError(404, "Event not found");
    }
    if (event.organizer_id === userId) {
      throw new AppError(403, "Organizers cannot book tickets for their own events");
    }
    if (new Date(event.date) < new Date()) {
      throw new AppError(400, "This event has already taken place");
    }
    if (event.available_seats < ticketsBooked) {
      throw new AppError(400, "Insufficient available seats for this event");
    }

    const totalPrice = Number(event.price) * ticketsBooked;




    await client.query(
      `UPDATE events
       SET available_seats = available_seats - $1, updated_at = NOW()
       WHERE id = $2`, [ticketsBooked, eventId]);

    const bookingResult = await client.query(
      `INSERT INTO bookings (event_id, attendee_id, tickets_booked, total_price)
       VALUES ($1, $2, $3, $4)
       RETURNING *`,[eventId, userId, ticketsBooked, totalPrice]
);

    await client.query("COMMIT");
    return bookingResult.rows[0];
  } 
  catch (error) {
    await client.query("ROLLBACK");
    throw error;
  } 
  
  finally {
    client.release();
  }
};

export const bookingService = { createBooking };