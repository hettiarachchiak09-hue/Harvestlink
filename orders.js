import { Router } from 'express';
import pool from '../db.js';
import { authenticate, allowRoles } from '../middleware/auth.js';
const router = Router();

router.post('/', authenticate, allowRoles('buyer'), async (req,res,next) => {
  const conn = await pool.getConnection();
  try {
    const listingId = Number(req.body.listing_id), qty = Number(req.body.quantity_kg);
    if (!listingId || !(qty > 0)) return res.status(400).json({message:'Choose a listing and valid quantity.'});
    await conn.beginTransaction();
    const [rows] = await conn.execute('SELECT * FROM listings WHERE id=? AND status=? FOR UPDATE',[listingId,'available']);
    if (!rows.length) { await conn.rollback(); return res.status(404).json({message:'Listing is unavailable.'}); }
    const l = rows[0];
    if (Number(l.farmer_id) === Number(req.user.id)) { await conn.rollback(); return res.status(400).json({message:'You cannot order your own listing.'}); }
    if (qty > Number(l.quantity_kg)) { await conn.rollback(); return res.status(400).json({message:'Requested quantity exceeds available stock.'}); }
    const total = qty * Number(l.price_per_kg);
    const [r] = await conn.execute(
      'INSERT INTO orders (listing_id,buyer_id,farmer_id,quantity_kg,unit_price,total_price) VALUES (?,?,?,?,?,?)',
      [listingId,req.user.id,l.farmer_id,qty,l.price_per_kg,total]
    );
    await conn.execute('UPDATE listings SET quantity_kg=quantity_kg-? WHERE id=?',[qty,listingId]);
    await conn.execute("UPDATE listings SET status='sold_out' WHERE id=? AND quantity_kg<=0",[listingId]);
    await conn.commit();
    res.status(201).json({order_id:r.insertId,total_price:total,message:'Order placed.'});
  } catch(e) { await conn.rollback(); next(e); }
  finally { conn.release(); }
});

router.get('/mine', authenticate, async (req,res,next) => {
  try {
    const col = req.user.role === 'farmer' ? 'o.farmer_id' : 'o.buyer_id';
    const [rows] = await pool.execute(
      `SELECT o.*, l.title AS listing_title, b.name AS buyer_name, f.name AS farmer_name
       FROM orders o JOIN listings l ON l.id=o.listing_id
       JOIN users b ON b.id=o.buyer_id JOIN users f ON f.id=o.farmer_id
       WHERE ${col}=? ORDER BY o.created_at DESC`, [req.user.id]);
    res.json({orders:rows});
  } catch(e) { next(e); }
});

router.patch('/:id/status', authenticate, allowRoles('farmer'), async (req,res,next) => {
  try {
    const {status} = req.body;
    if (!['accepted','rejected','completed'].includes(status)) return res.status(400).json({message:'Invalid status.'});
    const [r] = await pool.execute('UPDATE orders SET status=? WHERE id=? AND farmer_id=?',[status,req.params.id,req.user.id]);
    if (!r.affectedRows) return res.status(404).json({message:'Order not found.'});
    res.json({message:'Order status updated.'});
  } catch(e) { next(e); }
});
export default router;
