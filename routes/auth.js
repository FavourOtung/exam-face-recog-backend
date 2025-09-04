import express from "express";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import dotenv from "dotenv";
dotenv.config();

const { JWT_SECRET } = process.env;

const router = express.Router();

export default (db) => {
  // Student register
  router.post("/student/register", async (req, res) => {
    try {
      const {
        firstName,
        lastName,
        matric,
        email,
        phone,
        password,
        faculty,
        department,
        level,
        courses,           // array OR comma-separated string from frontend
        faceDescriptor     // array of numbers
      } = req.body;

      if (!firstName || !lastName || !matric || !password || !faceDescriptor) {
        return res.status(400).json({ error: "Missing required fields" });
      }

      const passwordHash = await bcrypt.hash(password, 10);
      const coursesStr = Array.isArray(courses) ? courses.join(",") : (courses || "");
      const descriptorStr = JSON.stringify(faceDescriptor);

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

      return res.json({ message: "Student registered" });
    } catch (e) {
      if (String(e).includes("SQLITE_CONSTRAINT")) {
        return res.status(409).json({ error: "Matric already exists" });
      }
      console.error(e);
      return res.status(500).json({ error: "Server error" });
    }
  });

  // Student login
  router.post("/student/login", async (req, res) => {
    try {
      const { matric, password } = req.body;
      const student = await db.get(`SELECT * FROM students WHERE matric = ?`, [matric]);
      if (!student) return res.status(400).json({ error: "Invalid credentials" });

      const ok = await bcrypt.compare(password, student.passwordHash);
      if (!ok) return res.status(400).json({ error: "Invalid credentials" });

      const token = jwt.sign({ id: student.id, role: "student" }, JWT_SECRET, { expiresIn: "2h" });
      // send minimal profile
      const profile = {
        id: student.id,
        firstName: student.firstName,
        lastName: student.lastName,
        matric: student.matric,
        faculty: student.faculty,
        department: student.department,
        level: student.level,
        courses: (student.courses || "").split(",").filter(Boolean),
      };

      return res.json({ message: "Login successful", token, profile });
    } catch (e) {
      console.error(e);
      return res.status(500).json({ error: "Server error" });
    }
  });

  // Admin login
  router.post("/admin/login", async (req, res) => {
    try {
      const { username, password } = req.body;
      const admin = await db.get(`SELECT * FROM admins WHERE username = ?`, [username]);
      if (!admin) return res.status(400).json({ error: "Invalid credentials" });

      const ok = await (await import("bcryptjs")).default.compare(password, admin.passwordHash);
      if (!ok) return res.status(400).json({ error: "Invalid credentials" });

      const token = jwt.sign({ id: admin.id, role: "admin" }, JWT_SECRET, { expiresIn: "4h" });
      return res.json({ message: "Admin login successful", token });
    } catch (e) {
      console.error(e);
      return res.status(500).json({ error: "Server error" });
    }
  });

  return router;
};
