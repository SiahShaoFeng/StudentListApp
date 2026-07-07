const express = require('express');
const mysql = require('mysql2');
const multer = require('multer');
const path = require('path');
const app = express();
const port = 3001;

app.set('view engine', 'ejs');
app.use(express.urlencoded({ extended: true }));
app.use(express.json());

// Serve static files from 'public' folder
app.use(express.static('public'));

// Multer configuration
const storage = multer.diskStorage({
    destination: (req, file, cb) => {
        cb(null, 'public/images/');
    },
    filename: (req, file, cb) => {
        const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
        cb(null, uniqueSuffix + path.extname(file.originalname));
    }
});

const fileFilter = (req, file, cb) => {
    if (file.mimetype.startsWith('image/')) {
        cb(null, true);
    } else {
        cb(new Error('Only image files are allowed!'), false);
    }
};

const upload = multer({
    storage: storage,
    fileFilter: fileFilter,
    limits: { fileSize: 5 * 1024 * 1024 }
});

// Database connection
const connection = mysql.createConnection({
    host: 'localhost',
    user: 'root',
    password: 'RP738964$',
    database: 'c237_studentlistapp'
});

connection.connect((error) => {
    if (error) {
        console.error('Error connecting to database:', error);
    } else {
        console.log('Connected to MySQL database');
    }
});

// ===== READ: Display ALL students =====
app.get('/', (req, res) => {
    const sql = 'SELECT * FROM student';
    connection.query(sql, (error, results) => {
        if (error) {
            console.error('Database query error:', error);
            res.send('Error retrieving students');
        } else {
            res.render('index', { students: results });
        }
    });
});

// ===== CREATE: Display Add Student form =====
app.get('/addStudent', (req, res) => {
    res.render('addStudent');
});

// ===== CREATE: Add student with image upload =====
app.post('/addStudent', upload.single('image'), (req, res) => {
    const { name, dob, contact } = req.body;
    const image = req.file ? '/images/' + req.file.filename : null;
    const sql = 'INSERT INTO student (name, dob, contact, image) VALUES (?, ?, ?, ?)';
    
    connection.query(sql, [name, dob, contact, image], (error, results) => {
        if (error) {
            console.error("Error adding student:", error);
            res.send('Error adding student');
        } else {
            res.redirect('/');
        }
    });
});

// ===== UPDATE: Display Edit Student form with current data =====
app.get('/editStudent/:id', (req, res) => {
    const studentId = req.params.id;
    const sql = 'SELECT * FROM student WHERE studentid = ?';
    
    connection.query(sql, [studentId], (error, results) => {
        if (error) {
            console.error('Database query error:', error.message);
            return res.send('Error retrieving student by ID');
        }
        if (results.length > 0) {
            res.render('editStudent', { student: results[0] });
        } else {
            res.send('Student not found');
        }
    });
});

// ===== UPDATE: Update student with image upload =====
app.post('/editStudent/:id', upload.single('image'), (req, res) => {
    const studentId = req.params.id;
    const { name, dob, contact } = req.body;
    
    let sql;
    let params;
    
    if (req.file) {
        const image = '/images/' + req.file.filename;
        sql = 'UPDATE student SET name = ?, dob = ?, contact = ?, image = ? WHERE studentid = ?';
        params = [name, dob, contact, image, studentId];
    } else {
        sql = 'UPDATE student SET name = ?, dob = ?, contact = ? WHERE studentid = ?';
        params = [name, dob, contact, studentId];
    }
    
    connection.query(sql, params, (error, results) => {
        if (error) {
            console.error("Error updating student:", error);
            res.send('Error updating student');
        } else {
            res.redirect('/');
        }
    });
});

// ===== DELETE: Delete a student =====
app.get('/deleteStudent/:id', (req, res) => {
    const studentId = req.params.id;
    const sql = 'DELETE FROM student WHERE studentid = ?';
    
    connection.query(sql, [studentId], (error, results) => {
        if (error) {
            console.error("Error deleting student:", error);
            res.send('Error deleting student');
        } else {
            res.redirect('/');
        }
    });
});

app.listen(port, () => {
    console.log(`Student App running at http://localhost:${port}`);
});