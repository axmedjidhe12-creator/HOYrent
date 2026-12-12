# Backend

Node.js + Express 5 API with Sequelize ORM and MySQL.

**Entry point:** `backend/server.js`  
**Default port:** `4000` (from `.env`)

---

## Project structure

```
backend/
├── server.js              # App bootstrap, routes, associations, sync endpoints
├── database.js            # Sequelize instance (MySQL)
├── package.json
├── .env                   # Secrets (use .env.example as template)
├── controllers/           # Route handlers
│   ├── auth/              # Login, refresh, logout
│   ├── UserController.js
│   ├── RoleController.js
│   ├── CompanyController.js
│   ├── ClientController.js
│   ├── BrandingController.js
│   └── NotificationController.js
├── models/                # Sequelize models (14 tables)
├── middlewares/
│   ├── verifyJWT.js       # Bearer token validation
│   ├── verifyRoles.js     # Permission string checks
│   ├── tenantScope.js     # req.tenant from JWT
│   ├── credentials.js     # CORS + cookies
│   ├── mobileCredentials.js
│   ├── errorHandler.js
│   └── rateLimiter.js
├── migrations/            # Data migrations (not schema)
├── seeds/                 # Seed orchestration
├── roles/                 # Permission maps for documentation/reference
│   ├── human_resources.js
│   └── account_and_settings.js
├── modules/               # Plugin loader (extension point)
└── utils/
    └── tenantHelpers.js
```

---

## Running the server

```bash
cd backend
npm install
cp .env.example .env
npm run dev    # nodemon
# or
npm start      # node server.js
```

---

## Environment variables

See `backend/.env.example`. Key variables:

| Variable | Required | Description |
|----------|----------|-------------|
| `PORT` | No | HTTP port (default 5000 in code, **4000** in example) |
| `DB_HOST`, `DB_NAME`, `DB_USER`, `DB_PASSWORD` | Yes | MySQL connection |
| `ACCESS_TOKEN_SECRET` | Yes | JWT signing key (access) |
| `REFRESH_TOKEN_SECRET` | Yes | JWT signing key (refresh) |
| `ACCESS_TOKEN_EXPIRES_IN` | No | e.g. `6000s` |
| `REFRESH_TOKEN_EXPIRES_IN` | No | e.g. `100d` |
| `DEFAULT_ADMIN_PASSWORD` | No | Initial admin password (default `admin123`) |
| `EMAIL_AUTH` | No | `true` = login with email or username |
| `ENABLE_ENCRYPTION` | No | AES encrypt API bodies when `true` |
| `SECRET_KEY` | If encryption | Shared key with frontend |
| `RATE_LIMITING` | No | Global rate limit when `"true"` |

---

## Route mounting order

Routes are registered in layers in `server.js`:

### Public (no JWT)

| Method | Path | Purpose |
|--------|------|---------|
| POST | `/sync-database` | Schema sync |
| POST | `/db-alter/sync-migrations` | Data migrations |
| POST | `/sync-and-migration` | Sync + seeds |
| POST | `/db-alter/sync-seed` | Seeds only |
| GET | `/uploads/common/:filename` | Static files |
| GET | `/uploads/users/profile/:filename` | Profile images |
| POST | `/api/auth/*` | Login, register, password reset |
| POST | `/api/user/token/reqtoken` | Refresh access token |
| GET | `/api/branding/public` | Public branding (login/landing) |

### Protected (JWT + tenant scope)

Applied after `verifyJWT` and `tenantScope`:

| Prefix | Controller | Notes |
|--------|------------|-------|
| `DELETE /api/user/logout` | LogoutController | Clears refresh token |
| `/api/users` | UserController | CRUD + profile |
| `/api/roles` | RoleController | CRUD + grouped permissions |
| `/api/companies` | CompanyController | Tenant-scoped companies |
| `/api/clients` | ClientController | Super-admin client management |
| `/api/branding` | BrandingController | GET/PUT per-tenant branding |
| `/api/notifications` | NotificationController | User notifications |

---

## Controllers pattern

Controllers export an Express `Router`:

```js
const express = require('express');
const route = express.Router();
const verifyRoles = require('../middlewares/verifyRoles');

route.get('/', verifyRoles(['View Users']), async (req, res) => {
  // filter by req.tenant.clientId when not super admin
});

module.exports = route;
```

Permission middleware reads `req.user.permissions` from the JWT payload.

---

## Multi-tenancy

### Hierarchy

```
Client (record_client_id)
  └── Company (record_company_id)
        └── Users, Roles, Branding, …
```

### `tenantScope` middleware

Sets on each authenticated request:

```js
req.tenant = {
  clientId: req.user.client,
  companyId: req.user.company,
  isSuperAdmin: permissions.includes('Manage Clients'),
};
```

- **Super admin** (`Manage Clients`): can see all clients/companies
- **Regular users**: queries filtered by `record_client_id` / `record_company_id`

JWT payload includes `client` and `company` IDs at login.

---

## Models & associations

All associations are wired in `server.js` (User ↔ Role, Role ↔ Permission, Client ↔ Company, etc.).

### Key model fields

**User**

- `username`, `email`, `password` (bcrypt)
- `role_id`, `record_client_id`, `record_company_id`
- `confirmed`, `active`

**Role**

- `role`, `plural`, `color`, `parent` (hierarchy)
- `system`, `record_client_id`

**BrandingSettings**

- `record_client_id` (unique per client)
- `settings_json` — full branding object (matches frontend `DEFAULT_BRANDING` shape)

See [Database & migrations](database-and-migrations.md) for the full model table.

---

## Authentication (summary)

Detailed flow: [Authentication & permissions](authentication-and-permissions.md).

- **Login:** `POST /api/auth/login` → access token (JSON) + refresh token (httpOnly cookie `rt`)
- **Refresh:** `POST /api/user/token/reqtoken`
- **Logout:** `DELETE /api/user/logout` (requires Bearer token)

Access token payload:

```json
{
  "id": 1,
  "role": "Super Admin",
  "permissions": ["View Users", "..."],
  "client": 1,
  "company": 1
}
```

---

## Optional request encryption

When `ENABLE_ENCRYPTION=true`:

- Request body: `{ "data": "<aes-encrypted-json>" }`
- Response body is encrypted the same way
- Exempt routes: login, logout, token refresh, public branding

Frontend must set `VITE_ENABLE_ENCRYPTION=true` and matching `VITE_SECRET_KEY`.

---

## Extending the API

### Add a new resource

1. Create model in `models/`
2. Sync: `POST /sync-database` with `{ "model": "YourModel" }`
3. Create `controllers/YourController.js` with `verifyRoles` checks
4. Mount in `server.js` after JWT middleware
5. Add frontend RTK Query slice in `features/yourfeature/api/`

### Plugin modules

`modules/index.js` scans `modules/*.js` for `assignRoutes(app)`. Use for large optional features without editing `server.js` repeatedly.

---

## npm scripts

| Script | Action |
|--------|--------|
| `npm run dev` | Nodemon |
| `npm start` | Production |
| `npm run migrate` | Run `migrations/` |
| `npm run seed` | Run `seeds/` |

---

## Logs & uploads

- Error log: `backend/logs/errLog.txt`
- Uploads: `backend/files/` (served under `/uploads/...`)
- Temp uploads: `backend/files/uploads/temp`

---

## CORS

Allowed origins (in `server.js`): `http://localhost:5173` and a configured LAN IP. Update for your deployment domain.

Credentials (cookies) enabled for allowed origins.
