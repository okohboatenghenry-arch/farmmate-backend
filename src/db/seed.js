// Seeds the demo account (demo@farmmate.com / farmmate123) plus sample
// farm records and notifications, so the app's existing "log in with
// the demo account" flow keeps working against a real backend instead
// of the old in-memory mock. Safe to re-run — it upserts the demo user
// and only inserts sample records/notifications if that user has none.
require('dotenv').config();
const crypto = require('crypto');
const bcrypt = require('bcryptjs');
const { Pool } = require('pg');

const DEMO_EMAIL = 'demo@farmmate.com';
const DEMO_PASSWORD = 'farmmate123';
const DEMO_NAME = 'Henry';

async function seed() {
  const pool = new Pool({
    connectionString: process.env.DATABASE_URL,
    ssl: process.env.DATABASE_SSL === 'true' ? { rejectUnauthorized: false } : false,
  });

  try {
    const passwordHash = await bcrypt.hash(DEMO_PASSWORD, 10);

    const existing = await pool.query('SELECT id FROM users WHERE email = $1', [DEMO_EMAIL]);
    let userId;

    if (existing.rows.length > 0) {
      userId = existing.rows[0].id;
      console.log('Demo user already exists, reusing id', userId);
    } else {
      userId = crypto.randomUUID();
      await pool.query(
        'INSERT INTO users (id, name, email, password_hash) VALUES ($1, $2, $3, $4)',
        [userId, DEMO_NAME, DEMO_EMAIL, passwordHash]
      );
      console.log('Created demo user', userId);
    }

    const { rows: recordRows } = await pool.query(
      'SELECT COUNT(*)::int AS count FROM farm_records WHERE user_id = $1',
      [userId]
    );

    if (recordRows[0].count === 0) {
      const now = new Date();
      const daysAgo = (n) => new Date(now.getTime() - n * 86400000);

      const records = [
        { name: 'Maize', type: 'Crop', quantity: 2.5, unit: 'acres', notes: 'Planted after early rains, using improved seed variety.', dateRecorded: daysAgo(20) },
        { name: 'Cassava', type: 'Crop', quantity: 1.0, unit: 'acres', notes: 'Intercropped with plantain.', dateRecorded: daysAgo(45) },
        { name: 'Poultry (Layers)', type: 'Livestock', quantity: 40, unit: 'birds', notes: 'Vaccinated last week.', dateRecorded: daysAgo(10) },
      ];

      for (const r of records) {
        await pool.query(
          `INSERT INTO farm_records (id, user_id, name, type, quantity, unit, notes, date_recorded)
           VALUES ($1, $2, $3, $4, $5, $6, $7, $8)`,
          [crypto.randomUUID(), userId, r.name, r.type, r.quantity, r.unit, r.notes, r.dateRecorded]
        );
      }
      console.log(`Seeded ${records.length} farm records for demo user.`);
    } else {
      console.log('Demo user already has farm records, skipping.');
    }

    const { rows: notifRows } = await pool.query(
      'SELECT COUNT(*)::int AS count FROM notifications WHERE user_id = $1',
      [userId]
    );

    if (notifRows[0].count === 0) {
      const now = new Date();
      const hoursAgo = (n) => new Date(now.getTime() - n * 3600000);

      const notifications = [
        { kind: 'weather', title: 'Heavy Rain Expected', body: 'Significant rainfall in the next 24 hours. Delay spraying.', time: hoursAgo(40 / 60 * 60), read: false },
        { kind: 'tip', title: 'New tip: Watch for fall armyworm', body: 'Inspect leaves weekly for small holes and larvae.', time: hoursAgo(5), read: false },
        { kind: 'system', title: 'Backup complete', body: 'Your farm records were saved.', time: hoursAgo(20), read: true },
        { kind: 'weather', title: 'Good Planting Window', body: 'Soil moisture looks favorable for planting maize this week.', time: hoursAgo(27), read: true },
      ];

      for (const n of notifications) {
        await pool.query(
          `INSERT INTO notifications (id, user_id, kind, title, body, time, read)
           VALUES ($1, $2, $3, $4, $5, $6, $7)`,
          [crypto.randomUUID(), userId, n.kind, n.title, n.body, n.time, n.read]
        );
      }
      console.log(`Seeded ${notifications.length} notifications for demo user.`);
    } else {
      console.log('Demo user already has notifications, skipping.');
    }

    console.log('Seed complete.');
  } finally {
    await pool.end();
  }
}

seed().catch((err) => {
  console.error('Seed failed:', err);
  process.exit(1);
});
