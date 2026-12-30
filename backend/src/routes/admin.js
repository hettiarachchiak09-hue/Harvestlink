
import { Router } from 'express';
import pool from '../db.js';
import { authenticate, allowRoles } from '../middleware/auth.js';
import { logActivity } from '../utils/activityLogger.js';

const router = Router();

const adminLog = (req) => ({
  actorUserId: req.user.id,
  actorName: req.user.name || req.user.email || `Admin ${req.user.id}`,
  actorRole: req.user.role
});

// Admin Summary
router.get('/summary', authenticate, allowRoles('admin'), async (_req, res, next) => {
  try {
    const [[users]] = await pool.query('SELECT COUNT(*) AS total_users FROM users');
    const [[farmers]] = await pool.query("SELECT COUNT(*) AS total_farmers FROM users WHERE role='farmer'");
    const [[buyers]] = await pool.query("SELECT COUNT(*) AS total_buyers FROM users WHERE role='buyer'");
    const [[listings]] = await pool.query('SELECT COUNT(*) AS total_listings FROM listings');
    const [[orders]] = await pool.query('SELECT COUNT(*) AS total_orders FROM orders');

    const [[fees]] = await pool.query(`
      SELECT
        COALESCE(SUM(CASE WHEN buyer_maintenance_status='paid'
          THEN buyer_maintenance_fee ELSE 0 END), 0) AS buyer_fees_received,
        COALESCE(SUM(CASE WHEN farmer_maintenance_status='paid'
          THEN farmer_maintenance_fee ELSE 0 END), 0) AS farmer_fees_received,
        COALESCE(SUM(CASE WHEN buyer_maintenance_status='pending'
          THEN buyer_maintenance_fee ELSE 0 END), 0) AS buyer_fees_pending,
        COALESCE(SUM(CASE WHEN farmer_maintenance_status='pending'
          THEN farmer_maintenance_fee ELSE 0 END), 0) AS farmer_fees_pending
      FROM orders
    `);

    res.json({
      ...users,
      ...farmers,
      ...buyers,
      ...listings,
      ...orders,
      ...fees,
      total_maintenance_fees_received:
        Number(fees.buyer_fees_received) + Number(fees.farmer_fees_received),
      total_maintenance_fees_pending:
        Number(fees.buyer_fees_pending) + Number(fees.farmer_fees_pending)
    });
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


// Admin All Orders + Payment Information
router.get('/orders', authenticate, allowRoles('admin'), async (_req, res, next) => {
  try {
    const [orders] = await pool.query(
      `SELECT
        o.*,
        l.title AS listing_title,
        l.crop,
        b.name AS buyer_name,
        b.phone AS buyer_phone,
        f.name AS farmer_name,
        f.phone AS farmer_phone,
        ROUND(o.total_price * 0.05, 2) AS buyer_fee,
        ROUND(o.total_price * 0.05, 2) AS farmer_fee,
        ROUND(o.total_price * 0.10, 2) AS total_maintenance_fee
       FROM orders o
       LEFT JOIN listings l ON l.id=o.listing_id
       LEFT JOIN users b ON b.id=o.buyer_id
       LEFT JOIN users f ON f.id=o.farmer_id
       ORDER BY o.created_at DESC`
    );

    res.json({ orders });
  } catch (e) {
    next(e);
  }
});


// Admin: View Payment History
router.get('/payments', authenticate, allowRoles('admin'), async (_req, res, next) => {
  try {
    const [payments] = await pool.query(
      `SELECT
         p.*,
         u.name AS payer_name,
         u.phone AS payer_phone,
         o.total_price,
         l.title AS listing_title,
         a.name AS verified_admin_name
       FROM payment_history p
       LEFT JOIN users u ON u.id=p.payer_user_id
       LEFT JOIN orders o ON o.id=p.order_id
       LEFT JOIN listings l ON l.id=o.listing_id
       LEFT JOIN users a ON a.id=p.confirmed_by_admin_id
       ORDER BY p.created_at DESC`
    );

    res.json({ payments });
  } catch (e) {
    next(e);
  }
});


// Admin: View Activity Logs
router.get('/activity-logs', authenticate, allowRoles('admin'), async (req, res, next) => {
  try {
    const limit = Math.min(
      Math.max(Number(req.query.limit) || 100, 1),
      200
    );

    const [logs] = await pool.execute(
      `SELECT
         id,
         actor_user_id,
         actor_name,
         actor_role,
         action,
         description,
         order_id,
         listing_id,
         metadata,
         created_at
       FROM activity_logs
       ORDER BY created_at DESC, id DESC
       LIMIT ?`,
      [limit]
    );

    res.json({
      logs,
      total: logs.length
    });
  } catch (e) {
    next(e);
  }
});


// Admin: Verify Maintenance Fee Payment
router.patch(
  '/orders/:id/maintenance/:party',
  authenticate,
  allowRoles('admin'),
  async (req, res, next) => {
    let conn;

    try {
      const orderId = Number(req.params.id);
      const party = req.params.party;

      if (!Number.isInteger(orderId) || orderId <= 0) {
        return res.status(400).json({ message: 'Invalid order ID.' });
      }

      if (!['buyer', 'farmer'].includes(party)) {
        return res.status(400).json({
          message: 'Party must be buyer or farmer.'
        });
      }

      conn = await pool.getConnection();
      await conn.beginTransaction();

      const [rows] = await conn.execute(
        'SELECT * FROM orders WHERE id=? FOR UPDATE',
        [orderId]
      );

      if (!rows.length) {
        await conn.rollback();
        return res.status(404).json({ message: 'Order not found.' });
      }

      const order = rows[0];

      const statusColumn = party === 'buyer'
        ? 'buyer_maintenance_status'
        : 'farmer_maintenance_status';

      const feeColumn = party === 'buyer'
        ? 'buyer_maintenance_fee'
        : 'farmer_maintenance_fee';

      const paidAtColumn = party === 'buyer'
        ? 'buyer_fee_paid_at'
        : 'farmer_fee_paid_at';

      const paymentType = party === 'buyer'
        ? 'buyer_maintenance_fee'
        : 'farmer_maintenance_fee';

      if (order[statusColumn] === 'paid') {
        await conn.rollback();
        return res.status(400).json({
          message: 'This maintenance fee is already marked as paid.'
        });
      }

      const amount = Number(order.total_price) * 0.05;

      const [history] = await conn.execute(
        `INSERT INTO payment_history
         (order_id, payment_type, payer_user_id, amount, status,
          confirmed_by_admin_id, confirmed_at)
         VALUES (?, ?, ?, ?, 'confirmed', ?, CURRENT_TIMESTAMP)`,
        [
          orderId,
          paymentType,
          party === 'buyer' ? order.buyer_id : order.farmer_id,
          amount,
          req.user.id
        ]
      );

      await conn.execute(
        `UPDATE orders
         SET ${statusColumn}='paid',
             ${feeColumn}=?,
             ${paidAtColumn}=CURRENT_TIMESTAMP
         WHERE id=?`,
        [amount, orderId]
      );

      await conn.commit();

      await logActivity({
        ...adminLog(req),
        action: 'MAINTENANCE_FEE_VERIFIED',
        description: `Admin verified ${party} maintenance fee of Rs. ${amount} for order #${orderId}.`,
        orderId,
        listingId: order.listing_id,
        metadata: {
          party,
          amount,
          payment_history_id: history.insertId
        }
      });

      res.json({
        message: `${party} maintenance fee verified and marked as paid.`,
        payment_history_id: history.insertId,
        amount
      });
    } catch (e) {
      if (conn) await conn.rollback();
      next(e);
    } finally {
      if (conn) conn.release();
    }
  }
);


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
      'SELECT id, name, email, role FROM users WHERE id = ?',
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

    const deletedUser = found[0];

    await connection.query(
      `DELETE FROM payment_history
       WHERE order_id IN (
         SELECT id FROM orders WHERE buyer_id=? OR farmer_id=?
       )`,
      [userId, userId]
    );

    await connection.query(
      `DELETE FROM orders
       WHERE buyer_id=?
          OR farmer_id=?
          OR listing_id IN (
            SELECT id FROM listings WHERE farmer_id=?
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

    await logActivity({
      ...adminLog(req),
      action: 'USER_DELETED',
      description: `Admin deleted ${deletedUser.role} account: ${deletedUser.name} (${deletedUser.email}), User ID: ${userId}.`,
      metadata: {
        deleted_user_id: userId,
        deleted_user_name: deletedUser.name,
        deleted_user_email: deletedUser.email,
        deleted_user_role: deletedUser.role
      }
    });

    res.json({
      message: 'User account and related listings and orders deleted successfully.'
    });
  } catch (e) {
    if (connection && transactionStarted) {
      await connection.rollback();
    }
    next(e);
  } finally {
    if (connection) connection.release();
  }
});

export default router;
