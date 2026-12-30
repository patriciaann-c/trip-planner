import { Router } from "express";
import { pool } from "../db/pool.js";
import { generateTripWithAI } from "../services/aiPlanner.js";

const router = Router();
const ALLOWED_PACE = new Set(["rilassato", "bilanciato", "intenso"]);

router.get("/", async (_req, res) => {
    try {
        const [rows] = await pool.query(
            "SELECT * FROM v_trips_summary ORDER BY created_at DESC"
        );
        res.json(rows);
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: "Errore nel recupero dei viaggi" });
    }
});

router.get("/:id", async (req, res) => {
    const tripId = Number(req.params.id);
    if (!Number.isInteger(tripId) || tripId <= 0) {
        return res.status(400).json({ error: "ID viaggio non valido" });
    }

    try {
        const [[trip]] = await pool.query("SELECT * FROM trips WHERE id = ?", [tripId]);
        if (!trip) {
            return res.status(404).json({ error: "Viaggio non trovato" });
        }

        const [items] = await pool.query(
            `SELECT id, day_number, time_slot, title, description, category, rain_alternative, sort_order
       FROM itinerary_items
       WHERE trip_id = ?
       ORDER BY day_number ASC, sort_order ASC, id ASC`,
            [tripId]
        );

        res.json({ ...trip, items });
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: "Errore nel recupero del dettaglio viaggio" });
    }
});

router.delete("/:id", async (req, res) => {
    const tripId = Number(req.params.id);
    if (!Number.isInteger(tripId) || tripId <= 0) {
        return res.status(400).json({ error: "ID viaggio non valido" });
    }

    try {
        const [result] = await pool.query("DELETE FROM trips WHERE id = ?", [tripId]);
        if (result.affectedRows === 0) {
            return res.status(404).json({ error: "Viaggio non trovato" });
        }
        res.json({ ok: true, id: tripId });
    } catch (err) {
        console.error("Errore DELETE /api/trips/:id:", err);
        res.status(500).json({ error: "Errore nell'eliminazione del viaggio" });
    }
});

router.post("/generate", async (req, res) => {
    const destination = String(req.body?.destination || "").trim();
    const daysCount = Number(req.body?.days_count);
    const pace = ALLOWED_PACE.has(req.body?.pace) ? req.body.pace : "bilanciato";
    const interests = Array.isArray(req.body?.interests)
        ? req.body.interests.map((x) => String(x).trim()).filter(Boolean)
        : [];

    if (!destination || !Number.isInteger(daysCount) || daysCount < 1 || daysCount > 14) {
        return res.status(400).json({
            error: "Inserisci una destinazione e un numero di giorni tra 1 e 14.",
        });
    }

    const connection = await pool.getConnection();

    try {
        const aiResult = await generateTripWithAI({
            destination,
            daysCount,
            pace,
            interests,
        });

        await connection.beginTransaction();

        const [tripResult] = await connection.query(
            `INSERT INTO trips (title, destination, days_count, pace, interests)
       VALUES (?, ?, ?, ?, ?)`,
            [
                aiResult.plan.title,
                destination,
                daysCount,
                pace,
                JSON.stringify(interests),
            ]
        );

        const tripId = tripResult.insertId;

        for (const day of aiResult.plan.days) {
            for (const item of day.items) {
                await connection.query(
                    `INSERT INTO itinerary_items
            (trip_id, day_number, time_slot, title, description, category, rain_alternative, sort_order)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
                    [
                        tripId,
                        item.day_number,
                        item.time_slot,
                        item.title,
                        item.description,
                        item.category,
                        item.rain_alternative,
                        item.sort_order,
                    ]
                );
            }
        }

        await connection.query(
            `INSERT INTO ai_logs (trip_id, model, latency_ms, tokens_used, status)
       VALUES (?, ?, ?, ?, 'ok')`,
            [tripId, aiResult.model, aiResult.latencyMs, aiResult.tokensUsed]
        );

        await connection.commit();

        res.status(201).json({
            id: tripId,
            title: aiResult.plan.title,
            destination,
            days_count: daysCount,
            pace,
            interests,
            ai_meta: {
                model: aiResult.model,
                latency_ms: aiResult.latencyMs,
                tokens_used: aiResult.tokensUsed,
            },
            days: aiResult.plan.days,
        });
    } catch (err) {
        try {
            await connection.rollback();
        } catch { }

        try {
            await pool.query(
                `INSERT INTO ai_logs (trip_id, model, latency_ms, tokens_used, status, error_message)
         VALUES (NULL, ?, 0, NULL, 'error', ?)`,
                [
                    process.env.OPENROUTER_MODEL || "openrouter/free",
                    String(err.message || "Errore sconosciuto").slice(0, 255),
                ]
            );
        } catch { }

        console.error("Errore /api/trips/generate:", err);
        res.status(500).json({
            error: "Impossibile generare l'itinerario al momento.",
            detail: process.env.NODE_ENV === "production" ? undefined : err.message,
        });
    } finally {
        connection.release();
    }
});

export default router;