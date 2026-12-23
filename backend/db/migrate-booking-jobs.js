/**
 * migrate-booking-jobs.js
 *
 * Aduce tabelul bookings la zi cu codul rezervărilor și al joburilor automate:
 *  - extras_json, extras_price : opțiunile alese (mic dejun, cină, ciubăr)
 *  - guest_data                : datele din buletin, completate la check-in
 *  - payment_method            : "card" | "bank_transfer" | "reception"
 *                                (jobul de expirare anulează doar transferurile)
 *  - review_requested_at       : când a plecat cererea de recenzie
 *                                (NULL = nu a plecat încă)
 *  - status                    : "completed" devine "finished", numele folosit în cod
 *
 * Rulare: node db/migrate-booking-jobs.js
 */

require("dotenv").config({ path: require("path").join(__dirname, "../.env") });
const { pool, testConnection } = require("../config/db");

const migrations = [
  `ALTER TABLE bookings ADD COLUMN IF NOT EXISTS extras_json JSONB`,
  `ALTER TABLE bookings ADD COLUMN IF NOT EXISTS extras_price INTEGER DEFAULT 0`,
  `ALTER TABLE bookings ADD COLUMN IF NOT EXISTS guest_data JSONB`,

  `ALTER TABLE bookings ADD COLUMN IF NOT EXISTS payment_method VARCHAR(20)
   CHECK (payment_method IN ('card', 'bank_transfer', 'reception'))`,

  `ALTER TABLE bookings ADD COLUMN IF NOT EXISTS review_requested_at TIMESTAMPTZ`,

  // Schimbăm întâi regula, apoi datele, apoi punem regula nouă
  `ALTER TABLE bookings DROP CONSTRAINT IF EXISTS bookings_status_check`,
  `UPDATE bookings SET status = 'finished' WHERE status = 'completed'`,
  `ALTER TABLE bookings ADD CONSTRAINT bookings_status_check
   CHECK (status IN ('pending', 'confirmed', 'cancelled', 'finished'))`,
];

async function migrate() {
  console.log("🚀 Rulare migrare booking-jobs...\n");

  const connected = await testConnection();
  if (!connected) {
    console.error("❌ Nu mă pot conecta la DB.");
    process.exit(1);
  }

  const client = await pool.connect();

  try {
    await client.query("BEGIN");

    for (const sql of migrations) {
      await client.query(sql);
      console.log(`  ✓ ${sql.replace(/\s+/g, " ").substring(0, 70)}...`);
    }

    await client.query("COMMIT");
    console.log("\n✅ Migrare booking-jobs finalizată cu succes!");
  } catch (err) {
    await client.query("ROLLBACK");
    console.error("\n❌ Eroare la migrare — ROLLBACK:", err.message);
    process.exitCode = 1;
  } finally {
    client.release();
    await pool.end();
  }
}

migrate();
