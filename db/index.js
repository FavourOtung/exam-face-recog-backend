import sqlite3 from "sqlite3";
import { open } from "sqlite";

export const dbPromise = open({
  filename: "./database.sqlite",
  driver: sqlite3.Database,
});

export async function initDb() {
  const db = await dbPromise;

  // Students
  await db.exec(`
    CREATE TABLE IF NOT EXISTS students (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      firstName TEXT NOT NULL,
      lastName TEXT NOT NULL,
      matric TEXT UNIQUE NOT NULL,
      email TEXT,
      phone TEXT,
      faculty TEXT,
      department TEXT,
      level TEXT,
      courses TEXT,                -- comma separated for now
      passwordHash TEXT NOT NULL,
      faceDescriptor TEXT,         -- JSON stringified float array
      createdAt TEXT DEFAULT CURRENT_TIMESTAMP
    );
  `);

  // Admins
  await db.exec(`
    CREATE TABLE IF NOT EXISTS admins (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      username TEXT UNIQUE NOT NULL,
      passwordHash TEXT NOT NULL,
      createdAt TEXT DEFAULT CURRENT_TIMESTAMP
    );
  `);

  await db.exec(`
  CREATE TABLE IF NOT EXISTS scan_logs (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    match INTEGER NOT NULL,               -- 0/1
    studentId INTEGER,
    name TEXT,
    matric TEXT,
    faculty TEXT,
    department TEXT,
    level TEXT,
    course TEXT,
    distance REAL,
    createdAt TEXT DEFAULT CURRENT_TIMESTAMP
  );
`);


  // Seed one admin if none exists
  const row = await db.get(`SELECT COUNT(*) as count FROM admins`);
  if (row.count === 0) {
    // default admin: admin / admin123  (change after first login!)
    const bcrypt = (await import("bcryptjs")).default;
    const hash = await bcrypt.hash("admin123", 10);
    await db.run(
      `INSERT INTO admins (username, passwordHash) VALUES (?, ?)`,
      ["admin", hash]
    );
    console.log("👤 Seeded default admin: username=admin, password=admin123");
  }

  console.log("✅ SQLite ready");
}
