# HooyRent — Architecture assessment for the HR module (Phase 1)

Date: 12 December 2026. Basis: the Business Overview of 12 December 2026 and the repository as of the initial commit.

---

## 1. The platform

HooyRent is a rental marketplace built on two promises: only genuine homes and landlords are shown, and applicants are served in a visible first-come queue. Income comes from landlord subscriptions.

| Users | Responsibilities |
|---|---|
| Tenant | Browse verified homes, join queues, follow requests |
| Landlord | Verify identity, subscribe, list properties, review applicants |
| Inspector | Verify landlords and properties, manage queues |
| Super Admin | Everything, including users, roles, plans, companies, clients, branding |
| HR Manager | Internal organisation administration and employee-related access |

**Journeys.** Tenant: browse → register → join a queue (at most 5, each expires after 72 hours) → accepted, rejected, cancelled or expired. Landlord: register → submit documents → staff verify → subscribe → add property → staff verify → public listing.

**Modules.** Public site, accounts, landlord verification, subscriptions and billing, properties, browse, rental requests, queue, rental admin, dashboard, notifications, profile, users, roles, companies, clients, branding.

HR is an internal capability. It has no part in the tenant or landlord journeys.

## 2. Current application architecture

| Layer | Technology |
|---|---|
| Frontend | React 19, Vite, React Router, Redux Toolkit / RTK Query, Tailwind, shadcn-style components on Base UI, Recharts |
| Backend | Express 5, Sequelize 6, MySQL |
| Auth | JWT access token plus refresh cookie; bcrypt passwords |

- `backend/server.js` registers public routes, then `verifyJWT`, then `tenantScope`, then protected routes and modules.
- There is no service layer by default: controllers query models directly, with shared helpers in `utils/`.
- The frontend is organised by feature (`src/features/<name>/{api,components,pages}`), with one `apiSlice` that features extend.

## 3. Module integration patterns

| Concern | Convention |
|---|---|
| Backend module | `backend/modules/<name>.js` exporting `associate()` and `assignRoutes(app)`, loaded automatically |
| Permission groups | `backend/roles/*.js`, merged into one object |
| Migration | `backend/migrations/NNN-name.js`, run in filename order |
| Frontend API | `injectEndpoints` on `apiSlice`, imported in `app/registerApiSlices.js` |
| Permissions in UI | `app/slices/role/*.js`, `config/navigation.js`, `PermissionGuard` in `app/AppRouter.jsx` |
| Errors | Business errors are returned as `{ error: true, message }` |

## 4. Authentication, authorisation and ownership

- Login merges role permissions and user permissions into the token. Permissions are plain names such as `View Users`.
- `verifyRoles(list)` passes when the user holds **any** permission in the list.
- `tenantScope` sets `req.tenant`; `Manage Clients` marks a Super Admin.
- Ownership is carried by `record_client_id` and `record_company_id`; each controller must filter by them. Isolation is by convention, not enforced by the database.
- Roles form a tree (`Roles.parent`), used to limit which roles a user may assign.
- A permission change takes effect at the user's next sign-in.

## 5. Database relationships relevant to HR

```
Clients 1─* Companies
Companies 1─* Users *─1 Roles *─* Permissions
Users *─* Permissions               (direct grants)
Users.employee_id ─> Employees.id   (login ↔ employee link)
Users 1─* Notifications
```

There is a general `Activities` log. Financial records (`LandlordSubscriptions`, `SubscriptionBillings`) describe landlord subscriptions only and are unrelated to salaries.

## 6. Existing HR functionality found

| Item | State before this work |
|---|---|
| `HR Manager` role (id 2) | Existed, with Add Users, `HR Manager`, four employee permissions, Manage Companies and account basics |
| Permissions 11–15 | `HR Manager`, `View/Add/Edit/Delete Employees` |
| `Employee` model and table | A basic record; no controller, route or screen used it |
| `Users.employee_id` | Existed |
| `roles/human_resources.js`, frontend `employee` permission map | Declared, with nothing behind them |

No departments, positions, attendance, leave, salary, payroll, loans or recruitment existed.

## 7. Gaps affecting HR

1. No HR data model or screens.
2. The `Employee` table's value sets did not match the required types and statuses.
3. Uploads are served statically from `backend/files`, unsuitable for HR documents.
4. No audit trail with before-and-after values.
5. No scheduled jobs (needed for contract-expiry alerts).
6. No decimal-safe money helpers.
7. User creation accepted an `employee_id` without any check, which would have let a new login be attached to any employee record.

## 8. Recommended architecture (as implemented)

| Decision | Choice |
|---|---|
| Reuse | Authentication, RBAC and role screens, `Users`, companies and clients, notifications, layout, tables, dialogs, theme |
| Extend | `Employee` model, `Users.employee_id` link, permission catalogue, `StatusBadge`, sidebar |
| New | `Hr*` models, `controllers/hr`, `utils/hr` services, `features/hr`, private storage in `backend/storage/hr`, HR audit log |
| Not introduced | A second permission system, account system, notification system or payment system |

Payroll is kept apart from subscription billing: it has its own tables and never writes to billing records.

The design and database relationships are described in [hr-module.md](hr-module.md).
