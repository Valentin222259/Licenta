/**
 * setup.js — creează toate tabelele pe o bază de date goală.
 *
 * Rulează migrările în ordine și se oprește la prima care dă eroare.
 * Nu șterge nimic, deci poate fi rulat de mai multe ori.
 *
 * Rulare: npm run db:setup
 */

const path = require("path");
const { execFileSync } = require("child_process");

const MIGRATIONS = [
  "db/migrate.js",
  "db/migrate-booking-lang.js",
  "db/migrate-payment-split.js",
  "db/migrate-b2b-invoice.js",
  "db/migrate-booking-jobs.js",
  "db/migrate-jacuzzi-bookings.js",
  "db/create-blocked-periods.js",
  "migrate.js",
  "db/migrate-rooms-i18n.js",
  "db/migrate-settings.js",
  "db/migrate-i18n-settings.js",
  "db/seed-general-settings.js",
  "db/seed-facilities-food-events.js",
];

for (const file of MIGRATIONS) {
  try {
    execFileSync(process.execPath, [file], {
      cwd: path.join(__dirname, ".."),
      stdio: "inherit",
    });
  } catch {
    console.error(`\n❌ Oprit la ${file}`);
    process.exit(1);
  }
}

console.log("\n✅ Baza de date e pregătită. Urmează: npm run seed");
