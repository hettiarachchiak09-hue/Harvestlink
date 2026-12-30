
import { Router } from 'express';
import pool from '../db.js';
import { authenticate, allowRoles } from '../middleware/auth.js';

const router = Router();

// Get all available listings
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
       (farmer_id, title, crop, description, quantity_kg,
        price_per_kg, location, image_url)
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
      'image_url'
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
       WHERE id = ?
         AND farmer_id = ?
         AND status != 'cancelled'`,
      [...values, req.params.id, req.user.id]
    );

    if (!r.affectedRows) {
      return res.status(404).json({
        message: 'Listing not found or already cancelled.'
      });
    }

    res.json({ message: 'Listing updated.' });
  } catch (e) {
    next(e);
  }
});


// Shared listing cancellation handler
async function cancelListing(req, res, next) {
  const conn = await pool.getConnection();

  try {
    const listingId = Number(req.params.id);
    const isAdmin = req.user.role === 'admin';
    const reason = String(
      req.body?.reason || 'Listing cancelled'
    ).trim().slice(0, 255);

    if (!listingId) {
      return res.status(400).json({ message: 'Invalid listing ID.' });
    }

    if (!['farmer', 'admin'].includes(req.user.role)) {
      return res.status(403).json({
        message: 'Only farmers and admins can cancel listings.'
      });
    }

    await conn.beginTransaction();

    const [rows] = await conn.execute(
      'SELECT * FROM listings WHERE id = ? FOR UPDATE',
      [listingId]
    );

    if (!rows.length) {
      await conn.rollback();
      return res.status(404).json({ message: 'Listing not found.' });
    }

    const listing = rows[0];

    if (!isAdmin && Number(listing.farmer_id) !== Number(req.user.id)) {
      await conn.rollback();
      return res.status(403).json({
        message: 'You can only cancel your own listings.'
      });
    }

    if (listing.status === 'cancelled') {
      await conn.rollback();
      return res.status(400).json({
        message: 'This listing is already cancelled.'
      });
    }

    // Farmer cancellation rules
    if (!isAdmin) {
      const [timeRows] = await conn.execute(
        `SELECT TIMESTAMPDIFF(SECOND, created_at, CURRENT_TIMESTAMP) AS elapsed
         FROM listings WHERE id = ?`,
        [listingId]
      );

      if (Number(timeRows[0].elapsed) > 7200) {
        await conn.rollback();
        return res.status(400).json({
          message: 'The 2-hour listing cancellation period has expired.'
        });
      }

      // Farmer cannot cancel a listing that has received an order.
      const [orders] = await conn.execute(
        'SELECT id FROM orders WHERE listing_id = ? LIMIT 1',
        [listingId]
      );

      if (orders.length) {
        await conn.rollback();
        return res.status(400).json({
          message: 'This listing has received an order and cannot be cancelled by the farmer.'
        });
      }
    }

    await conn.execute(
      `UPDATE listings
       SET status = 'cancelled',
           cancelled_at = CURRENT_TIMESTAMP,
           cancellation_reason = ?,
           cancelled_by_role = ?,
           cancelled_by_id = ?
       WHERE id = ?`,
      [reason, req.user.role, req.user.id, listingId]
    );

    await conn.commit();

    res.json({
      message: 'Listing cancelled successfully.',
      listing_id: listingId,
      cancelled_by: req.user.role
    });
  } catch (e) {
    await conn.rollback();
    next(e);
  } finally {
    conn.release();
  }
}


// Farmer or Admin: Cancel listing
router.patch('/:id/cancel', authenticate, cancelListing);


// Keep old DELETE endpoint compatible with the existing frontend.
// This now performs a safe cancellation instead of permanently deleting.
router.delete('/:id', authenticate, cancelListing);


export default router;
