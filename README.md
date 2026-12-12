# HOOYrent — Verified Home Rentals

HOOYrent ("hooy" means *home* in Somali) is a rental marketplace for East Africa: landlords and properties are verified by admins, tenants join a transparent rental queue, and landlords pay through subscription plans.

It is built on a full-stack SaaS starter with multi-tenant backend, role-based access control, database-backed branding, and a React admin UI.

| Layer | Stack |
|-------|--------|
| **Frontend** | React 19, Vite, Redux Toolkit, RTK Query, React Router, Tailwind CSS v4, shadcn/ui |
| **Backend** | Node.js, Express 5, Sequelize, MySQL |
| **Auth** | JWT access tokens + httpOnly refresh cookies |

## Repository layout

```
├── backend/          # Express API, Sequelize models, migrations, seeds
├── frontend/         # React SPA
└── docs/             # Technical documentation
```

## Quick start

### Prerequisites

- Node.js 18+
- MySQL 8+
- npm

### 1. Database

Create a MySQL database (name must match `DB_NAME` in backend `.env`):

```sql
CREATE DATABASE HoyRent CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
```

### 2. Backend

```bash
cd backend
cp .env.example .env    # edit DB credentials and secrets
npm install
npm run dev
```

With the server running (default **port 4000**), initialize schema and seed data:

```bash
curl -X POST http://localhost:4000/sync-and-migration \
  -H "Content-Type: application/json" \
  -d '{"type": "alter"}'
```

### 3. Frontend

```bash
cd frontend
cp .env.example .env    # set VITE_API_URL=http://localhost:4000
npm install
npm run dev
```

Open [http://localhost:5173](http://localhost:5173).

### Default admin (after seed)

| Field | Value |
|-------|--------|
| Username | `admin` |
| Password | `admin123` (or `DEFAULT_ADMIN_PASSWORD` in `.env`) |

## Documentation

| Guide | Description |
|-------|-------------|
| [Getting started](docs/getting-started.md) | Full setup, env vars, first run |
| [Database & migrations](docs/database-and-migrations.md) | Schema sync, data migrations, seeds |
| [Backend](docs/backend.md) | API, models, middleware, tenancy |
| [Frontend](docs/frontend.md) | Routing, state, UI patterns, features |
| [Auth & permissions](docs/authentication-and-permissions.md) | JWT flow, guards, permission strings |
| [Architecture](docs/architecture.md) | System overview and request flow |

## Development URLs

| Service | URL |
|---------|-----|
| Frontend | http://localhost:5173 |
| Backend API | http://localhost:4000 |
| Landing | http://localhost:5173/ |
| Login | http://localhost:5173/auth/login |

## Security note

Database sync endpoints (`/sync-database`, `/sync-and-migration`, etc.) are **unauthenticated** and intended for **development only**. Disable or protect them before production deployment.
