import express from "express";
import { requireAuth, requireAdmin } from "../middleware/auth.js";
import { findBestMatch } from "../utils/face.js";

const router = express.Router();

export default (db) => {
  // POST /api/scan/verify
  // body: { descriptor: number[], faculty?, department?, level?, course? }
  router.post("/verify", requireAuth, requireAdmin, async (req, res) => {
    try {
      const { descriptor, faculty, department, level, course, threshold } = req.body;
      if (!descriptor || !Array.isArray(descriptor)) {
        return res.status(400).json({ error: "Missing or invalid descriptor" });
      }

      const clauses = [];
      const params = [];
      if (faculty) { clauses.push("faculty = ?"); params.push(faculty); }
      if (department) { clauses.push("department = ?"); params.push(department); }
      if (level) { clauses.push("level = ?"); params.push(level); }
      if (course) { clauses.push("(',' || courses || ',') LIKE ?"); params.push(`%,${course},%`); }

      const where = clauses.length ? `WHERE ${clauses.join(" AND ")}` : "";
      // pull only columns needed + descriptor
      const candidates = await db.all(
        `SELECT id, firstName, lastName, matric, faculty, department, level, courses, faceDescriptor 
         FROM students ${where}`,
        params
      );

      const { match, distance } = findBestMatch(descriptor, candidates, threshold ?? 0.6);

      // after const { match, distance } = findBestMatch(...)

let log = {
  match: match ? 1 : 0,
  studentId: match ? match.id : null,
  name: match ? `${match.firstName} ${match.lastName}` : null,
  matric: match ? match.matric : null,
  faculty: match ? match.faculty : null,
  department: match ? match.department : null,
  level: match ? match.level : null,
  course: course || null,
  distance: distance ?? null,
};

await db.run(
  `INSERT INTO scan_logs (match, studentId, name, matric, faculty, department, level, course, distance)
   VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
  [log.match, log.studentId, log.name, log.matric, log.faculty, log.department, log.level, log.course, log.distance]
);


      if (!match) {
        return res.json({ match: false, distance });
      }

      const payload = {
        id: match.id,
        name: `${match.firstName} ${match.lastName}`,
        matric: match.matric,
        faculty: match.faculty,
        department: match.department,
        level: match.level,
        courses: (match.courses || "").split(",").filter(Boolean),
        distance
      };

      return res.json({ match: true, student: payload });
    } catch (e) {
      console.error(e);
      return res.status(500).json({ error: "Server error" });
    }
  });

  return router;
};
