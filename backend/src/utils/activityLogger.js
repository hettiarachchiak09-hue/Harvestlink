import pool from '../db.js';

export async function logActivity({
  actorUserId = null,
  actorName = 'Unknown',
  actorRole = 'unknown',
  action,
  description,
  orderId = null,
  listingId = null,
  metadata = null
}) {
  try {
    await pool.query(
      `INSERT INTO activity_logs
       (actor_user_id, actor_name, actor_role, action,
        description, order_id, listing_id, metadata)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        actorUserId,
        actorName,
        actorRole,
        action,
        description,
        orderId,
        listingId,
        metadata ? JSON.stringify(metadata) : null
      ]
    );
  } catch (error) {
    console.error('Activity Log Error:', error);
  }
}
