const express = require('express');
const sqlite3 = require('sqlite3').verbose();
const bcrypt = require('bcrypt');
const session = require('express-session');
const path = require('path');

const app = express();
const db = new sqlite3.Database('./blog.db');

app.use(express.json());
app.use(express.static('public'));
app.use(session({
  secret: process.env.SESSION_SECRET || 'supersecretkey',
  resave: false,
  saveUninitialized: false
}));

// Create tables
db.serialize(() => {
  db.run(`CREATE TABLE IF NOT EXISTS users (id INTEGER PRIMARY KEY, username TEXT UNIQUE, password TEXT)`);
  db.run(`CREATE TABLE IF NOT EXISTS posts (id INTEGER PRIMARY KEY, userId INTEGER, title TEXT, content TEXT, createdAt DATETIME DEFAULT CURRENT_TIMESTAMP)`);
  db.run(`CREATE TABLE IF NOT EXISTS comments (id INTEGER PRIMARY KEY, postId INTEGER, userId INTEGER, content TEXT, createdAt DATETIME DEFAULT CURRENT_TIMESTAMP)`);
});

// Auth routes
app.post('/api/register', async (req, res) => {
  const {username, password} = req.body;
  const hash = await bcrypt.hash(password, 10);
  db.run('INSERT INTO users (username, password) VALUES (?,?)', [username, hash], function(err) {
    if(err) return res.status(400).json({error: 'User already exists'});
    req.session.userId = this.lastID;
    res.json({success: true});
  });
});

app.post('/api/login', (req, res) => {
  const {username, password} = req.body;
  db.get('SELECT * FROM users WHERE username =?', [username], async (err, user) => {
    if(!user ||!await bcrypt.compare(password, user.password))
      return res.status(401).json({error: 'Invalid credentials'});
    req.session.userId = user.id;
    res.json({success: true});
  });
});

app.get('/api/me', (req, res) => {
  res.json({userId: req.session.userId || null});
});

app.post('/api/logout', (req, res) => {
  req.session.destroy();
  res.json({success: true});
});

// Blog routes
app.get('/api/posts', (req, res) => {
  db.all('SELECT p.*, u.username FROM posts p JOIN users u ON p.userId = u.id ORDER BY p.createdAt DESC', (err, rows) => res.json(rows));
});

app.post('/api/posts', (req, res) => {
  if(!req.session.userId) return res.status(401).json({error: 'Login first'});
  const {title, content} = req.body;
  db.run('INSERT INTO posts (userId, title, content) VALUES (?,?,?)', [req.session.userId, title, content], function() {
    res.json({id: this.lastID});
  });
});

app.delete('/api/posts/:id', (req, res) => {
  db.run('DELETE FROM posts WHERE id =? AND userId =?', [req.params.id, req.session.userId], function() {
    res.json({success: true});
  });
});

// Comments routes
app.get('/api/posts/:id/comments', (req, res) => {
  db.all('SELECT c.*, u.username FROM comments c JOIN users u ON c.userId = u.id WHERE c.postId =? ORDER BY c.createdAt', [req.params.id], (err, rows) => res.json(rows));
});

app.post('/api/posts/:id/comments', (req, res) => {
  if(!req.session.userId) return res.status(401).json({error: 'Login first'});
  db.run('INSERT INTO comments (postId, userId, content) VALUES (?,?,?)', [req.params.id, req.session.userId, req.body.content], function() {
    res.json({id: this.lastID});
  });
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => console.log(`Server live on port ${PORT}`));