const express = require("express");
const mysql = require("mysql2/promise");
const dotenv = require("dotenv");

dotenv.config();

const app = express();
const PORT = process.env.PORT || 3000;

app.use(express.urlencoded({ extended: true }));
app.use(express.json());

const pool = mysql.createPool({
  host: process.env.MYSQL_HOST,
  user: process.env.MYSQL_USER,
  password: process.env.MYSQL_PASSWORD,
  database: process.env.MYSQL_DATABASE,
  port: Number(process.env.MYSQL_PORT),
  waitForConnections: true,
  connectionLimit: 10,
  ssl: { rejectUnauthorized: false },
});

async function initializeDatabase() {
  const sql = `
    CREATE TABLE IF NOT EXISTS students (
      id INT AUTO_INCREMENT PRIMARY KEY,
      student_id VARCHAR(50) NOT NULL UNIQUE,
      full_name VARCHAR(100) NOT NULL,
      course VARCHAR(100) NOT NULL,
      year_level VARCHAR(50) NOT NULL,
      email VARCHAR(100) NOT NULL
    )
  `;
  await pool.query(sql);
}

// ----------------- ROUTES -----------------

app.get("/", async (req, res) => {
  try {
    const [students] = await pool.query("SELECT * FROM students ORDER BY id DESC");

    let rows = students.map(
      (student) => `
      <tr>
        <td>${student.student_id}</td>
        <td>${student.full_name}</td>
        <td>${student.course}</td>
        <td>${student.year_level}</td>
        <td>${student.email}</td>
        <td>
          <a href="/edit/${student.id}" class="edit">Edit</a>
          <form action="/delete/${student.id}" method="POST" style="display:inline;">
            <button type="submit">Delete</button>
          </form>
        </td>
      </tr>
    `
    ).join("");

    res.send(`
      <!DOCTYPE html>
      <html>
      <head>
        <title>Student Information Management System</title>
        <link href="https://fonts.googleapis.com/css2?family=Roboto:wght@400;500;700&display=swap" rel="stylesheet">
        <style>
          body {
            font-family: 'Roboto', sans-serif;
            background: linear-gradient(to right, #e0e7ff, #f0f2f5);
            margin: 0; padding: 0;
          }

          nav {
            background: #4f46e5;
            padding: 20px 40px;
            color: white;
            box-shadow: 0 4px 6px rgba(0,0,0,0.1);
            border-bottom-left-radius: 10px;
            border-bottom-right-radius: 10px;
          }

          nav h2 { margin: 0; font-weight: 700; }

          .container {
            width: 90%;
            max-width: 1000px;
            margin: 40px auto;
            background: white;
            padding: 30px 40px;
            border-radius: 15px;
            box-shadow: 0 8px 20px rgba(0,0,0,0.1);
          }

          h1, h2 { color: #1e293b; font-weight: 700; }

          form { margin-bottom: 40px; }
          input, select {
            width: 100%;
            padding: 12px 15px;
            margin: 10px 0 20px;
            border: 1px solid #cbd5e1;
            border-radius: 8px;
            font-size: 1rem;
            transition: all 0.3s ease;
          }
          input:focus, select:focus {
            border-color: #4f46e5;
            box-shadow: 0 0 5px rgba(79,70,229,0.3);
            outline: none;
          }

          button {
            background: #4f46e5;
            color: white;
            border: none;
            padding: 12px 20px;
            border-radius: 8px;
            cursor: pointer;
            font-size: 1rem;
            font-weight: 500;
            transition: all 0.3s ease;
          }
          button:hover { background: #4338ca; transform: translateY(-2px); }

          table {
            width: 100%;
            border-collapse: collapse;
            box-shadow: 0 4px 8px rgba(0,0,0,0.05);
            border-radius: 8px;
            overflow: hidden;
          }

          th, td { padding: 12px 15px; text-align: left; }
          th { background: #4f46e5; color: white; font-weight: 600; }
          tbody tr:nth-child(even) { background: #f9fafb; }
          tbody tr:hover { background: #eef2ff; }

          .edit {
            background: #10b981;
            color: white;
            padding: 8px 12px;
            border-radius: 6px;
            text-decoration: none;
            margin-right: 5px;
            transition: 0.3s;
          }
          .edit:hover { background: #059669; transform: translateY(-1px); }
        </style>
      </head>
      <body>
        <nav><h2>Student Information Management System</h2></nav>
        <div class="container">
          <h1>Student Registration Form</h1>
          <form action="/add" method="POST">
            <label>Student ID</label>
            <input type="text" name="student_id" required>
            <label>Full Name</label>
            <input type="text" name="full_name" required>
            <label>Course</label>
            <input type="text" name="course" required>
            <label>Year Level</label>
            <select name="year_level" required>
              <option value="">Select Year Level</option>
              <option value="1st Year">1st Year</option>
              <option value="2nd Year">2nd Year</option>
              <option value="3rd Year">3rd Year</option>
              <option value="4th Year">4th Year</option>
            </select>
            <label>Email Address</label>
            <input type="email" name="email" required>
            <button type="submit">Add Student</button>
          </form>

          <h2>Student List Table</h2>
          <div style="overflow-x:auto;">
            <table>
              <thead>
                <tr>
                  <th>Student ID</th><th>Full Name</th><th>Course</th><th>Year Level</th><th>Email Address</th><th>Actions</th>
                </tr>
              </thead>
              <tbody>
                ${rows || `<tr><td colspan="6">No student records found.</td></tr>`}
              </tbody>
            </table>
          </div>
        </div>
      </body>
      </html>
    `);
  } catch (error) {
    res.status(500).send("Error loading students: " + error.message);
  }
});

// ----------------- ADD STUDENT -----------------
app.post("/add", async (req, res) => {
  try {
    const { student_id, full_name, course, year_level, email } = req.body;
    await pool.query(
      "INSERT INTO students (student_id, full_name, course, year_level, email) VALUES (?, ?, ?, ?, ?)",
      [student_id, full_name, course, year_level, email]
    );
    res.redirect("/");
  } catch (error) {
    res.status(500).send("Error adding student: " + error.message);
  }
});

// ----------------- EDIT STUDENT -----------------
app.get("/edit/:id", async (req, res) => {
  try {
    const [result] = await pool.query("SELECT * FROM students WHERE id = ?", [req.params.id]);
    if (!result.length) return res.status(404).send("Student not found.");
    const student = result[0];

    res.send(`
      <!DOCTYPE html>
      <html>
      <head>
        <title>Edit Student</title>
        <link href="https://fonts.googleapis.com/css2?family=Roboto:wght@400;500;700&display=swap" rel="stylesheet">
        <style>
          body { font-family: 'Roboto', sans-serif; background: #f0f2f5; }
          .container { width: 500px; margin: 40px auto; background:white; padding:25px; border-radius:15px; box-shadow:0 8px 20px rgba(0,0,0,0.1);}
          input, select { width:100%; padding:12px; margin:10px 0 20px; border:1px solid #cbd5e1; border-radius:8px; font-size:1rem;}
          input:focus, select:focus { border-color: #4f46e5; box-shadow: 0 0 5px rgba(79,70,229,0.3); outline:none;}
          button { background:#4f46e5; color:white; border:none; padding:12px 20px; border-radius:8px; cursor:pointer; transition:0.3s;}
          button:hover { background:#4338ca; transform:translateY(-2px);}
          a { display:inline-block; margin-top:15px; text-decoration:none; color:#4f46e5;}
        </style>
      </head>
      <body>
        <div class="container">
          <h1>Edit Student Information</h1>
          <form action="/update/${student.id}" method="POST">
            <label>Student ID</label><input type="text" name="student_id" value="${student.student_id}" required>
            <label>Full Name</label><input type="text" name="full_name" value="${student.full_name}" required>
            <label>Course</label><input type="text" name="course" value="${student.course}" required>
            <label>Year Level</label>
            <select name="year_level" required>
              <option value="1st Year" ${student.year_level==="1st Year"?"selected":""}>1st Year</option>
              <option value="2nd Year" ${student.year_level==="2nd Year"?"selected":""}>2nd Year</option>
              <option value="3rd Year" ${student.year_level==="3rd Year"?"selected":""}>3rd Year</option>
              <option value="4th Year" ${student.year_level==="4th Year"?"selected":""}>4th Year</option>
            </select>
            <label>Email Address</label><input type="email" name="email" value="${student.email}" required>
            <button type="submit">Update Student</button>
          </form>
          <a href="/">Back to Home</a>
        </div>
      </body>
      </html>
    `);
  } catch (error) {
    res.status(500).send("Error loading edit form: " + error.message);
  }
});

// ----------------- UPDATE STUDENT -----------------
app.post("/update/:id", async (req, res) => {
  try {
    const { student_id, full_name, course, year_level, email } = req.body;
    await pool.query(
      "UPDATE students SET student_id=?, full_name=?, course=?, year_level=?, email=? WHERE id=?",
      [student_id, full_name, course, year_level, email, req.params.id]
    );
    res.redirect("/");
  } catch (error) {
    res.status(500).send("Error updating student: " + error.message);
  }
});

// ----------------- DELETE STUDENT -----------------
app.post("/delete/:id", async (req, res) => {
  try {
    await pool.query("DELETE FROM students WHERE id=?", [req.params.id]);
    res.redirect("/");
  } catch (error) {
    res.status(500).send("Error deleting student: " + error.message);
  }
});

initializeDatabase()
  .then(() => {
    app.listen(PORT, () => console.log(`Server running on port ${PORT}`));
  })
  .catch((error) => console.error("Database initialization failed:", error));