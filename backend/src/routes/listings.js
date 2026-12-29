
import { Router } from 'express';
import pool from '../db.js';
import { authenticate, allowRoles } from '../middleware/auth.js';

const router = Router();

// Get all available listings with farmer name and phone
router.get('/', async (req, res, next) => {
  try {
    const { q, location } = req.query;

    let sql = `
      SELECT
        l.*,
        u.name AS farmer_name,
        u.phone AS farmer_phone
      FROM listings l
      JOIN users u ON u.id = l.farmer_id
      WHERE l.status = 'available'
    `;

    const params = [];

    if (q) {
      sql += ' AND (l.crop LIKE ? OR l.title LIKE ?)';
      params.push(`%${q}%`, `%${q}%`);
    }

    if (location) {
      sql += ' AND l.location LIKE ?';
      params.push(`%${location}%`);
    }

    sql += ' ORDER BY l.created_at DESC';

    const [rows] = await pool.execute(sql, params);

    res.json({ listings: rows });
  } catch (e) {
    next(e);
  }
});

// Get farmer's own listings
router.get('/mine', authenticate, allowRoles('farmer'), async (req, res, next) => {
  try {
    const [rows] = await pool.execute(
      'SELECT * FROM listings WHERE farmer_id = ? ORDER BY created_at DESC',
      [req.user.id]
    );

    res.json({ listings: rows });
  } catch (e) {
    next(e);
  }
});

// Create listing
router.post('/', authenticate, allowRoles('farmer'), async (req, res, next) => {
  try {
    const {
      title,
      crop,
      description,
      quantity_kg,
      price_per_kg,
      location,
      image_url
    } = req.body;

    const qty = Number(quantity_kg);
    const price = Number(price_per_kg);

    if (!title || !crop || !location || !(qty > 0) || !(price > 0)) {
      return res.status(400).json({
        message: 'Enter title, crop, location, quantity and a valid price.'
      });
    }

    const [r] = await pool.execute(
      `INSERT INTO listings
       (farmer_id, title, crop, description, quantity_kg, price_per_kg, location, image_url)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        req.user.id,
        title,
        crop,
        description || null,
        qty,
        price,
        location,
        image_url || null
      ]
    );

    res.status(201).json({
      id: r.insertId,
      message: 'Harvest listing published.'
    });
  } catch (e) {
    next(e);
  }
});

// Update listing
router.patch('/:id', authenticate, allowRoles('farmer'), async (req, res, next) => {
  try {
    const allowed = [
      'title',
      'crop',
      'description',
      'quantity_kg',
      'price_per_kg',
      'location',
      'image_url',
      'status'
    ];

    const fields = Object.keys(req.body).filter(k => allowed.includes(k));

    if (!fields.length) {
      return res.status(400).json({
        message: 'No valid fields supplied.'
      });
    }

    const values = fields.map(k => req.body[k]);

    const [r] = await pool.execute(
      `UPDATE listings
       SET ${fields.map(k => `${k} = ?`).join(', ')}
       WHERE id = ? AND farmer_id = ?`,
      [...values, req.params.id, req.user.id]
    );

    if (!r.affectedRows) {
      return res.status(404).json({
        message: 'Listing not found.'
      });
    }

    res.json({ message: 'Listing updated.' });
  } catch (e) {
    next(e);
  }
});

// Delete listing
router.delete('/:id', authenticate, allowRoles('farmer'), async (req, res, next) => {
  try {
    const [r] = await pool.execute(
      'DELETE FROM listings WHERE id = ? AND farmer_id = ?',
      [req.params.id, req.user.id]
    );

    if (!r.affectedRows) {
      return res.status(404).json({
        message: 'Listing not found.'
      });
    }

    res.json({ message: 'Listing deleted.' });
  } catch (e) {
    next(e);
  }
});

export default router;
