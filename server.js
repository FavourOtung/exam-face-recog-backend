import express from "express";
import cors from "cors";
import dotenv from "dotenv";
import { dbPromise, initDb } from "./db/index.js";
import authFactory from "./routes/auth.js";
import studentFactory from "./routes/student.js";
import adminFactory from "./routes/admin.js";
import scanFactory from "./routes/scan.js";

dotenv.config();
const app = express();
const PORT = process.env.PORT || 5000;

app.use(cors());
app.use(express.json({ limit: "10mb" }));

app.get("/health", (req, res) => {
  res.json({status: "ok"});
})

// Ensure DB ready
await initDb();
const db = await dbPromise;

// Routes
app.use("/api/auth", authFactory(db));
app.use("/api/student", studentFactory(db));
app.use("/api/admin", adminFactory(db));
app.use("/api/scan", scanFactory(db));

app.get("/", (_req, res) => res.send("Exam Face Backend is running"));

app.listen(PORT, () => {
  console.log(`🚀 Server running at http://localhost:${PORT}`);
});

