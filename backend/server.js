import express from "express";
import cors from "cors";
import "dotenv/config";
import { pool } from "./db/pool.js";
import tripsRouter from "./routes/tripsRoutes.js";

const app = express();
app.use(cors());
app.use(express.json());

app.get("/api/health", async (_req, res) => {
    try {
        await pool.query("SELECT 1");
        res.json({ ok: true, db: "connected" });
    } catch (err) {
        console.error("DB health check failed:", err);
        res.status(500).json({ ok: false, db: "error" });
    }
});

app.use("/api/trips", tripsRouter);

const port = Number(process.env.PORT) || 4000;
app.listen(port, () => {
    console.log(`Server in ascolto su http://localhost:${port}`);
});