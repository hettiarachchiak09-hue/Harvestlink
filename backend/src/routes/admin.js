
import { Router } from 'express';
import pool from '../db.js';
import { authenticate, allowRoles } from '../middleware/auth.js';

const router = Router();

// Admin Summary
router.get('/summary', authenticate, allowRoles('admin'), async (_req, res, next) => {
  try {
    const [[users]] = await pool.query('SELECT COUNT(*) AS total_users FROM users');
    const [[farmers]] = await pool.query("SELECT COUNT(*) AS total_farmers FROM users WHERE role='farmer'");
    const [[buyers]] = await pool.query("SELECT COUNT(*) AS total_buyers FROM users WHERE role='buyer'");
    const [[listings]] = await pool.query('SELECT COUNT(*) AS total_listings FROM listings');
    const [[orders]] = await pool.query('SELECT COUNT(*) AS total_orders FROM orders');

    res.json({ ...users, ...farmers, ...buyers, ...listings, ...orders });
  } catch (e) {
    next(e);
  }
});

// Admin User List
router.get('/users', authenticate, allowRoles('admin'), async (_req, res, next) => {
  try {
    const [users] = await pool.query(
      `SELECT id, name, email, phone, role, location, created_at
       FROM users ORDER BY created_at DESC`
    );

    res.json({ users });
  } catch (e) {
    next(e);
  }
});

// Admin All Orders
router.get('/orders', authenticate, allowRoles('admin'), async (_req, res, next) => {
  try {
    const [orders] = await pool.query(
      `SELECT
        o.id,
        o.quantity_kg,
        o.unit_price,
        o.total_price,
        o.status,
        o.created_at,
        l.title AS listing_title,
        l.crop,
        b.name AS buyer_name,
        b.phone AS buyer_phone,
        f.name AS farmer_name,
        f.phone AS farmer_phone
       FROM orders o
       LEFT JOIN listings l ON l.id = o.listing_id
       LEFT JOIN users b ON b.id = o.buyer_id
       LEFT JOIN users f ON f.id = o.farmer_id
       ORDER BY o.created_at DESC`
    );

    res.json({ orders });
  } catch (e) {
    next(e);
  }
});

// Admin Force Delete User
router.delete('/users/:id', authenticate, allowRoles('admin'), async (req, res, next) => {
  let connection;
  let transactionStarted = false;

  try {
    const userId = Number(req.params.id);

    if (!Number.isInteger(userId) || userId <= 0) {
      return res.status(400).json({ message: 'Invalid user ID.' });
    }

    connection = await pool.getConnection();
    await connection.beginTransaction();
    transactionStarted = true;

    const [found] = await connection.query(
      'SELECT id, role FROM users WHERE id = ?',
      [userId]
    );

    if (!found.length) {
      await connection.rollback();
      transactionStarted = false;
      return res.status(404).json({ message: 'User not found.' });
    }

    if (found[0].role === 'admin') {
      await connection.rollback();
      transactionStarted = false;
      return res.status(403).json({
        message: 'Admin accounts cannot be deleted here.'
      });
    }

    await connection.query(
      `DELETE FROM orders
       WHERE buyer_id = ?
          OR farmer_id = ?
          OR listing_id IN (
            SELECT id FROM listings WHERE farmer_id = ?
          )`,
      [userId, userId, userId]
    );

    await connection.query(
      'DELETE FROM listings WHERE farmer_id = ?',
      [userId]
    );

    await connection.query(
      'DELETE FROM users WHERE id = ?',
      [userId]
    );

    await connection.commit();
    transactionStarted = false;

    res.json({
      message: 'User account and related listings and orders deleted successfully.'
    });

  } catch (e) {
    if (connection && transactionStarted) {
      await connection.rollback();
    }
    next(e);
  } finally {
    if (connection) {
      connection.release();
    }
  }
});

export default router;
