
import { Router } from 'express';
import pool from '../db.js';
import { authenticate, allowRoles } from '../middleware/auth.js';
import { logActivity } from '../utils/activityLogger.js';

const router = Router();

const logUser = (req) => ({
  actorUserId: req.user.id,
  actorName: req.user.name || req.user.email || `User ${req.user.id}`,
  actorRole: req.user.role
});

// Create Order
router.post('/', authenticate, allowRoles('buyer'), async (req, res, next) => {
  let conn;

  try {
    const listingId = Number(req.body.listing_id);
    const qty = Number(req.body.quantity_kg);

    if (!Number.isInteger(listingId) || listingId <= 0 || !(qty > 0)) {
      return res.status(400).json({
        message: 'Choose a listing and valid quantity.'
      });
    }

    conn = await pool.getConnection();
    await conn.beginTransaction();

    const [rows] = await conn.execute(
      'SELECT * FROM listings WHERE id=? AND status=? FOR UPDATE',
      [listingId, 'available']
    );

    if (!rows.length) {
      await conn.rollback();
      return res.status(404).json({ message: 'Listing is unavailable.' });
    }

    const listing = rows[0];

    if (Number(listing.farmer_id) === Number(req.user.id)) {
      await conn.rollback();
      return res.status(400).json({
        message: 'You cannot order your own listing.'
      });
    }

    if (qty > Number(listing.quantity_kg)) {
      await conn.rollback();
      return res.status(400).json({
        message: 'Requested quantity exceeds available stock.'
      });
    }

    const total = qty * Number(listing.price_per_kg);
    const buyerFee = Number((total * 0.05).toFixed(2));
    const farmerFee = Number((total * 0.05).toFixed(2));

    const [result] = await conn.execute(
      `INSERT INTO orders
       (
         listing_id, buyer_id, farmer_id,
         quantity_kg, unit_price, total_price,
         buyer_maintenance_fee, farmer_maintenance_fee
       )
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        listingId,
        req.user.id,
        listing.farmer_id,
        qty,
        listing.price_per_kg,
        total,
        buyerFee,
        farmerFee
      ]
    );

    await conn.execute(
      'UPDATE listings SET quantity_kg=quantity_kg-? WHERE id=?',
      [qty, listingId]
    );

    await conn.execute(
      "UPDATE listings SET status='sold_out' WHERE id=? AND quantity_kg<=0",
      [listingId]
    );

    await conn.commit();

    await logActivity({
      ...logUser(req),
      action: 'ORDER_CREATED',
      description: `Buyer placed an order for ${qty} kg of ${listing.title}.`,
      orderId: result.insertId,
      listingId,
      metadata: {
        quantity_kg: qty,
        total_price: total,
        buyer_maintenance_fee: buyerFee,
        farmer_maintenance_fee: farmerFee
      }
    });

    res.status(201).json({
      order_id: result.insertId,
      total_price: total,
      buyer_maintenance_fee: buyerFee,
      farmer_maintenance_fee: farmerFee,
      message: 'Order placed.'
    });
  } catch (error) {
    if (conn) await conn.rollback();
    next(error);
  } finally {
    if (conn) conn.release();
  }
});


// View My Orders
router.get('/mine', authenticate, async (req, res, next) => {
  try {
    if (!['buyer', 'farmer'].includes(req.user.role)) {
      return res.status(403).json({ message: 'Access denied.' });
    }

    const column = req.user.role === 'farmer'
      ? 'o.farmer_id'
      : 'o.buyer_id';

    const [rows] = await pool.execute(
      `SELECT
         o.*,
         l.title AS listing_title,
         b.name AS buyer_name,
         f.name AS farmer_name
       FROM orders o
       JOIN listings l ON l.id=o.listing_id
       JOIN users b ON b.id=o.buyer_id
       JOIN users f ON f.id=o.farmer_id
       WHERE ${column}=?
       ORDER BY o.created_at DESC`,
      [req.user.id]
    );

    res.json({ orders: rows });
  } catch (error) {
    next(error);
  }
});


// Buyer: Report Direct Payment to Farmer
router.post(
  '/:id/report-payment',
  authenticate,
  allowRoles('buyer'),
  async (req, res, next) => {
    let conn;

    try {
      const orderId = Number(req.params.id);

      if (!Number.isInteger(orderId) || orderId <= 0) {
        return res.status(400).json({ message: 'Invalid order ID.' });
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

      if (Number(order.buyer_id) !== Number(req.user.id)) {
        await conn.rollback();
        return res.status(403).json({
          message: 'You can only report payment for your own orders.'
        });
      }

      if (!['pending', 'accepted'].includes(order.status)) {
        await conn.rollback();
        return res.status(400).json({
          message: 'Payment cannot be reported for this order.'
        });
      }

      if (order.buyer_payment_reported_at) {
        await conn.rollback();
        return res.status(400).json({
          message: 'Payment has already been reported.'
        });
      }

      const [history] = await conn.execute(
        `INSERT INTO payment_history
         (order_id, payment_type, payer_user_id, amount, status, receipt_note)
         VALUES (?, 'buyer_order_payment', ?, ?, 'submitted', ?)`,
        [
          orderId,
          req.user.id,
          order.total_price,
          String(req.body.note || '').trim().slice(0, 1000) || null
        ]
      );

      await conn.execute(
        `UPDATE orders
         SET buyer_payment_reported_at=CURRENT_TIMESTAMP
         WHERE id=?`,
        [orderId]
      );

      await conn.commit();

      await logActivity({
        ...logUser(req),
        action: 'BUYER_PAYMENT_REPORTED',
        description: `Buyer reported payment of Rs. ${order.total_price} for order #${orderId}.`,
        orderId,
        listingId: order.listing_id,
        metadata: {
          payment_history_id: history.insertId,
          amount: Number(order.total_price)
        }
      });

      res.json({
        message: 'Payment report submitted. Waiting for farmer confirmation.',
        payment_history_id: history.insertId
      });
    } catch (error) {
      if (conn) await conn.rollback();
      next(error);
    } finally {
      if (conn) conn.release();
    }
  }
);


// Farmer: Confirm Buyer Payment Received
router.post(
  '/:id/confirm-buyer-payment',
  authenticate,
  allowRoles('farmer'),
  async (req, res, next) => {
    let conn;

    try {
      const orderId = Number(req.params.id);

      if (!Number.isInteger(orderId) || orderId <= 0) {
        return res.status(400).json({ message: 'Invalid order ID.' });
      }

      conn = await pool.getConnection();
      await conn.beginTransaction();

      const [rows] = await conn.execute(
        'SELECT * FROM orders WHERE id=? AND farmer_id=? FOR UPDATE',
        [orderId, req.user.id]
      );

      if (!rows.length) {
        await conn.rollback();
        return res.status(404).json({ message: 'Order not found.' });
      }

      const order = rows[0];

      if (Number(order.buyer_paid_farmer) === 1) {
        await conn.rollback();
        return res.json({
          message: 'Buyer payment already confirmed.'
        });
      }

      if (!order.buyer_payment_reported_at) {
        await conn.rollback();
        return res.status(400).json({
          message: 'Buyer has not reported the payment yet.'
        });
      }

      if (order.status === 'cancelled') {
        await conn.rollback();
        return res.status(400).json({
          message: 'Cancelled orders cannot be payment-confirmed.'
        });
      }

      const [history] = await conn.execute(
        `SELECT id FROM payment_history
         WHERE order_id=?
           AND payment_type='buyer_order_payment'
           AND status='submitted'
         ORDER BY created_at DESC
         LIMIT 1
         FOR UPDATE`,
        [orderId]
      );

      if (!history.length) {
        await conn.rollback();
        return res.status(400).json({
          message: 'Payment report history not found.'
        });
      }

      await conn.execute(
        `UPDATE payment_history
         SET status='confirmed', confirmed_at=CURRENT_TIMESTAMP
         WHERE id=?`,
        [history[0].id]
      );

      await conn.execute(
        `UPDATE orders
         SET buyer_paid_farmer=1,
             farmer_received_at=CURRENT_TIMESTAMP
         WHERE id=?`,
        [orderId]
      );

      await conn.commit();

      await logActivity({
        ...logUser(req),
        action: 'BUYER_PAYMENT_CONFIRMED',
        description: `Farmer confirmed receiving Rs. ${order.total_price} for order #${orderId}.`,
        orderId,
        listingId: order.listing_id,
        metadata: {
          payment_history_id: history[0].id,
          amount: Number(order.total_price)
        }
      });

      res.json({
        message: 'Buyer payment receipt confirmed successfully.'
      });
    } catch (error) {
      if (conn) await conn.rollback();
      next(error);
    } finally {
      if (conn) conn.release();
    }
  }
);


// Buyer or Admin: Cancel Order
router.patch('/:id/cancel', authenticate, async (req, res, next) => {
  let conn;

  try {
    const orderId = Number(req.params.id);
    const reason = String(
      req.body.reason || 'No reason provided'
    ).trim().slice(0, 255);

    if (!Number.isInteger(orderId) || orderId <= 0) {
      return res.status(400).json({ message: 'Invalid order ID.' });
    }

    if (!['buyer', 'admin'].includes(req.user.role)) {
      return res.status(403).json({
        message: 'Only buyers and admins can cancel orders.'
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
    const isAdmin = req.user.role === 'admin';

    if (!isAdmin && Number(order.buyer_id) !== Number(req.user.id)) {
      await conn.rollback();
      return res.status(403).json({
        message: 'You can only cancel your own orders.'
      });
    }

    if (order.status === 'cancelled') {
      await conn.rollback();
      return res.status(400).json({
        message: 'This order is already cancelled.'
      });
    }

    if (!isAdmin) {
      const [timeRows] = await conn.execute(
        `SELECT TIMESTAMPDIFF(SECOND, created_at, CURRENT_TIMESTAMP) AS elapsed
         FROM orders WHERE id=?`,
        [orderId]
      );

      if (Number(timeRows[0].elapsed) > 7200) {
        await conn.rollback();
        return res.status(400).json({
          message: 'The 2-hour cancellation period has expired.'
        });
      }

      if (
        order.buyer_payment_reported_at ||
        Number(order.buyer_paid_farmer) === 1
      ) {
        await conn.rollback();
        return res.status(400).json({
          message: 'You cannot cancel after reporting payment to the farmer.'
        });
      }

      if (!['pending', 'accepted'].includes(order.status)) {
        await conn.rollback();
        return res.status(400).json({
          message: 'This order cannot be cancelled by the buyer.'
        });
      }
    }

    if (
      Number(order.buyer_paid_farmer) === 0 &&
      !order.buyer_payment_reported_at &&
      ['pending', 'accepted'].includes(order.status)
    ) {
      const [listingRows] = await conn.execute(
        'SELECT * FROM listings WHERE id=? FOR UPDATE',
        [order.listing_id]
      );

      if (listingRows.length && listingRows[0].status !== 'cancelled') {
        await conn.execute(
          `UPDATE listings
           SET quantity_kg=quantity_kg+?, status='available'
           WHERE id=?`,
          [order.quantity_kg, order.listing_id]
        );
      }
    }

    await conn.execute(
      `UPDATE orders
       SET status='cancelled',
           cancelled_at=CURRENT_TIMESTAMP,
           cancellation_reason=?,
           cancelled_by_role=?,
           cancelled_by_id=?
       WHERE id=?`,
      [reason, req.user.role, req.user.id, orderId]
    );

    await conn.commit();

    await logActivity({
      ...logUser(req),
      action: 'ORDER_CANCELLED',
      description: `${req.user.role} cancelled order #${orderId}. Reason: ${reason}`,
      orderId,
      listingId: order.listing_id,
      metadata: {
        cancelled_by_role: req.user.role,
        reason
      }
    });

    res.json({
      message: 'Order cancelled successfully.',
      order_id: orderId,
      cancelled_by: req.user.role
    });
  } catch (error) {
    if (conn) await conn.rollback();
    next(error);
  } finally {
    if (conn) conn.release();
  }
});


// Farmer: Update Order Status
router.patch('/:id/status', authenticate, allowRoles('farmer'), async (req, res, next) => {
  try {
    const { status } = req.body;

    if (!['accepted', 'rejected', 'completed'].includes(status)) {
      return res.status(400).json({ message: 'Invalid status.' });
    }

    const orderId = Number(req.params.id);

    if (!Number.isInteger(orderId) || orderId <= 0) {
      return res.status(400).json({ message: 'Invalid order ID.' });
    }

    const [orderRows] = await pool.execute(
      `SELECT id, listing_id, status
       FROM orders
       WHERE id=? AND farmer_id=?
         AND status NOT IN ('cancelled', 'completed', 'rejected')`,
      [orderId, req.user.id]
    );

    if (!orderRows.length) {
      return res.status(404).json({
        message: 'Order not found or cannot be updated.'
      });
    }

    const [result] = await pool.execute(
      `UPDATE orders
       SET status=?
       WHERE id=?
         AND farmer_id=?
         AND status NOT IN ('cancelled', 'completed', 'rejected')`,
      [status, orderId, req.user.id]
    );

    if (!result.affectedRows) {
      return res.status(404).json({
        message: 'Order not found or cannot be updated.'
      });
    }

    await logActivity({
      ...logUser(req),
      action: `ORDER_${status.toUpperCase()}`,
      description: `Farmer changed order #${orderId} status to ${status}.`,
      orderId,
      listingId: orderRows[0].listing_id,
      metadata: {
        previous_status: orderRows[0].status,
        new_status: status
      }
    });

    res.json({ message: 'Order status updated.' });
  } catch (error) {
    next(error);
  }
});

export default router;
