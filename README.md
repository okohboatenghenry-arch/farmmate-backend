# FarmMate Backend

A REST API for FarmMate: user accounts, farm records, and notifications,
backed by PostgreSQL. Weather and market prices stay as mock data in the
Flutter app for now — this backend covers auth, records, and notifications.

Plain Node.js + Express + `pg` (no ORM, no native/binary dependencies),
so it installs and runs identically on any host that gives you Node and
a `DATABASE_URL`.

## Stack

- **Express** — HTTP framework
- **pg** — PostgreSQL client (raw parameterized SQL, see `src/db/schema.sql`)
- **bcryptjs** — password hashing (pure JS, no native compilation step)
- **jsonwebtoken** — stateless auth tokens

## Project layout

```
src/
  index.js                    Express app entry point
  config/db.js                 Shared pg connection pool
  db/
    schema.sql                 Table definitions (users, farm_records, notifications)
    migrate.js                 Applies schema.sql — safe to re-run
    seed.js                    Seeds the demo account + sample data — safe to re-run
  middleware/
    auth.js                    Verifies "Authorization: Bearer <token>"
    errorHandler.js            Central error → JSON response mapping
  utils/
    jwt.js, validators.js, asyncHandler.js
  controllers/                 Route logic
  routes/                      Route definitions
```

## Running locally

Prerequisites: Node 18+, a running PostgreSQL instance (local install,
Docker container, or any cloud Postgres — anything that gives you a
connection string works).

```bash
npm install
cp .env.example .env
# edit .env: set DATABASE_URL to your local Postgres, and set JWT_SECRET
# to a random string (a suggested command for that is in .env.example)

npm run migrate   # creates tables
npm run seed       # creates the demo account (demo@farmmate.com / farmmate123)
                    # plus sample farm records and notifications
npm start           # or `npm run dev` for auto-restart on file changes
```

The server starts on `http://localhost:4000` (or whatever `PORT` you set).
Confirm it's up:

```bash
curl http://localhost:4000/health
# {"status":"ok"}
```

## API reference

All request/response bodies are JSON. Authenticated routes expect
`Authorization: Bearer <token>`.

### Auth — `/api/auth`

| Method | Path         | Auth? | Body                              | Notes |
|--------|--------------|-------|------------------------------------|-------|
| POST   | `/register`  | No    | `{ name, email, password }`        | `password` min 6 chars. Returns `{ token, user }`, 201. 409 if email taken. |
| POST   | `/login`     | No    | `{ email, password }`              | Returns `{ token, user }`. 401 on bad credentials. |
| GET    | `/me`        | Yes   | —                                   | Returns `{ user }` for the token's owner. |

`user` shape: `{ id, name, email }`

### Farm records — `/api/records` (all require auth)

| Method | Path   | Body                                                        | Notes |
|--------|--------|--------------------------------------------------------------|-------|
| GET    | `/`    | —                                                              | Returns `{ records: [...] }`, newest `dateRecorded` first. |
| POST   | `/`    | `{ name, type, quantity, unit, notes?, dateRecorded? }`        | `notes` and `dateRecorded` optional (defaults to now). Returns `{ record }`, 201. |
| PUT    | `/:id` | Any subset of the same fields                                  | Partial update — omitted fields keep their current value. |
| DELETE | `/:id` | —                                                              | 204 on success, 404 if not found / not yours. |

`record` shape: `{ id, name, type, quantity, unit, notes, dateRecorded }`
— this matches the Flutter `FarmRecord` model field-for-field.

### Notifications — `/api/notifications` (all require auth)

| Method | Path          | Notes |
|--------|---------------|-------|
| GET    | `/`           | Returns `{ notifications: [...] }`, newest first. |
| PATCH  | `/:id/read`   | Marks one notification read. Returns `{ notification }`. |
| PATCH  | `/read-all`   | Marks all of the user's notifications read. 204. |

`notification` shape: `{ id, kind, title, body, time, read }` where
`kind` is `"weather" | "tip" | "system"` — matches the Flutter
`NotificationItem` model.

## Security notes

- Passwords are hashed with bcrypt (cost factor 10) — never stored or
  logged in plaintext.
- All farm-record and notification queries filter by `user_id` from the
  verified token, so one user can never read or modify another's data,
  even by guessing an ID.
- `JWT_SECRET` must be a long random value in any real deployment —
  the app refuses to start without one set (see `src/utils/jwt.js`).
- Set `DATABASE_SSL=true` if your Postgres host requires SSL (most
  managed cloud Postgres providers do).

## Deploying

This app reads all configuration from environment variables
(`DATABASE_URL`, `DATABASE_SSL`, `JWT_SECRET`, `JWT_EXPIRES_IN`, `PORT`),
which is what makes it portable across hosts. Broadly, any deploy is:
push the code, provide a Postgres database, set those env vars, run
`npm run migrate && npm run seed` once, then start the app with `npm start`.

### Option A — Render or Railway (simplest)

Both offer a managed Postgres add-on and auto-deploy from a GitHub repo.

1. Push this folder to a GitHub repo.
2. Create a new Postgres database on the platform — it gives you a
   `DATABASE_URL` automatically.
3. Create a new Web Service from your repo:
   - Build command: `npm install`
   - Start command: `npm start`
4. Set environment variables: `DATABASE_URL` (from step 2), `JWT_SECRET`
   (generate one), `DATABASE_SSL=true` (both platforms require SSL on
   their managed Postgres).
5. After the first deploy, run the migrate + seed scripts once, either
   via the platform's shell/console feature or by temporarily setting
   the start command to `npm run migrate && npm run seed && npm start`
   for one deploy, then switching it back to `npm start`.

### Option B — Any Docker host (Fly.io, a VPS, etc.)

```bash
docker build -t farmmate-backend .
docker run -p 4000:4000 --env-file .env farmmate-backend
```

Push the image to your host of choice, provide the same env vars, and
run migrate/seed the same way (`docker run --env-file .env farmmate-backend npm run migrate`, then `... npm run seed`).

### Option C — A plain VPS

Install Node 18+ and Postgres, clone the repo, `npm install`, set up
`.env`, run `npm run migrate && npm run seed`, then run `npm start`
under a process manager (`pm2`, `systemd`, etc.) so it restarts on
crash/reboot.

## Wiring this up to the Flutter app

Right now, FarmMate's Flutter app still talks to in-memory mock data
(`AuthData`, `MockData.seedFarmRecords()`, etc.) — this backend is a
drop-in replacement, but the app's networking layer (an `http` client,
token storage, and swapping the mock calls for real HTTP requests)
hasn't been built yet. That's a natural next step once this backend is
deployed somewhere reachable from the app.
