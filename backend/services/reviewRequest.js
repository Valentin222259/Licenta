"use strict";

const { query } = require("../config/db");
const { sendReviewRequest } = require("./email");

/**
 * Trimite cererea de recenzie o singură dată per rezervare.
 *
 * Cererea poate porni din două locuri: jobul de la 12:00 și adminul, când
 * marchează rezervarea ca finalizată. Baza de date decide cine o trimite:
 * UPDATE-ul reușește doar pentru primul.
 *
 * @returns {Promise<boolean>} true dacă emailul a plecat acum
 */
async function sendReviewRequestOnce(bookingId, email, data, lang) {
  const { rowCount } = await query(
    `UPDATE bookings SET review_requested_at = NOW()
     WHERE id = $1 AND review_requested_at IS NULL`,
    [bookingId],
  );
  if (rowCount === 0) return false;

  try {
    await sendReviewRequest(email, data, lang);
    return true;
  } catch (err) {
    // Emailul nu a plecat, deci lăsăm loc pentru o nouă încercare
    await query(
      `UPDATE bookings SET review_requested_at = NULL WHERE id = $1`,
      [bookingId],
    );
    throw err;
  }
}

module.exports = { sendReviewRequestOnce };
