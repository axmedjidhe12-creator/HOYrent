# Frontend

React 19 SPA built with Vite, Redux Toolkit, and shadcn/ui.

**Entry:** `frontend/src/main.jsx`  
**Dev URL:** http://localhost:5173

---

## Project structure

```
frontend/src/
├── main.jsx                 # Mount + initial branding CSS
├── index.css                # Tailwind v4 + design tokens
├── app/
│   ├── AppProviders.jsx     # Redux, theme, router, branding
│   ├── AppRouter.jsx        # Route definitions
│   ├── store.js             # Redux store
│   ├── registerApiSlices.js # Side-effect API imports
│   ├── api/
│   │   ├── apiSlice.js      # RTK Query base
│   │   └── tagTypes.js
│   └── slices/
│       ├── commonSlice.js   # editIds, permission maps
│       └── role/            # Frontend permission string maps
├── config/
│   ├── env.js               # VITE_* variables
│   └── navigation.js        # Sidebar + initialPath
├── features/                # Feature modules (see below)
├── components/
│   ├── ui/                  # shadcn primitives (~60)
│   ├── common/              # PageContainer, DataTable, SchemaForm, ContentPanel
│   ├── layout/AppLayout.jsx
│   ├── app-sidebar.jsx
│   ├── login-form.jsx
│   └── site-header.jsx
├── hooks/
│   ├── usePermissions.js
│   ├── useBranding.js
│   └── use-mobile.js
└── utils/
    ├── permissions.js
    └── encryption.js
```

---

## Running

```bash
cd frontend
npm install
cp .env.example .env
npm run dev
```

### Environment (`frontend/.env`)

| Variable | Description |
|----------|-------------|
| `VITE_API_URL` | Backend base URL (e.g. `http://localhost:4000`) |
| `VITE_ENABLE_ENCRYPTION` | `true` to encrypt login payload |
| `VITE_SECRET_KEY` | AES key (must match backend if encryption on) |

Read via `src/config/env.js`.

---

## Provider tree

```
Redux Provider
  ThemeProvider (next-themes)
    BrandingProvider (CSS variables from Redux)
      BrowserRouter
        ErrorBoundary
          BrandingBootstrap (fetch branding API)
          SessionRefresh (refresh token on load)
          AppRouter
          Toaster
```

---

## Routing (`AppRouter.jsx`)

| Path | Access | Page |
|------|--------|------|
| `/` | Public | Landing (guests and logged-in users) |
| `/auth/login` | Guest only (`RequireGuest`) | Login — redirects if session exists |
| `/dashboard`, `/users/*`, … | Auth + permissions | App layout pages |

### Guards

| Component | Behavior |
|-----------|----------|
| `RequireAuth` | No token → `/auth/login` |
| `RequireGuest` | Has session → `initialPath` or `/dashboard` |
| `PermissionGuard` | Missing permission → redirect + toast |

Each admin route wraps content in `PermissionGuard` with required permission strings.

---

## Feature module pattern

```
features/<name>/
├── api/<name>ApiSlice.js   # RTK Query endpoints
├── components/             # Forms, detail views, wrappers
├── pages/                  # Route-level components
└── store/                  # Optional local slice (e.g. branding)
```

### CRUD convention

| Layer | Files | Pattern |
|-------|-------|---------|
| List | `UsersPage.jsx` | `PageContainer` + `DataTable` |
| Add | `AddUserPage.jsx` → `AddUser.jsx` → `UserForm.jsx` | `SchemaForm` |
| Edit | `EditUserPage.jsx` → `EditUser.jsx` → `UserForm.jsx` | `SchemaForm` + overrides |
| Detail | `UserDetailPage.jsx` → `DetailUser.jsx` | `ContentPanel` |

### Navigation to detail/edit

IDs are stored in Redux + `sessionStorage`, not in the URL:

```js
dispatch(setEditId({ feature: "user", id: user.id }));
navigate("/users/detail");
```

Read with `useSelector(selectEditId("user"))`.

---

## State management

### Redux slices

| Slice | File | Purpose |
|-------|------|---------|
| `auth` | `features/auth/store/authSlice.js` | User + token, `localStorage` key `hoyrent_auth` |
| `branding` | `features/settings/store/brandingSlice.js` | Live branding draft |
| `common` | `app/slices/commonSlice.js` | Sidebar, `editIds`, permission config |
| `api` | RTK Query | Server cache |

### RTK Query

Base API (`apiSlice.js`):

- `fetchBaseQuery` with `credentials: "include"`
- `Authorization: Bearer <token>` from Redux
- Endpoints injected per feature:

```js
export const usersApiSlice = apiSlice.injectEndpoints({
  endpoints: (builder) => ({
    getUsers: builder.query({
      query: () => "/api/users",
      providesTags: ["Users"],
    }),
    deleteUser: builder.mutation({
      query: (body) => ({ url: "/api/users", method: "DELETE", body }),
      invalidatesTags: ["Users"],
    }),
  }),
});
```

Register new slices in `app/registerApiSlices.js`.

**Cache tags:** `Users`, `Roles`, `Permissions`, `Companies`, `Clients`, `Branding`, `Notifications`, `Activities`

---

## UI patterns

### PageContainer

```jsx
<PageContainer variant="full">   {/* lists */}
<PageContainer variant="narrow"> {/* forms, detail */}
```

### DataTable (`components/common/DataTable.jsx`)

- TanStack Table
- Search, pagination, column visibility
- Table / grid view toggle
- Column meta: `gridPrimary`, `gridFull`, `gridHidden`, `gridRole: "actions"`

### SchemaForm (`components/common/SchemaForm.jsx`)

Schema-driven forms with grouped sections:

```js
const schema = {
  first_name: { type: "text", label: "First name", group: 1, required: true },
  role: { type: "select", label: "Role", group: 1, options: [...] },
};
const groups = [{ id: 1, name: "Basic Information" }];
```

Field types: `text`, `email`, `password`, `textarea`, `select`, `radio`, `checkbox`, `switch`, `file`, `custom`.

### ContentPanel (`components/common/ContentPanel.jsx`)

Bordered panel with optional `bg-muted/50` header — matches list table styling (no forced card background).

---

## Branding & theming

### Flow

1. `DEFAULT_BRANDING` in `brandingDefaults.js` (app name default: **HOOYrent**; navy `#1E3A5F` + orange `#F07C22` palette, Inter/Poppins fonts)
2. `main.jsx` applies defaults before React mounts
3. `BrandingBootstrap` loads from API (`/api/branding` or `/api/branding/public`)
4. `BrandingProvider` writes CSS variables on theme change
5. Settings page saves via `PUT /api/branding`

### Hooks

- `useBranding()` — full branding object
- `useAppName()` — `appName` string
- `useAppTagline()` — tagline

### Dark mode

`next-themes` with `class` strategy; toggle in header and landing navbar.

---

## Permissions (frontend)

### Hook

```js
const { canAccess, canAccessAll, isSuperAdmin, permissions } = usePermissions();
```

### Route guard

```jsx
<PermissionGuard permissions={["View Users"]}>
  <UsersPage />
</PermissionGuard>
```

### UI gating

```js
const access = { add: canAccess(["Add Users"]), edit: canAccess(["Edit Users"]) };
// conditionally render buttons / columns
```

### Navigation

`useNavigation()` returns `visibleNav` (permission-filtered) and `initialPath` (first allowed route).

Permission string maps: `app/slices/role/human_resourses.js`, `account_and_settings.js`.

See [Authentication & permissions](authentication-and-permissions.md).

---

## Adding a new feature module

1. **API slice** — `features/items/api/itemsApiSlice.js`, inject endpoints, add tag to `tagTypes.js`
2. **Register** — import in `registerApiSlices.js`
3. **Pages** — list/add/edit/detail following existing CRUD pattern
4. **Router** — add routes in `AppRouter.jsx` with `PermissionGuard`
5. **Navigation** — add item in `config/navigation.js` with `permissions` array
6. **Backend** — model, controller, permissions in migration if needed

---

## shadcn/ui

Config: `frontend/components.json` (style: `base-nova`, JSX, lucide icons).

Add components:

```bash
npx shadcn@latest add <component>
```

Primitives use `@base-ui/react` and live in `src/components/ui/`.

---

## Build & lint

```bash
npm run build    # output: dist/
npm run preview  # serve dist/
npm run lint     # ESLint
```

Path alias: `@` → `src/` (configured in `vite.config.js`).

---

## Related docs

- [Getting started](getting-started.md)
- [Authentication & permissions](authentication-and-permissions.md)
- [Architecture](architecture.md)
