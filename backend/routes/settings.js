"use strict";

/**
 * routes/settings.js — Configurări generale ale pensiunii
 *
 * GET  /api/settings              — toate setările (public, pentru frontend)
 * GET  /api/settings/:group       — setările unui grup (prices, content_home, etc.)
 * PATCH /api/settings/:key        — actualizează o setare (admin only)
 * PATCH /api/settings             — actualizează mai multe setări deodată (admin only)
 */

const express = require("express");
const router = express.Router();
const { query } = require("../config/db");
const { requireAdmin } = require("../middleware/auth");

// GET /api/settings
// Returnează toate setările ca obiect { key: value }
// Folosit de frontend pentru a afișa conținut dinamic
router.get("/", async (req, res) => {
  try {
    const { rows } = await query(
      `SELECT key, value, type, label, group_name, sort_order
       FROM site_settings
       ORDER BY group_name, sort_order`,
    );

    // Transformăm în { key: value } pentru consum ușor în React
    const settings = {};
    rows.forEach((r) => {
      settings[r.key] =
        r.type === "number" ? Number.parseFloat(r.value) : r.value;
    });

    res.json({ success: true, data: settings, rows });
  } catch (err) {
    console.error("❌ GET /api/settings:", err.message);
    res.status(500).json({ success: false, error: "Eroare server" });
  }
});

// GET /api/settings/group/:group
// Returnează setările unui grup specific
router.get("/group/:group", async (req, res) => {
  try {
    const { group } = req.params;
    const { rows } = await query(
      `SELECT key, value, type, label, sort_order
       FROM site_settings
       WHERE group_name = $1
       ORDER BY sort_order`,
      [group],
    );

    const settings = {};
    rows.forEach((r) => {
      settings[r.key] =
        r.type === "number" ? Number.parseFloat(r.value) : r.value;
    });

    res.json({ success: true, data: settings, rows });
  } catch (err) {
    console.error("❌ GET /api/settings/group/:group:", err.message);
    res.status(500).json({ success: false, error: "Eroare server" });
  }
});

router.get("/seed-general", requireAdmin, async (req, res) => {
  try {
    await query(`
      INSERT INTO site_settings (key, value, type, label, group_name, sort_order) VALUES
        ('guesthouse_name', 'Maramureș Belvedere', 'text', 'Nume Pensiune', 'general', 1),
        ('guesthouse_address', 'Str. Hera, Nr. 2, Petrova, Maramureș, România', 'text', 'Adresă', 'general', 2),
        ('guesthouse_phone', '+40 262 330 123', 'text', 'Telefon', 'general', 3),
        ('guesthouse_email', 'contact@maramures-belvedere.ro', 'text', 'Email', 'general', 4)
      ON CONFLICT (key) DO NOTHING
    `);
    res.json({ success: true, message: "Date generale inserate!" });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// PATCH /api/settings/:key
// Actualizează o singură setare — admin only
router.patch("/:key", requireAdmin, async (req, res) => {
  try {
    const { key } = req.params;
    const { value } = req.body;

    if (value === undefined || value === null) {
      return res
        .status(400)
        .json({ success: false, error: "Câmpul 'value' este obligatoriu" });
    }

    const { rows } = await query(
      `UPDATE site_settings
       SET value = $1, updated_at = NOW()
       WHERE key = $2
       RETURNING key, value, type, label`,
      [String(value), key],
    );

    if (rows.length === 0) {
      return res
        .status(404)
        .json({ success: false, error: `Setarea '${key}' nu există` });
    }

    console.log(`⚙️  Setare actualizată: ${key} = ${value}`);
    res.json({ success: true, data: rows[0] });
  } catch (err) {
    console.error("❌ PATCH /api/settings/:key:", err.message);
    res.status(500).json({ success: false, error: "Eroare server" });
  }
});

// PATCH /api/settings
// Actualizează mai multe setări simultan — admin only
// Body: { key1: value1, key2: value2, ... }
router.patch("/", requireAdmin, async (req, res) => {
  try {
    const updates = req.body;
    if (!updates || typeof updates !== "object" || Array.isArray(updates)) {
      return res
        .status(400)
        .json({ success: false, error: "Body trebuie să fie un obiect" });
    }

    const entries = Object.entries(updates);
    if (entries.length === 0) {
      return res
        .status(400)
        .json({ success: false, error: "Nicio setare de actualizat" });
    }

    const client = await require("../config/db").pool.connect();
    try {
      await client.query("BEGIN");

      const results = [];
      for (const [key, value] of entries) {
        const { rows } = await client.query(
          `UPDATE site_settings
           SET value = $1, updated_at = NOW()
           WHERE key = $2
           RETURNING key, value`,
          [String(value), key],
        );
        if (rows.length > 0) results.push(rows[0]);
      }

      await client.query("COMMIT");
      console.log(
        `⚙️  Setări actualizate în batch: ${entries.map(([k]) => k).join(", ")}`,
      );
      res.json({ success: true, data: results, updated: results.length });
    } catch (err) {
      await client.query("ROLLBACK");
      throw err;
    } finally {
      client.release();
    }
  } catch (err) {
    console.error("❌ PATCH /api/settings:", err.message);
    res.status(500).json({ success: false, error: "Eroare server" });
  }
});

router.get("/run-migration", requireAdmin, async (req, res) => {
  try {
    await query(
      `ALTER TABLE bookings ADD COLUMN IF NOT EXISTS guest_data JSONB DEFAULT NULL`,
    );
    await query(`DROP TABLE IF EXISTS guest_ids`);
    res.json({ success: true, message: "Migrare completă!" });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

module.exports = router;
