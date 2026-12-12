# Frontend

React SPA for HOOYrent: public landing site, auth, and the admin/landlord/tenant dashboard.

## Quick start

```bash
npm install
cp .env.example .env
# Set VITE_API_URL=http://localhost:4000
npm run dev
```

Open http://localhost:5173

## Scripts

| Script | Description |
|--------|-------------|
| `npm run dev` | Vite dev server |
| `npm run build` | Production build |
| `npm run preview` | Preview production build |
| `npm run lint` | ESLint |

## Stack

React 19 · Vite · Redux Toolkit · RTK Query · React Router · Tailwind CSS v4 · shadcn/ui

## Documentation

Full technical docs: [../docs/README.md](../docs/README.md)

- [Getting started](../docs/getting-started.md)
- [Frontend guide](../docs/frontend.md)
- [Authentication & permissions](../docs/authentication-and-permissions.md)
- [Architecture](../docs/architecture.md)

## Key paths

| Path | Purpose |
|------|---------|
| `src/app/AppRouter.jsx` | Routes |
| `src/features/` | Feature modules |
| `src/components/common/` | DataTable, SchemaForm, PageContainer |
| `src/config/navigation.js` | Sidebar navigation |
