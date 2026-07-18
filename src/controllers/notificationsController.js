const pool = require('../config/db');

function toApiNotification(row) {
  return {
    id: row.id,
    kind: row.kind,
    title: row.title,
    body: row.body,
    time: row.time,
    read: row.read,
  };
}

async function list(req, res) {
  const { rows } = await pool.query(
    'SELECT * FROM notifications WHERE user_id = $1 ORDER BY time DESC',
    [req.user.id]
  );
  return res.json({ notifications: rows.map(toApiNotification) });
}

async function markRead(req, res) {
  const { id } = req.params;
  const { rows } = await pool.query(
    'UPDATE notifications SET read = true WHERE id = $1 AND user_id = $2 RETURNING *',
    [id, req.user.id]
  );
  if (rows.length === 0) {
    return res.status(404).json({ error: 'Notification not found.' });
  }
  return res.json({ notification: toApiNotification(rows[0]) });
}

async function markAllRead(req, res) {
  await pool.query('UPDATE notifications SET read = true WHERE user_id = $1', [req.user.id]);
  return res.status(204).send();
}

module.exports = { list, markRead, markAllRead };
