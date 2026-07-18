const crypto = require('crypto');
const bcrypt = require('bcryptjs');
const pool = require('../config/db');
const { signToken } = require('../utils/jwt');
const { isValidEmail, isValidPassword } = require('../utils/validators');

function toPublicUser(row) {
  return { id: row.id, name: row.name, email: row.email };
}

async function register(req, res) {
  const { name, email, password } = req.body || {};

  if (typeof name !== 'string' || name.trim().length === 0) {
    return res.status(400).json({ error: 'Name is required.' });
  }
  if (!isValidEmail(email)) {
    return res.status(400).json({ error: 'A valid email is required.' });
  }
  if (!isValidPassword(password)) {
    return res.status(400).json({ error: 'Password must be at least 6 characters.' });
  }

  const normalizedEmail = email.trim().toLowerCase();

  const existing = await pool.query('SELECT id FROM users WHERE email = $1', [normalizedEmail]);
  if (existing.rows.length > 0) {
    return res.status(409).json({ error: 'An account with that email already exists.' });
  }

  const passwordHash = await bcrypt.hash(password, 10);
  const id = crypto.randomUUID();

  const { rows } = await pool.query(
    'INSERT INTO users (id, name, email, password_hash) VALUES ($1, $2, $3, $4) RETURNING id, name, email',
    [id, name.trim(), normalizedEmail, passwordHash]
  );

  const user = toPublicUser(rows[0]);
  const token = signToken({ sub: user.id, email: user.email, name: user.name });

  return res.status(201).json({ token, user });
}

async function login(req, res) {
  const { email, password } = req.body || {};

  if (!isValidEmail(email) || typeof password !== 'string' || password.length === 0) {
    return res.status(400).json({ error: 'Email and password are required.' });
  }

  const normalizedEmail = email.trim().toLowerCase();

  const { rows } = await pool.query(
    'SELECT id, name, email, password_hash FROM users WHERE email = $1',
    [normalizedEmail]
  );

  if (rows.length === 0) {
    return res.status(401).json({ error: 'Invalid email or password.' });
  }

  const matches = await bcrypt.compare(password, rows[0].password_hash);
  if (!matches) {
    return res.status(401).json({ error: 'Invalid email or password.' });
  }

  const user = toPublicUser(rows[0]);
  const token = signToken({ sub: user.id, email: user.email, name: user.name });

  return res.json({ token, user });
}

async function me(req, res) {
  // req.user was set by the requireAuth middleware.
  const { rows } = await pool.query('SELECT id, name, email FROM users WHERE id = $1', [req.user.id]);
  if (rows.length === 0) {
    return res.status(404).json({ error: 'User not found.' });
  }
  return res.json({ user: toPublicUser(rows[0]) });
}

module.exports = { register, login, me };
