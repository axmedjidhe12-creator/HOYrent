# Getting started

Step-by-step setup for local development.

## Prerequisites

- **Node.js** 18 or newer
- **MySQL** 8+ (or compatible MariaDB)
- **npm** (comes with Node)

## 1. Clone and install

```bash
cd backend && npm install
cd ../frontend && npm install
```

## 2. MySQL database

Create an empty database:

```sql
CREATE DATABASE HoyRent CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
```

Use any name you prefer; it must match `DB_NAME` in the backend `.env`.

## 3. Backend environment

```bash
cd backend
cp .env.example .env
```

Edit `.env` with your MySQL credentials and JWT secrets. Minimum required:

```env
PORT=4000
DB_HOST=localhost
DB_NAME=HoyRent
DB_USER=root
DB_PASSWORD=your_password
ACCESS_TOKEN_SECRET=change_me_access
REFRESH_TOKEN_SECRET=change_me_refresh
DEFAULT_ADMIN_PASSWORD=admin123
```

Start the API:

```bash
npm run dev
```

Server listens on `http://localhost:4000` (or `PORT` from `.env`).

## 4. Initialize database (first time only)

With the backend running, sync tables and seed default data:

```bash
curl -X POST http://localhost:4000/sync-and-migration \
  -H "Content-Type: application/json" \
  -d '{"type": "alter"}'
```

This will:

1. Create/update all tables from Sequelize models (`alter: true`)
2. Run seed scripts (admin user, roles, permissions, default client/company)

See [Database & migrations](database-and-migrations.md) for other sync options.

## 5. Frontend environment

```bash
cd frontend
cp .env.example .env
```

Set the API URL to match your backend port:

```env
VITE_API_URL=http://localhost:4000
VITE_ENABLE_ENCRYPTION=false
VITE_SECRET_KEY=
```

Start the dev server:

```bash
npm run dev
```

App runs at **http://localhost:5173**.

## 6. Log in

| | |
|---|---|
| URL | http://localhost:5173/auth/login |
| Username | `admin` |
| Password | `admin123` (unless you changed `DEFAULT_ADMIN_PASSWORD`) |

After login you are redirected to the first page your role can access (usually Dashboard or Users).

## 7. Verify branding (optional)

1. Go to **Settings → General** (`/settings/general`)
2. Change app name, colors, or fonts
3. Click **Save** — changes persist in the database and apply across the app

## Common issues

### `ECONNREFUSED` on API calls

- Backend not running, or `VITE_API_URL` points to the wrong port (backend uses **4000** in this project, not 5000).

### Login fails / empty users list

- Run `/sync-and-migration` or `/db-alter/sync-migrations` after schema sync.
- Confirm MySQL credentials in `backend/.env`.

### CORS errors

- Backend allows `http://localhost:5173` by default in `server.js`. Add your LAN IP if testing from another device.

### Permission denied on pages

- User role may lack the required permission string. Super Admin (id 1) has full access after default migrations.

## npm scripts reference

### Backend (`backend/package.json`)

| Script | Command |
|--------|---------|
| `npm run dev` | Start with nodemon |
| `npm start` | Production start |
| `npm run migrate` | Run data migrations only (CLI) |
| `npm run seed` | Run all seed files (CLI) |

### Frontend (`frontend/package.json`)

| Script | Command |
|--------|---------|
| `npm run dev` | Vite dev server |
| `npm run build` | Production build → `dist/` |
| `npm run preview` | Preview production build |
| `npm run lint` | ESLint |

## Next steps

- [Database & migrations](database-and-migrations.md) — add models, run migrations
- [Backend](backend.md) — API and controllers
- [Frontend](frontend.md) — add a new feature module
- [Auth & permissions](authentication-and-permissions.md) — guards and roles
