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
  ssl: {
    rejectUnauthorized: false
  }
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

app.get("/", async (req, res) => {
  try {
    const [students] = await pool.query("SELECT * FROM students ORDER BY id DESC");

    let rows = students.map(student => `
      <tr>
        <td>${student.student_id}</td>
        <td>${student.full_name}</td>
        <td>${student.course}</td>
        <td>${student.year_level}</td>
        <td>${student.email}</td>
        <td>
          <a href="/edit/${student.id}" class="edit">Edit</a>
          <form action="/delete/${student.id}" method="POST" style="display:inline;">
            <button type="submit" onclick="return confirm('Delete this student?')">Delete</button>
          </form>
        </td>
      </tr>
    `).join("");

    res.send(`
      <!DOCTYPE html>
      <html>
      <head>
        <title>Student Information Management System</title>
        <style>
          body {
            font-family: Arial, sans-serif;
            background: #f4f6f8;
            margin: 0;
            padding: 0;
          }

          nav {
            background: #1f2937;
            padding: 15px 30px;
            color: white;
          }

          nav h2 {
            margin: 0;
          }

          .container {
            width: 90%;
            margin: 30px auto;
            background: white;
            padding: 25px;
            border-radius: 10px;
            box-shadow: 0 4px 10px rgba(0,0,0,0.1);
          }

          h1, h2 {
            color: #1f2937;
          }

          form {
            margin-bottom: 30px;
          }

          input, select {
            width: 100%;
            padding: 10px;
            margin: 8px 0 15px;
            border: 1px solid #ccc;
            border-radius: 5px;
          }

          button {
            background: #2563eb;
            color: white;
            border: none;
            padding: 10px 15px;
            border-radius: 5px;
            cursor: pointer;
          }

          button:hover {
            background: #1d4ed8;
          }

          table {
            width: 100%;
            border-collapse: collapse;
          }

          th, td {
            border: 1px solid #ddd;
            padding: 10px;
            text-align: left;
          }

          th {
            background: #1f2937;
            color: white;
          }

          .edit {
            background: #16a34a;
            color: white;
            padding: 8px 12px;
            border-radius: 5px;
            text-decoration: none;
            margin-right: 5px;
          }
        </style>
      </head>

      <body>
        <nav>
          <h2>Student Information Management System</h2>
        </nav>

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

          <table>
            <thead>
              <tr>
                <th>Student ID</th>
                <th>Full Name</th>
                <th>Course</th>
                <th>Year Level</th>
                <th>Email Address</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              ${rows || `<tr><td colspan="6">No student records found.</td></tr>`}
            </tbody>
          </table>
        </div>
      </body>
      </html>
    `);
  } catch (error) {
    res.status(500).send("Error loading students: " + error.message);
  }
});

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

app.get("/edit/:id", async (req, res) => {
  try {
    const [result] = await pool.query("SELECT * FROM students WHERE id = ?", [req.params.id]);

    if (result.length === 0) {
      return res.status(404).send("Student not found.");
    }

    const student = result[0];

    res.send(`
      <!DOCTYPE html>
      <html>
      <head>
        <title>Edit Student</title>
        <style>
          body {
            font-family: Arial, sans-serif;
            background: #f4f6f8;
          }

          .container {
            width: 500px;
            margin: 40px auto;
            background: white;
            padding: 25px;
            border-radius: 10px;
            box-shadow: 0 4px 10px rgba(0,0,0,0.1);
          }

          input, select {
            width: 100%;
            padding: 10px;
            margin: 8px 0 15px;
            border: 1px solid #ccc;
            border-radius: 5px;
          }

          button {
            background: #2563eb;
            color: white;
            border: none;
            padding: 10px 15px;
            border-radius: 5px;
            cursor: pointer;
          }

          a {
            display: inline-block;
            margin-top: 15px;
            text-decoration: none;
            color: #2563eb;
          }
        </style>
      </head>

      <body>
        <div class="container">
          <h1>Edit Student Information</h1>

          <form action="/update/${student.id}" method="POST">
            <label>Student ID</label>
            <input type="text" name="student_id" value="${student.student_id}" required>

            <label>Full Name</label>
            <input type="text" name="full_name" value="${student.full_name}" required>

            <label>Course</label>
            <input type="text" name="course" value="${student.course}" required>

            <label>Year Level</label>
            <select name="year_level" required>
              <option value="1st Year" ${student.year_level === "1st Year" ? "selected" : ""}>1st Year</option>
              <option value="2nd Year" ${student.year_level === "2nd Year" ? "selected" : ""}>2nd Year</option>
              <option value="3rd Year" ${student.year_level === "3rd Year" ? "selected" : ""}>3rd Year</option>
              <option value="4th Year" ${student.year_level === "4th Year" ? "selected" : ""}>4th Year</option>
            </select>

            <label>Email Address</label>
            <input type="email" name="email" value="${student.email}" required>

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

app.post("/update/:id", async (req, res) => {
  try {
    const { student_id, full_name, course, year_level, email } = req.body;

    await pool.query(
      "UPDATE students SET student_id = ?, full_name = ?, course = ?, year_level = ?, email = ? WHERE id = ?",
      [student_id, full_name, course, year_level, email, req.params.id]
    );

    res.redirect("/");
  } catch (error) {
    res.status(500).send("Error updating student: " + error.message);
  }
});

app.post("/delete/:id", async (req, res) => {
  try {
    await pool.query("DELETE FROM students WHERE id = ?", [req.params.id]);
    res.redirect("/");
  } catch (error) {
    res.status(500).send("Error deleting student: " + error.message);
  }
});

initializeDatabase()
  .then(() => {
    app.listen(PORT, () => {
      console.log(`Server running on port ${PORT}`);
    });
  })
  .catch(error => {
    console.error("Database initialization failed:", error);
  });