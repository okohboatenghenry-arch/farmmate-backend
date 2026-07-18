const crypto = require('crypto');
const pool = require('../config/db');

function toApiRecord(row) {
  return {
    id: row.id,
    name: row.name,
    type: row.type,
    quantity: Number(row.quantity),
    unit: row.unit,
    notes: row.notes,
    dateRecorded: row.date_recorded,
  };
}

async function list(req, res) {
  const { rows } = await pool.query(
    'SELECT * FROM farm_records WHERE user_id = $1 ORDER BY date_recorded DESC',
    [req.user.id]
  );
  return res.json({ records: rows.map(toApiRecord) });
}

async function create(req, res) {
  const { name, type, quantity, unit, notes, dateRecorded } = req.body || {};

  if (typeof name !== 'string' || name.trim().length === 0) {
    return res.status(400).json({ error: 'Name is required.' });
  }
  if (typeof type !== 'string' || type.trim().length === 0) {
    return res.status(400).json({ error: 'Type is required.' });
  }
  const quantityNum = Number(quantity);
  if (!Number.isFinite(quantityNum) || quantityNum < 0) {
    return res.status(400).json({ error: 'Quantity must be a non-negative number.' });
  }
  if (typeof unit !== 'string' || unit.trim().length === 0) {
    return res.status(400).json({ error: 'Unit is required.' });
  }

  const id = crypto.randomUUID();
  const recordedAt = dateRecorded ? new Date(dateRecorded) : new Date();

  const { rows } = await pool.query(
    `INSERT INTO farm_records (id, user_id, name, type, quantity, unit, notes, date_recorded)
     VALUES ($1, $2, $3, $4, $5, $6, $7, $8) RETURNING *`,
    [id, req.user.id, name.trim(), type.trim(), quantityNum, unit.trim(), notes || '', recordedAt]
  );

  return res.status(201).json({ record: toApiRecord(rows[0]) });
}

async function update(req, res) {
  const { id } = req.params;
  const { name, type, quantity, unit, notes, dateRecorded } = req.body || {};

  const existing = await pool.query(
    'SELECT * FROM farm_records WHERE id = $1 AND user_id = $2',
    [id, req.user.id]
  );
  if (existing.rows.length === 0) {
    return res.status(404).json({ error: 'Record not found.' });
  }

  const current = existing.rows[0];
  const nextQuantity = quantity !== undefined ? Number(quantity) : Number(current.quantity);
  if (!Number.isFinite(nextQuantity) || nextQuantity < 0) {
    return res.status(400).json({ error: 'Quantity must be a non-negative number.' });
  }

  const { rows } = await pool.query(
    `UPDATE farm_records
     SET name = $1, type = $2, quantity = $3, unit = $4, notes = $5, date_recorded = $6, updated_at = now()
     WHERE id = $7 AND user_id = $8
     RETURNING *`,
    [
      name?.trim() || current.name,
      type?.trim() || current.type,
      nextQuantity,
      unit?.trim() || current.unit,
      notes !== undefined ? notes : current.notes,
      dateRecorded ? new Date(dateRecorded) : current.date_recorded,
      id,
      req.user.id,
    ]
  );

  return res.json({ record: toApiRecord(rows[0]) });
}

async function remove(req, res) {
  const { id } = req.params;
  const { rowCount } = await pool.query(
    'DELETE FROM farm_records WHERE id = $1 AND user_id = $2',
    [id, req.user.id]
  );
  if (rowCount === 0) {
    return res.status(404).json({ error: 'Record not found.' });
  }
  return res.status(204).send();
}

module.exports = { list, create, update, remove };
