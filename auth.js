import { Router } from 'express';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import pool from '../db.js';
import { authenticate } from '../middleware/auth.js';

const router = Router();

router.post('/register', async (req, res, next) => {
  try {
    const { name, email, password, phone, location, role } = req.body;
    if (!name || !email || !password) return res.status(400).json({ message: 'Name, email and password are required.' });
    if (String(password).length < 8) return res.status(400).json({ message: 'Password must be at least 8 characters.' });
    if (!['farmer','buyer'].includes(role)) return res.status(400).json({ message: 'Choose farmer or buyer.' });
    const [existing] = await pool.execute('SELECT id FROM users WHERE email = ?', [String(email).toLowerCase()]);
    if (existing.length) return res.status(409).json({ message: 'This email is already registered.' });
    const hash = await bcrypt.hash(password, 12);
    const [result] = await pool.execute(
      'INSERT INTO users (name,email,password_hash,phone,location,role) VALUES (?,?,?,?,?,?)',
      [name.trim(), String(email).toLowerCase().trim(), hash, phone || null, location || null, role]
    );
    const user = { id: result.insertId, name: name.trim(), email: String(email).toLowerCase().trim(), role };
    const token = jwt.sign(user, process.env.JWT_SECRET, { expiresIn: '7d' });
    res.status(201).json({ token, user });
  } catch (e) { next(e); }
});

router.post('/login', async (req, res, next) => {
  try {
    const { email, password } = req.body;
    const [rows] = await pool.execute('SELECT id,name,email,password_hash,role,location FROM users WHERE email = ?', [String(email || '').toLowerCase().trim()]);
    if (!rows.length || !(await bcrypt.compare(password || '', rows[0].password_hash)))
      return res.status(401).json({ message: 'Incorrect email or password.' });
    const row = rows[0];
    const user = { id: row.id, name: row.name, email: row.email, role: row.role, location: row.location };
    const token = jwt.sign(user, process.env.JWT_SECRET, { expiresIn: '7d' });
    res.json({ token, user });
  } catch (e) { next(e); }
});

router.get('/me', authenticate, async (req, res, next) => {
  try {
    const [rows] = await pool.execute('SELECT id,name,email,phone,role,location FROM users WHERE id = ?', [req.user.id]);
    if (!rows.length) return res.status(404).json({ message: 'User not found.' });
    res.json({ user: rows[0] });
  } catch (e) { next(e); }
});
export default router;
