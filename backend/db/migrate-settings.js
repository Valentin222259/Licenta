/**
 * migrate-settings.js
 *
 * Creează tabela site_settings (prețurile extra-opțiunilor și textele de pe site)
 * și pune valorile inițiale. Dacă tabela are deja date, nu schimbă nimic.
 *
 * Rulare: npm run migrate:settings
 */

require("dotenv").config({ path: require("path").join(__dirname, "../.env") });
const { pool, testConnection } = require("../config/db");

async function migrate() {
  console.log("🚀 Creare tabel site_settings...\n");

  const connected = await testConnection();
  if (!connected) {
    console.error("❌ Nu mă pot conecta la DB.");
    process.exit(1);
  }

  const client = await pool.connect();
  try {
    await client.query("BEGIN");

    await client.query(`
      CREATE TABLE IF NOT EXISTS site_settings (
        key         VARCHAR(100) PRIMARY KEY,
        value       TEXT         NOT NULL DEFAULT '',
        type        VARCHAR(20)  NOT NULL DEFAULT 'text'
                    CHECK (type IN ('text', 'number', 'textarea', 'boolean')),
        label       VARCHAR(200) NOT NULL DEFAULT '',
        group_name  VARCHAR(100) NOT NULL DEFAULT 'general',
        sort_order  INTEGER      NOT NULL DEFAULT 0,
        updated_at  TIMESTAMPTZ  NOT NULL DEFAULT NOW()
      )
    `);

    const { rows } = await client.query(
      "SELECT COUNT(*)::int AS total FROM site_settings",
    );
    if (rows[0].total > 0) {
      await client.query("COMMIT");
      console.log("ℹ️  Tabela are deja date. Nimic de făcut.");
      return;
    }

    await client.query(`
      INSERT INTO site_settings (key, value, type, label, group_name, sort_order) VALUES
        ('price_breakfast', '50', 'number', 'Preț Mic Dejun (RON/persoană/noapte)', 'prices', 1),
        ('price_dinner', '80', 'number', 'Preț Cină (RON/persoană/noapte)', 'prices', 2),
        ('price_extra_bed', '50', 'number', 'Preț Pat Suplimentar (RON/noapte/loc)', 'prices', 3),
        ('price_jacuzzi', '100', 'number', 'Preț Ciubăr/Jacuzzi (RON/sesiune)', 'prices', 4),
        ('home_story_title', 'Povestea Noastră', 'text', 'Titlu secțiune Povestea Noastră (home)', 'content_home', 1),
        ('home_story_p1', 'Situată pe dealurile Maramureșului — una dintre ultimele regiuni cu adevărat nespoilate din Europa — Belvedere s-a născut din dragostea pentru acest pământ și tradițiile sale eterne.', 'textarea', 'Paragraf 1 Povestea Noastră (home)', 'content_home', 2),
        ('home_story_p2', 'Fiecare detaliu, de la balcoanele sculptate manual la micul dejun cu produse locale, reflectă sufletul Maramureșului.', 'textarea', 'Paragraf 2 Povestea Noastră (home)', 'content_home', 3),
        ('about_story_title', 'Povestea Pensiunii', 'text', 'Titlu secțiune Povestea Pensiunii (about)', 'content_about', 1),
        ('about_story_p1', 'Pensiunea Maramureș Belvedere este situată pe un vârf de deal, la intrarea în Petrova dinspre Sighetu Marmației, lângă pădurea de pe Dealul Hera.', 'textarea', 'Paragraf 1 Povestea Pensiunii (about)', 'content_about', 2),
        ('about_story_p2', 'Accesul este facil — la doar 100 m de pe DN 18, drumul care leagă Sighetu Marmației de Vișeu, pensiunea aflându-se aproximativ la jumătatea distanței dintre cele două orașe.', 'textarea', 'Paragraf 2 Povestea Pensiunii (about)', 'content_about', 3),
        ('about_story_p3', 'Primii vecini se află la 500–700 m distanță, ceea ce face din pensiune un refugiu perfect pentru relaxare, departe de agitația orașului, într-un cadru natural de excepție.', 'textarea', 'Paragraf 3 Povestea Pensiunii (about)', 'content_about', 4),
        ('facility_jacuzzi_title', 'Jacuzzi / Ciubăr', 'text', 'Facilitate: Titlu Jacuzzi', 'facilities', 1),
        ('facility_jacuzzi_desc', 'Ciubăr cu sistem de jacuzzi și iluminat ambiental. Poate fi rezervat contra cost pentru o experiență relaxantă sub cerul liber.', 'textarea', 'Facilitate: Descriere Jacuzzi', 'facilities', 2),
        ('facility_bikes_title', 'Biciclete Gratuite', 'text', 'Facilitate: Titlu Biciclete', 'facilities', 3),
        ('facility_bikes_desc', '8 biciclete disponibile gratuit pentru oaspeți. Explorați traseele din împrejurimi în propriul ritm.', 'textarea', 'Facilitate: Descriere Biciclete', 'facilities', 4),
        ('facility_pingpong_title', 'Masă de Ping Pong', 'text', 'Facilitate: Titlu Ping Pong', 'facilities', 5),
        ('facility_pingpong_desc', 'Masă de ping pong disponibilă gratuit pentru distracție și relaxare în aer liber.', 'textarea', 'Facilitate: Descriere Ping Pong', 'facilities', 6),
        ('facility_sleds_title', 'Săniuțe (Iarnă)', 'text', 'Facilitate: Titlu Săniuțe', 'facilities', 7),
        ('facility_sleds_desc', 'Săniuțe gratuite pentru oaspeți și un derdeluș amenajat chiar în curtea pensiunii.', 'textarea', 'Facilitate: Descriere Săniuțe', 'facilities', 8),
        ('facility_grill_title', 'Grătar & Ceaun', 'text', 'Facilitate: Titlu Grătar', 'facilities', 9),
        ('facility_grill_desc', 'Zonă amenajată pentru grătar și gătit la ceaun în aer liber. Savurați o masă tradițională în natură.', 'textarea', 'Facilitate: Descriere Grătar', 'facilities', 10),
        ('facility_parking_title', 'Parcare Gratuită', 'text', 'Facilitate: Titlu Parcare', 'facilities', 11),
        ('facility_parking_desc', 'Parcare privată gratuită disponibilă pentru toți oaspeții pensiunii.', 'textarea', 'Facilitate: Descriere Parcare', 'facilities', 12),
        ('facility_playground_title', 'Loc de Joacă Copii', 'text', 'Facilitate: Titlu Loc de Joacă', 'facilities', 13),
        ('facility_playground_desc', 'Loc de joacă amenajat cu trambulină, leagăn și tobogan. Copiii se vor simți minunat!', 'textarea', 'Facilitate: Descriere Loc de Joacă', 'facilities', 14),
        ('facility_traditional_title', 'Port Tradițional', 'text', 'Facilitate: Titlu Port Tradițional', 'facilities', 15),
        ('facility_traditional_desc', 'Posibilitate de a îmbrăca portul tradițional specific zonei Maramureșului Istoric.', 'textarea', 'Facilitate: Descriere Port Tradițional', 'facilities', 16)
      ON CONFLICT (key) DO NOTHING
    `);

    await client.query("COMMIT");
    console.log("✅ Tabela site_settings e gata.");
  } catch (err) {
    await client.query("ROLLBACK");
    console.error("❌ Eroare:", err.message);
    process.exitCode = 1;
  } finally {
    client.release();
    await pool.end();
  }
}

migrate();
