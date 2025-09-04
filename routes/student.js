import express from "express";
import { requireAuth } from "../middleware/auth.js";

const router = express.Router();

export default (db) => {
  // Get my profile
  router.get("/me", requireAuth, async (req, res) => {
    try {
      if (req.user.role !== "student") return res.status(403).json({ error: "Student only" });
      const me = await db.get(`SELECT * FROM students WHERE id = ?`, [req.user.id]);
      if (!me) return res.status(404).json({ error: "Not found" });

      const profile = {
        id: me.id,
        firstName: me.firstName,
        lastName: me.lastName,
        matric: me.matric,
        email: me.email,
        phone: me.phone,
        faculty: me.faculty,
        department: me.department,
        level: me.level,
        courses: (me.courses || "").split(",").filter(Boolean),
      };
      return res.json({ profile });
    } catch (e) {
      console.error(e);
      return res.status(500).json({ error: "Server error" });
    }
  });

  // Update academic info (faculty/department/level/courses)
  router.put("/me/academics", requireAuth, async (req, res) => {
    try {
      if (req.user.role !== "student") return res.status(403).json({ error: "Student only" });
      const { faculty, department, level, courses } = req.body;
      const coursesStr = Array.isArray(courses) ? courses.join(",") : (courses || "");

      await db.run(
        `UPDATE students SET faculty=?, department=?, level=?, courses=? WHERE id=?`,
        [faculty ?? "", department ?? "", level ?? "", coursesStr, req.user.id]
      );

      return res.json({ message: "Updated" });
    } catch (e) {
      console.error(e);
      return res.status(500).json({ error: "Server error" });
    }
  });

  return router;
};
