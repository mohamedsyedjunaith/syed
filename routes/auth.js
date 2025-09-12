const express = require('express');
const router = express.Router();
const jwt = require('jsonwebtoken');
const bcrypt = require('bcryptjs');

const JWT_SECRET = process.env.JWT_SECRET;

// Dummy users (you can use MongoDB collection)
const users = [
  { username: 'admin', password: bcrypt.hashSync('admin123', 8) }
];

// Login
router.post('/login', (req, res) => {
  const { username, password } = req.body;
  const user = users.find(u => u.username === username);
  if (!user) return res.json({ success: false, message: "User not found" });

  const valid = bcrypt.compareSync(password, user.password);
  if (!valid) return res.json({ success: false, message: "Invalid password" });

  const token = jwt.sign({ username }, JWT_SECRET, { expiresIn: '12h' });
  res.json({ success: true, token, message: `Welcome ${username}` });
});

module.exports = router;
