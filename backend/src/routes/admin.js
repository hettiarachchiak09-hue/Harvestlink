import { Router } from 'express';
import pool from '../db.js';
import { authenticate, allowRoles } from '../middleware/auth.js';
const router = Router();
router.get('/summary', authenticate, allowRoles('admin'), async (_req,res,next) => {
  try {
    const [[users]] = await pool.query('SELECT COUNT(*) AS total_users FROM users');
    const [[farmers]] = await pool.query("SELECT COUNT(*) AS total_farmers FROM users WHERE role='farmer'");
    const [[buyers]] = await pool.query("SELECT COUNT(*) AS total_buyers FROM users WHERE role='buyer'");
    const [[listings]] = await pool.query('SELECT COUNT(*) AS total_listings FROM listings');
    const [[orders]] = await pool.query('SELECT COUNT(*) AS total_orders FROM orders');
    res.json({...users,...farmers,...buyers,...listings,...orders});
  } catch(e) { next(e); }
});
// Admin User List
router.get('/users', authenticate, allowRoles('admin'), async (_req, res, next) => {
  try {
    const [users] = await pool.query(
      `SELECT id, name, email, phone, role, location, created_at
       FROM users
       ORDER BY created_at DESC`
    );

    res.json({ users });
  } catch (e) {
    next(e);
  }
});
// Admin Delete User
router.delete('/users/:id', authenticate, allowRoles('admin'), async (req, res, next) => {
  const connection = await pool.getConnection();

  try {
    const userId = Number(req.params.id);

    if (!Number.isInteger(userId) || userId <= 0) {
      return res.status(400).json({ message: 'Invalid user ID.' });
    }

    await connection.beginTransaction();

    const [found] = await connection.query(
      'SELECT id, role FROM users WHERE id = ?',
      [userId]
    );

    if (!found.length) {
      await connection.rollback();
      return res.status(404).json({ message: 'User not found.' });
    }

    if (found[0].role === 'admin') {
      await connection.rollback();
      return res.status(403).json({ message: 'Admin accounts cannot be deleted here.' });
    }

    const [listings] = await connection.query(
      'SELECT COUNT(*) AS total FROM listings WHERE farmer_id = ?',
      [userId]
    );

    const [orders] = await connection.query(
      'SELECT COUNT(*) AS total FROM orders WHERE buyer_id = ? OR farmer_id = ?',
      [userId, userId]
    );

    if (Number(listings[0].total) > 0 || Number(orders[0].total) > 0) {
      await connection.rollback();
      return res.status(409).json({
        message: 'Cannot delete this user because they have listings or orders.'
      });
    }

    await connection.query('DELETE FROM users WHERE id = ?', [userId]);
    await connection.commit();

    res.json({ message: 'User deleted successfully.' });
  } catch (e) {
    await connection.rollback();
    next(e);
  } finally {
    connection.release();
  }
});
export default router;
