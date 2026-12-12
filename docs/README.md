# Documentation

Technical documentation for the CodeBase SaaS template.

## Guides

1. **[Getting started](getting-started.md)** — Install, configure, and run backend + frontend for the first time.

2. **[Database & migrations](database-and-migrations.md)** — How schema sync works, data migrations, seeds, and common operations (add a model, run migrations, reset data).

3. **[Backend](backend.md)** — Project structure, API routes, controllers, models, middleware, multi-tenancy, and environment variables.

4. **[Frontend](frontend.md)** — App architecture, feature modules, routing, Redux/RTK Query, UI components, branding, and page patterns.

5. **[Authentication & permissions](authentication-and-permissions.md)** — Login, tokens, session refresh, route guards, and the permission system on both sides.

6. **[Architecture](architecture.md)** — High-level diagrams, tenant model, and end-to-end request flows.

7. **[HR module](hr-module.md)** — Setup, data model, permissions, features, test results and limitations.

8. **[HR architecture assessment](hr-architecture-assessment.md)** — State of the platform before the HR module and the design chosen.

## Who this is for

- Developers onboarding to the codebase
- Teams extending the template with new modules
- Anyone setting up local/staging environments

## Conventions in this repo

| Topic | Convention |
|-------|------------|
| Schema changes | Sequelize `sync({ alter: true })` via HTTP or seeds — not sequelize-cli migrations |
| Seed / reference data | Files in `backend/migrations/` (numbered `001-`, `002-`, …) |
| Frontend features | `frontend/src/features/<name>/` with `api/`, `components/`, `pages/` |
| Permissions | String constants (e.g. `"View Users"`) checked on API and in UI |
| Branding | Stored per client in `BrandingSettings`, applied as CSS variables |
