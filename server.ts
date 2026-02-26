import express from "express";
import { createServer as createViteServer } from "vite";
import Database from "better-sqlite3";
import path from "path";
import { fileURLToPath } from "url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const db = new Database("attendance.db");

// Initialize Database
db.exec(`
  CREATE TABLE IF NOT EXISTS students (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    registerNumber TEXT UNIQUE NOT NULL,
    email TEXT,
    department TEXT,
    year TEXT,
    photo TEXT
  );

  CREATE TABLE IF NOT EXISTS attendance (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    studentId INTEGER NOT NULL,
    date TEXT NOT NULL,
    period INTEGER NOT NULL DEFAULT 1,
    status TEXT CHECK(status IN ('Present', 'Absent', 'Late')) NOT NULL,
    timestamp DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (studentId) REFERENCES students(id)
  );

  CREATE TABLE IF NOT EXISTS users (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    username TEXT UNIQUE NOT NULL,
    password TEXT NOT NULL,
    role TEXT CHECK(role IN ('admin', 'teacher', 'student')) NOT NULL,
    studentId INTEGER,
    FOREIGN KEY (studentId) REFERENCES students(id)
  );
`);

// Seed initial users if they don't exist
const seedUsers = () => {
  const users = [
    { username: 'admin', password: 'password123', role: 'admin' },
    { username: 'teacher', password: 'password123', role: 'teacher' },
    { username: 'student', password: 'password123', role: 'student' }
  ];

  const insert = db.prepare("INSERT OR IGNORE INTO users (username, password, role) VALUES (?, ?, ?)");
  users.forEach(u => insert.run(u.username, u.password, u.role));

  // Seed 55 Cyber Security Students
  const studentCount = db.prepare("SELECT COUNT(*) as count FROM students").get() as any;
  if (studentCount.count === 0) {
    const tamilNames = [
      "Anbarasu", "Aarthi", "Balamurugan", "Banumathi", "Chidambaram", "Chitra", "Dhanush", "Deepa", "Elango", "Ezhil",
      "Ganesan", "Gayathri", "Hariharan", "Hema", "Iniyan", "Indhu", "Jagan", "Janani", "Karthik", "Kavitha",
      "Logesh", "Latha", "Mani", "Meena", "Naveen", "Nandhini", "Prakash", "Priya", "Rajesh", "Ramya",
      "Senthil", "Sangeetha", "Uday", "Uma", "Vignesh", "Vidhya", "Yuvraj", "Yamuna", "Abishek", "Abirami",
      "Bharath", "Bhuvaneswari", "Chellappa", "Devi", "Durai", "Dharani", "Eswaran", "Eswari", "Gokul", "Gomathi",
      "Hemant", "Ishwarya", "Irfan", "Indumathi", "Jeeva"
    ];

    const insertStudent = db.prepare("INSERT INTO students (name, registerNumber, department, year, email) VALUES (?, ?, ?, ?, ?)");
    tamilNames.forEach((name, index) => {
      const regNo = `23CS${(index + 1).toString().padStart(3, '0')}`;
      const email = `${name.toLowerCase()}${index + 1}@example.com`;
      const info = insertStudent.run(name, regNo, "Cyber Security", "II", email);
      
      // Link the first student to the 'student' user for demo purposes
      if (index === 0) {
        db.prepare("UPDATE users SET studentId = ? WHERE username = 'student'").run(info.lastInsertRowid);
      }
    });

    // Seed some attendance data for the last 7 days
    const students = db.prepare("SELECT id FROM students").all() as any[];
    const insertAttendance = db.prepare("INSERT INTO attendance (studentId, date, status, period) VALUES (?, ?, ?, ?)");
    
    for (let i = 0; i < 7; i++) {
      const date = new Date();
      date.setDate(date.getDate() - i);
      const dateStr = date.toISOString().split('T')[0];
      
      students.forEach(s => {
        // Randomly assign status
        const rand = Math.random();
        let status = 'Present';
        if (rand < 0.1) status = 'Absent';
        else if (rand < 0.2) status = 'Late';
        
        try {
          insertAttendance.run(s.id, dateStr, status, 1);
        } catch (e) {
          // Ignore unique constraint errors
        }
      });
    }
  }
};
seedUsers();

async function startServer() {
  const app = express();
  const PORT = 3000;

  app.use(express.json({ limit: '10mb' }));

  // Auth API
  app.post("/api/login", (req, res) => {
    const { username, password } = req.body;
    const user = db.prepare("SELECT * FROM users WHERE username = ? AND password = ?").get(username, password) as any;
    
    if (user) {
      const { password, ...userWithoutPassword } = user;
      res.json(userWithoutPassword);
    } else {
      res.status(401).json({ error: "Invalid credentials" });
    }
  });

  // API Routes
  app.get("/api/students", (req, res) => {
    const students = db.prepare("SELECT * FROM students").all();
    res.json(students);
  });

  app.post("/api/students", (req, res) => {
    const { name, registerNumber, email, department, year, photo } = req.body;
    try {
      const info = db.prepare("INSERT INTO students (name, registerNumber, email, department, year, photo) VALUES (?, ?, ?, ?, ?, ?)")
        .run(name, registerNumber, email, department, year, photo);
      res.json({ id: info.lastInsertRowid });
    } catch (error: any) {
      res.status(400).json({ error: error.message });
    }
  });

  app.put("/api/students/:id", (req, res) => {
    const { id } = req.params;
    const { name, registerNumber, email, department, year, photo } = req.body;
    try {
      db.prepare("UPDATE students SET name = ?, registerNumber = ?, email = ?, department = ?, year = ?, photo = ? WHERE id = ?")
        .run(name, registerNumber, email, department, year, photo, id);
      res.json({ success: true });
    } catch (error: any) {
      res.status(400).json({ error: error.message });
    }
  });

  app.delete("/api/students/:id", (req, res) => {
    const { id } = req.params;
    try {
      db.prepare("DELETE FROM attendance WHERE studentId = ?").run(id);
      db.prepare("DELETE FROM students WHERE id = ?").run(id);
      res.json({ success: true });
    } catch (error: any) {
      res.status(400).json({ error: error.message });
    }
  });

  app.get("/api/attendance", (req, res) => {
    const { date, period } = req.query;
    try {
      // Get the LATEST status for each student for the given date and period
      let query = `
        SELECT a.*, s.name, s.registerNumber 
        FROM attendance a 
        JOIN students s ON a.studentId = s.id 
        WHERE a.id IN (
          SELECT MAX(id) 
          FROM attendance 
          WHERE 1=1
      `;
      const params: any[] = [];
      
      if (date) {
        query += " AND date(date) = date(?)";
        params.push(date);
      }
      
      if (period) {
        query += " AND period = ?";
        params.push(period);
      }
      
      query += " GROUP BY studentId)";
      
      const records = db.prepare(query).all(params);
      res.json(records);
    } catch (error: any) {
      res.status(400).json({ error: error.message });
    }
  });

  app.post("/api/attendance", (req, res) => {
    const { studentId, date, status, period } = req.body;
    try {
      const p = period || 1;
      // Always insert a new record as requested by user
      db.prepare("INSERT INTO attendance (studentId, date, status, period) VALUES (?, ?, ?, ?)")
        .run(studentId, date, status, p);
      res.json({ success: true, message: "Attendance saved successfully" });
    } catch (error: any) {
      res.status(400).json({ error: error.message });
    }
  });

  app.post("/api/attendance/bulk", (req, res) => {
    const { records, date, period } = req.body;
    try {
      const insert = db.prepare("INSERT INTO attendance (studentId, date, status, period) VALUES (?, ?, ?, ?)");
      const transaction = db.transaction((data) => {
        for (const record of data) {
          insert.run(record.studentId, date, record.status, period);
        }
      });
      transaction(records);
      res.json({ success: true, message: "Attendance saved successfully" });
    } catch (error: any) {
      res.status(400).json({ error: error.message });
    }
  });

  app.get("/api/reports", (req, res) => {
    const { date, registerNumber } = req.query;
    try {
      // Use local date if not provided
      const targetDate = date || new Date().toLocaleDateString('en-CA');
      
      let query = `
        SELECT 
          s.id as studentId,
          s.name,
          s.registerNumber,
          COALESCE(a.status, 'Not Marked') as status,
          COALESCE(a.date, ?) as date,
          a.timestamp,
          (SELECT COUNT(*) FROM attendance WHERE studentId = s.id AND status = 'Present') * 100.0 / 
          NULLIF((SELECT COUNT(*) FROM attendance WHERE studentId = s.id), 0) as percentage
        FROM students s
        LEFT JOIN (
          SELECT * FROM attendance 
          WHERE date(date) = date(?)
          AND id IN (SELECT MAX(id) FROM attendance WHERE date(date) = date(?) GROUP BY studentId)
        ) a ON s.id = a.studentId
        WHERE 1=1
      `;
      
      const params: any[] = [targetDate, targetDate, targetDate];
      
      if (registerNumber) {
        query += " AND s.registerNumber LIKE ?";
        params.push(`%${registerNumber}%`);
      }
      
      query += " ORDER BY s.name ASC";
      
      const records = db.prepare(query).all(params);
      res.json(records);
    } catch (error: any) {
      res.status(400).json({ error: error.message });
    }
  });

  app.get("/api/stats", (req, res) => {
    const totalStudents = db.prepare("SELECT COUNT(*) as count FROM students").get() as any;
    const today = new Date().toLocaleDateString('en-CA');
    const presentToday = db.prepare("SELECT COUNT(*) as count FROM attendance WHERE date(date) = date(?) AND status = 'Present'").get(today) as any;
    const absentToday = db.prepare("SELECT COUNT(*) as count FROM attendance WHERE date(date) = date(?) AND status = 'Absent'").get(today) as any;
    
    const attendancePercentage = totalStudents.count > 0 
      ? Math.round((presentToday.count / totalStudents.count) * 100) 
      : 0;

    res.json({
      totalStudents: totalStudents.count,
      presentToday: presentToday.count,
      absentToday: absentToday.count,
      attendancePercentage
    });
  });

  app.get("/api/analytics", (req, res) => {
    try {
      // 1. Attendance Trends (Last 7 days)
      const trends = db.prepare(`
        SELECT date, 
               COUNT(CASE WHEN status = 'Present' THEN 1 END) as present,
               COUNT(CASE WHEN status = 'Absent' THEN 1 END) as absent,
               COUNT(CASE WHEN status = 'Late' THEN 1 END) as late
        FROM attendance 
        GROUP BY date 
        ORDER BY date DESC 
        LIMIT 7
      `).all().reverse();

      // 2. Department-wise Attendance (Today)
      const today = new Date().toLocaleDateString('en-CA');
      const deptStats = db.prepare(`
        SELECT s.department, 
               COUNT(CASE WHEN a.status = 'Present' THEN 1 END) as present,
               COUNT(CASE WHEN a.status = 'Absent' THEN 1 END) as absent
        FROM students s
        LEFT JOIN attendance a ON s.id = a.studentId AND date(a.date) = date(?)
        GROUP BY s.department
      `).all(today);

      // 3. Status Distribution (Overall)
      const statusDist = db.prepare(`
        SELECT status as name, COUNT(*) as value
        FROM attendance
        GROUP BY status
      `).all();

      res.json({ trends, deptStats, statusDist });
    } catch (error: any) {
      res.status(400).json({ error: error.message });
    }
  });

  app.get("/api/recent-activity", (req, res) => {
    try {
      const records = db.prepare(`
        SELECT a.*, s.name, s.registerNumber, s.photo 
        FROM attendance a 
        JOIN students s ON a.studentId = s.id 
        ORDER BY a.id DESC 
        LIMIT 5
      `).all();
      res.json(records);
    } catch (error: any) {
      res.status(400).json({ error: error.message });
    }
  });

  app.post("/api/reset-password/verify", (req, res) => {
    const { username, registerNumber } = req.body;
    try {
      const user = db.prepare(`
        SELECT u.id, u.role, s.registerNumber 
        FROM users u 
        LEFT JOIN students s ON u.studentId = s.id 
        WHERE u.username = ?
      `).get(username) as any;

      if (!user) {
        return res.status(404).json({ error: "User not found" });
      }

      if (user.role === 'student') {
        if (user.registerNumber !== registerNumber) {
          return res.status(400).json({ error: "Register number does not match" });
        }
      }

      res.json({ success: true, userId: user.id });
    } catch (error: any) {
      res.status(400).json({ error: error.message });
    }
  });

  app.post("/api/reset-password/confirm", (req, res) => {
    const { userId, newPassword } = req.body;
    try {
      db.prepare("UPDATE users SET password = ? WHERE id = ?").run(newPassword, userId);
      res.json({ success: true });
    } catch (error: any) {
      res.status(400).json({ error: error.message });
    }
  });

  // Vite middleware for development
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    app.use(express.static(path.join(__dirname, "dist")));
    app.get("*", (req, res) => {
      res.sendFile(path.join(__dirname, "dist", "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });
}

startServer();
