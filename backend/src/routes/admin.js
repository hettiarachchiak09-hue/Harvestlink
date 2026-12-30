
import { Router } from 'express';
import pool from '../db.js';
import { authenticate, allowRoles } from '../middleware/auth.js';

const router = Router();

// ==========================================
// ADMIN SUMMARY
// ==========================================
router.get('/summary', authenticate, allowRoles('admin'), async (_req, res, next) => {
  try {
    const [[users]] = await pool.query(
      'SELECT COUNT(*) AS total_users FROM users'
    );

    const [[farmers]] = await pool.query(
      "SELECT COUNT(*) AS total_farmers FROM users WHERE role='farmer'"
    );

    const [[buyers]] = await pool.query(
      "SELECT COUNT(*) AS total_buyers FROM users WHERE role='buyer'"
    );

    const [[listings]] = await pool.query(
      'SELECT COUNT(*) AS total_listings FROM listings'
    );

    const [[orders]] = await pool.query(
      'SELECT COUNT(*) AS total_orders FROM orders'
    );

    const [[fees]] = await pool.query(`
      SELECT
        COALESCE(SUM(
          CASE WHEN buyer_maintenance_status = 'paid'
          THEN buyer_maintenance_fee ELSE 0 END
        ), 0) AS buyer_fees_received,

        COALESCE(SUM(
          CASE WHEN farmer_maintenance_status = 'paid'
          THEN farmer_maintenance_fee ELSE 0 END
        ), 0) AS farmer_fees_received,

        COALESCE(SUM(
          CASE WHEN buyer_maintenance_status = 'pending'
          THEN ROUND(total_price * 0.05, 2) ELSE 0 END
        ), 0) AS buyer_fees_pending,

        COALESCE(SUM(
          CASE WHEN farmer_maintenance_status = 'pending'
          THEN ROUND(total_price * 0.05, 2) ELSE 0 END
        ), 0) AS farmer_fees_pending
      FROM orders
    `);

    res.json({
      ...users,
      ...farmers,
      ...buyers,
      ...listings,
      ...orders,
      ...fees,
      total_maintenance_received:
        Number(fees.buyer_fees_received) +
        Number(fees.farmer_fees_received),
      total_maintenance_pending:
        Number(fees.buyer_fees_pending) +
        Number(fees.farmer_fees_pending)
    });
  } catch (e) {
    next(e);
  }
});

// ==========================================
// ADMIN USER LIST
// ==========================================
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

// ==========================================
// ADMIN ALL ORDERS
// ==========================================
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

        o.buyer_maintenance_fee,
        o.farmer_maintenance_fee,
        o.buyer_maintenance_status,
        o.farmer_maintenance_status,

        o.buyer_paid_farmer,
        o.buyer_payment_reported_at,
        o.farmer_received_at,
        o.buyer_fee_paid_at,
        o.farmer_fee_paid_at,

        ROUND(o.total_price * 0.05, 2) AS buyer_fee,
        ROUND(o.total_price * 0.05, 2) AS farmer_fee,
        ROUND(o.total_price * 0.10, 2) AS total_maintenance_fee,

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

// ==========================================
// ADMIN PAYMENT HISTORY
// ==========================================
router.get('/payments', authenticate, allowRoles('admin'), async (_req, res, next) => {
  try {
    const [payments] = await pool.query(
      `SELECT
        p.id,
        p.order_id,
        p.payment_type,
        p.payer_user_id,
        p.amount,
        p.status,
        p.receipt_reference,
        p.receipt_note,
        p.receipt_file_key,
        p.confirmed_by_admin_id,
        p.confirmed_at,
        p.created_at,

        payer.name AS payer_name,
        payer.phone AS payer_phone,

        admin.name AS confirmed_by_admin

       FROM payment_history p
       LEFT JOIN users payer ON payer.id = p.payer_user_id
       LEFT JOIN users admin ON admin.id = p.confirmed_by_admin_id

       ORDER BY p.created_at DESC`
    );

    res.json({ payments });
  } catch (e) {
    next(e);
  }
});

// ==========================================
// FARMER CONFIRMS BUYER PAYMENT
// ==========================================
router.post(
  '/orders/:id/confirm-buyer-payment',
  authenticate,
  allowRoles('farmer'),
  async (req, res, next) => {
    let connection;

    try {
      const orderId = Number(req.params.id);
      const farmerId = req.user.id;

      if (!Number.isInteger(orderId) || orderId <= 0) {
        return res.status(400).json({ message: 'Invalid order ID.' });
      }

      connection = await pool.getConnection();
      await connection.beginTransaction();

      const [orders] = await connection.query(
        `SELECT id, buyer_id, farmer_id, total_price,
                buyer_paid_farmer
         FROM orders
         WHERE id = ? AND farmer_id = ?
         FOR UPDATE`,
        [orderId, farmerId]
      );

      if (!orders.length) {
        await connection.rollback();
        return res.status(404).json({ message: 'Order not found.' });
      }

      const order = orders[0];

      if (order.buyer_paid_farmer) {
        await connection.rollback();
        return res.json({ message: 'Buyer payment already confirmed.' });
      }

      await connection.query(
        `UPDATE orders
         SET buyer_paid_farmer = 1,
             farmer_received_at = CURRENT_TIMESTAMP
         WHERE id = ? AND farmer_id = ?`,
        [orderId, farmerId]
      );

      await connection.query(
        `UPDATE payment_history
         SET status = 'confirmed',
             confirmed_at = CURRENT_TIMESTAMP
         WHERE order_id = ?
           AND payment_type = 'buyer_order_payment'
           AND status = 'submitted'`,
        [orderId]
      );

      await connection.commit();

      res.json({
        message: 'Buyer payment received confirmation saved successfully.'
      });
    } catch (e) {
      if (connection) await connection.rollback();
      next(e);
    } finally {
      if (connection) connection.release();
    }
  }
);

// ==========================================
// ADMIN MARKS MAINTENANCE FEE AS PAID
// ==========================================
router.patch(
  '/orders/:id/maintenance/:party',
  authenticate,
  allowRoles('admin'),
  async (req, res, next) => {
    let connection;

    try {
      const orderId = Number(req.params.id);
      const party = req.params.party;
      const adminId = req.user.id;

      if (!Number.isInteger(orderId) || orderId <= 0) {
        return res.status(400).json({ message: 'Invalid order ID.' });
      }

      if (!['buyer', 'farmer'].includes(party)) {
        return res.status(400).json({
          message: 'Party must be buyer or farmer.'
        });
      }

      connection = await pool.getConnection();
      await connection.beginTransaction();

      const [orders] = await connection.query(
        `SELECT id, buyer_id, farmer_id, total_price,
                buyer_maintenance_status,
                farmer_maintenance_status
         FROM orders
         WHERE id = ?
         FOR UPDATE`,
        [orderId]
      );

      if (!orders.length) {
        await connection.rollback();
        return res.status(404).json({ message: 'Order not found.' });
      }

      const order = orders[0];

      const alreadyPaid = party === 'buyer'
        ? order.buyer_maintenance_status === 'paid'
        : order.farmer_maintenance_status === 'paid';

      if (alreadyPaid) {
        await connection.rollback();
        return res.json({
          message: `${party} maintenance fee is already marked as paid.`
        });
      }

      const payerId = party === 'buyer'
        ? order.buyer_id
        : order.farmer_id;

      const fee = Number(
        (Number(order.total_price) * 0.05).toFixed(2)
      );

      if (party === 'buyer') {
        await connection.query(
          `UPDATE orders
           SET buyer_maintenance_status = 'paid',
               buyer_maintenance_fee = ?,
               buyer_fee_paid_at = CURRENT_TIMESTAMP
           WHERE id = ?`,
          [fee, orderId]
        );
      } else {
        await connection.query(
          `UPDATE orders
           SET farmer_maintenance_status = 'paid',
               farmer_maintenance_fee = ?,
               farmer_fee_paid_at = CURRENT_TIMESTAMP
           WHERE id = ?`,
          [fee, orderId]
        );
      }

      await connection.query(
        `INSERT INTO payment_history
          (order_id, payment_type, payer_user_id, amount,
           status, confirmed_by_admin_id, confirmed_at)
         VALUES (?, ?, ?, ?, 'confirmed', ?, CURRENT_TIMESTAMP)`,
        [
          orderId,
          party === 'buyer'
            ? 'buyer_maintenance_fee'
            : 'farmer_maintenance_fee',
          payerId,
          fee,
          adminId
        ]
      );

      await connection.commit();

      res.json({
        message: `${party} maintenance fee marked as paid.`,
        amount: fee
      });
    } catch (e) {
      if (connection) await connection.rollback();
      next(e);
    } finally {
      if (connection) connection.release();
    }
  }
);

// ==========================================
// ADMIN FORCE DELETE USER
// ==========================================
router.delete(
  '/users/:id',
  authenticate,
  allowRoles('admin'),
  async (req, res, next) => {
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

      // Remove payment history linked to this user or their orders
      await connection.query(
        `DELETE FROM payment_history
         WHERE payer_user_id = ?
            OR order_id IN (
              SELECT id FROM orders
              WHERE buyer_id = ? OR farmer_id = ?
            )`,
        [userId, userId, userId]
      );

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
      if (connection) connection.release();
    }
  }
);

export default router;
