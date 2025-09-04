import express from "express";
import bcrypt from "bcryptjs";
import { requireAuth, requireAdmin } from "../middleware/auth.js";

const router = express.Router();

export default (db) => {
  // Admin registers a student (can also attach descriptor if captured by admin)
  router.post("/students", requireAuth, requireAdmin, async (req, res) => {
    try {
      const {
        firstName, lastName, matric, email, phone,
        faculty, department, level, courses, password, faceDescriptor
      } = req.body;

      if (!firstName || !lastName || !matric || !password) {
        return res.status(400).json({ error: "Missing required fields" });
      }

      const passwordHash = await bcrypt.hash(password, 10);
      const coursesStr = Array.isArray(courses) ? courses.join(",") : (courses || "");
      const descriptorStr = faceDescriptor ? JSON.stringify(faceDescriptor) : null;

      await db.run(
        `INSERT INTO students
         (firstName, lastName, matric, email, phone, faculty, department, level, courses, passwordHash, faceDescriptor)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          firstName, lastName, matric, email ?? "", phone ?? "",
          faculty ?? "", department ?? "", level ?? "", coursesStr,
          passwordHash, descriptorStr
        ]
      );

      return res.json({ message: "Student created" });
    } catch (e) {
      if (String(e).includes("SQLITE_CONSTRAINT")) {
        return res.status(409).json({ error: "Matric already exists" });
      }
      console.error(e);
      return res.status(500).json({ error: "Server error" });
    }
  });

  // Admin list/search students (filters optional)
  router.get("/students", requireAuth, requireAdmin, async (req, res) => {
    try {
      const { faculty, department, level, course, q } = req.query;
      const clauses = [];
      const params = [];

      if (faculty) { clauses.push("faculty = ?"); params.push(faculty); }
      if (department) { clauses.push("department = ?"); params.push(department); }
      if (level) { clauses.push("level = ?"); params.push(level); }
      if (course) { clauses.push("(',' || courses || ',') LIKE ?"); params.push(`%,${course},%`); }
      if (q) { clauses.push("(matric LIKE ? OR firstName LIKE ? OR lastName LIKE ?)"); params.push(`%${q}%`, `%${q}%`, `%${q}%`); }

      const where = clauses.length ? `WHERE ${clauses.join(" AND ")}` : "";
      const rows = await db.all(`SELECT id, firstName, lastName, matric, faculty, department, level, courses FROM students ${where} ORDER BY id DESC`, params);

      const cleaned = rows.map(r => ({ ...r, courses: (r.courses || "").split(",").filter(Boolean) }));
      return res.json({ students: cleaned });
    } catch (e) {
      console.error(e);
      return res.status(500).json({ error: "Server error" });
    }
  });

  // below other routes
  router.get("/scan-history", requireAuth, requireAdmin, async (_req, res) => {
    const rows = await db.all(`SELECT * FROM scan_logs ORDER BY id DESC LIMIT 200`);
    res.json({ logs: rows });
  });


  return router;
};
