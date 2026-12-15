# Database & migrations

This project uses **two separate concepts** for the database:

| Concept | Purpose | Mechanism |
|---------|---------|-----------|
| **Schema sync** | Create/alter tables to match Sequelize models | `db.sync({ alter: true })` |
| **Data migrations** | Insert/update reference data (roles, permissions, admin) | Files in `backend/migrations/` |

There are **no** traditional Sequelize CLI schema migration files (no `YYYYMMDDHHMMSS-create-users.js`). Schema is driven by model definitions.

---

## Schema sync

### How it works

1. Models live in `backend/models/*.js`
2. Associations are defined in `backend/server.js`
3. `sync({ alter: true })` compares models to MySQL tables and applies column/index changes

### HTTP endpoints (development)

These routes are **public** (no JWT). Use only in dev/staging.

#### Sync entire database

```bash
curl -X POST http://localhost:4000/sync-database \
  -H "Content-Type: application/json" \
  -d '{"type": "alter"}'
```

#### Sync a single model

```bash
curl -X POST http://localhost:4000/sync-database \
  -H "Content-Type: application/json" \
  -d '{"model": "BrandingSettings", "type": "alter"}'
```

#### Sync multiple models

```bash
curl -X POST http://localhost:4000/sync-database \
  -H "Content-Type: application/json" \
  -d '{"models": ["User", "Role"], "type": "alter"}'
```

#### Sync all model files (batched)

```bash
curl -X POST http://localhost:4000/sync-database \
  -H "Content-Type: application/json" \
  -d '{"onlyModels": true, "start": 0, "max": 15, "type": "alter"}'
```

#### Full sync + seeds (recommended first-time setup)

```bash
curl -X POST http://localhost:4000/sync-and-migration \
  -H "Content-Type: application/json" \
  -d '{"type": "alter"}'
```

Runs: `db.sync` → `seeds/` (which includes default admin + migrations).

### Request body options (`/sync-database`)

| Field | Type | Description |
|-------|------|-------------|
| `type` | string | Sequelize sync mode; default `"alter"`. Use `"force"` only if you intend to drop tables (destructive). |
| `model` | string | Single model filename without `.js` (e.g. `"User"`) |
| `models` | string[] | Array of model names |
| `onlyModels` | boolean | Iterate all files in `models/` |
| `start` / `max` | number | Pagination when `onlyModels` is true |
| `startIndex` / `endIndex` | number | Alternative slice range |

### CLI alternatives

```bash
cd backend
npm run seed      # runs seeds/default.js → sync + migrations
npm run migrate   # data migrations only
```

---

## Data migrations

### Location

```
backend/migrations/
├── index.js                 # Runner (loads all *.js in order)
├── 001-system-roles.js      # Admin user, Client, Company, Super Admin role
├── 002-main-permissions.js  # Permission categories, permissions, role links
├── 003-state-permissions.js # Placeholder for state-specific permissions
└── 004-default-data.js    # Placeholder for extra default data
```

### Runner (`migrations/index.js`)

- Reads every `.js` file except `index.js`
- Sorts alphabetically (`001-`, `002-`, …)
- Calls each exported async function in sequence

### Run data migrations only

**HTTP:**

```bash
curl -X POST http://localhost:4000/db-alter/sync-migrations
```

**CLI:**

```bash
cd backend
npm run migrate
```

### What gets seeded (001 + 002)

**`001-system-roles.js`**

- User `admin` (id 1)
- Client "HooyRent Platform" (id 1)
- Company "HooyRent" (id 1)
- Roles: Super Admin, HR Manager
- Default device record for admin

**`002-main-permissions.js`**

- Permission categories (General Settings, Main System, …)
- Permissions: `View Users`, `Add Users`, `Edit Role`, `Preferences`, `Manage Clients`, etc.
- Links permissions to Super Admin and HR Manager roles

Default admin password: `process.env.DEFAULT_ADMIN_PASSWORD` or `admin123`.

---

## Adding a new model

### 1. Create the model file

```js
// backend/models/Example.js
const { DataTypes } = require('sequelize');
const db = require('../database');

const Example = db.define('Example', {
  id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
  name: { type: DataTypes.STRING, allowNull: false },
  record_client_id: { type: DataTypes.INTEGER },
  record_company_id: { type: DataTypes.INTEGER },
}, {
  tableName: 'examples',
  timestamps: true,
});

module.exports = Example;
```

### 2. Register associations (if needed)

In `backend/server.js`, add `belongsTo` / `hasMany` with other models.

### 3. Sync the table

```bash
curl -X POST http://localhost:4000/sync-database \
  -H "Content-Type: application/json" \
  -d '{"model": "Example", "type": "alter"}'
```

### 4. (Optional) Add a data migration

```js
// backend/migrations/005-example-defaults.js
const Example = require('../models/Example');

module.exports = async () => {
  await Example.upsert({ id: 1, name: 'Default', record_client_id: 1 });
};
```

Run: `npm run migrate` or `POST /db-alter/sync-migrations`.

---

## Adding a new data migration file

1. Create `backend/migrations/00X-descriptive-name.js`
2. Export an async function:

```js
module.exports = async () => {
  // use Model.upsert, bulkCreate, findOrCreate, etc.
};
```

3. Run migrations (safe to re-run if you use `upsert` / idempotent logic)

**Naming:** Use numeric prefixes so sort order is predictable (`005-`, `006-`, …).

---

## Seeds

```
backend/seeds/
├── index.js      # Runs every file except index.js
└── default.js    # db.sync({ alter: true }) + runMigrations()
```

| Endpoint / command | Behavior |
|--------------------|----------|
| `POST /sync-and-migration` | Full sync + all seeds |
| `POST /db-alter/sync-seed` | Seeds only |
| `npm run seed` | CLI: all seed files |

---

## Models reference

| Model | Table | Purpose |
|-------|-------|---------|
| User | users | Accounts, auth, profile |
| Client | clients | Top-level tenant |
| Company | companies | Business unit under client |
| Role | roles | Named roles (system or tenant-scoped) |
| Permission | permissions | Granular permission strings |
| PermissionCategory | permission_categories | Groups permissions in UI |
| RolePermission | role_permissions | Role ↔ permission |
| UserPermission | user_permissions | Direct user grants |
| Employee | employees | HR records (model exists; API TBD) |
| Device | devices | Known devices per user |
| UserUpload | user_uploads | File metadata |
| BrandingSettings | branding_settings | Per-client UI branding JSON |
| Activity | activities | Audit log |
| Notification | notifications | In-app notifications |

Tenant columns on most business tables:

- `record_client_id` — scopes to client
- `record_company_id` — scopes to company

---

## Production considerations

1. **Do not expose** `/sync-database`, `/sync-and-migration`, or `/db-alter/*` in production without authentication or network restrictions.
2. **`alter: true`** can be risky on large live databases; plan schema changes carefully.
3. **`force: true`** drops and recreates tables — never use on production data.
4. Prefer idempotent migrations (`upsert`, `findOrCreate`) so re-runs are safe.
5. Back up MySQL before major sync operations.

---

## Troubleshooting

| Problem | Fix |
|---------|-----|
| Table doesn't exist | Run `/sync-database` with `type: "alter"` |
| No admin user | Run `/db-alter/sync-migrations` or `/sync-and-migration` |
| Column missing after model change | Sync that model with `alter` |
| FK errors during sync | `/sync-and-migration` disables FK checks temporarily |
| Permission list empty | Re-run `002-main-permissions.js` via migrate |
