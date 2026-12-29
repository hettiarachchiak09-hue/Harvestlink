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
export default router;
