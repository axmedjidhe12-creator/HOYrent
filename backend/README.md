# Backend API

Express 5 + Sequelize + MySQL API for HOOYrent, the verified home-rental platform.

## Quick start

```bash
npm install
cp .env.example .env
# Edit .env with MySQL credentials
npm run dev
```

Initialize database (with server running):

```bash
curl -X POST http://localhost:4000/sync-and-migration \
  -H "Content-Type: application/json" \
  -d '{"type": "alter"}'
```

Default admin: `admin` / `admin123`

## Scripts

| Script | Description |
|--------|-------------|
| `npm run dev` | Start with nodemon |
| `npm start` | Production start |
| `npm run migrate` | Run data migrations |
| `npm run seed` | Run seed files |

## Documentation

Full technical docs: [../docs/README.md](../docs/README.md)

- [Getting started](../docs/getting-started.md)
- [Database & migrations](../docs/database-and-migrations.md)
- [Backend guide](../docs/backend.md)
- [Authentication & permissions](../docs/authentication-and-permissions.md)

## Entry point

`server.js` — not `app.js` (stub only).
