# HooyRent HR module

Design, database relationships, setup, implemented functionality, QA results and known limitations.
The starting point is described in [hr-architecture-assessment.md](hr-architecture-assessment.md).

---

## 1. Setup and deployment

```bash
cd backend
# Apply only the HR migration (safe to repeat)
node -e "require('./migrations/010-hr-module')().then(()=>process.exit(0))"
npm test          # end-to-end tests on a throw-away database
```

- **Back up the database first.** The migration reshapes the old `Employees` table and translates its old status values.
- `npm run migrate` runs *every* migration; the existing `001` re-writes company 1 and client 1 with default values. Use the command above on a configured installation.
- After the migration, restart the backend and have users **sign in again** to receive the new permissions.
- Uploaded HR files are stored in `backend/storage/hr`. Include that folder in backups; it is not in Git.
- Assign a role (or permissions) to staff, then link each employee record to its login from the employee's page.

## 2. Architecture

| Part | Location |
|---|---|
| Module registration, associations, routes | `backend/modules/hr.js` |
| Routes under `/api/hr/*` | `backend/controllers/hr/` |
| Business rules (access, money, calendar, leave, payroll, loans, files, exports) | `backend/utils/hr/` |
| Models | `backend/models/Employee.js`, `backend/models/Hr*.js` |
| Permission groups | `backend/roles/hr.js` |
| Migration and seed data | `backend/migrations/010-hr-module.js` |
| Screens | `frontend/src/features/hr/` |
| Tests | `backend/tests/hr.test.js` |

Rules that apply everywhere:

- Every query is limited to the caller's organisation; department managers are further limited to their team.
- Money is calculated in integer cents and stored as decimals.
- Payroll, salary, leave approval, loans and hiring run inside database transactions with row locks.
- Important actions are written to `HrAuditLogs`, with before and after values where relevant.
- Database foreign-key constraints are not declared for HR tables; integrity is enforced by the services.

## 3. Database relationships

```
Companies 1─* HrDepartments 1─* HrPositions
                    │ head_employee_id
                    ▼
Users.employee_id ─> Employees ─> department_id, position_id, manager_id, schedule_id
                        │
                        ├─* HrEmploymentHistory, HrSalaryHistory, HrEmployeeDocuments
                        ├─* HrAttendances, HrAttendanceCorrections
                        ├─* HrLeaveBalances 1─* HrLeaveBalanceTransactions
                        ├─* HrLeaveRequests *─1 HrLeaveTypes
                        ├─* HrEmployeeSalaryComponents *─1 HrSalaryComponents
                        ├─* HrPayrollItems *─1 HrPayrollRuns
                        │       └─* HrPayrollLines          (a payslip is a published item)
                        ├─* HrLoans 1─* HrLoanRepayments
                        └─* HrOnboardingTasks

HrJobVacancies 1─* HrJobApplications ─(hired)─> Employees
Per organisation: HrSettings, HrWorkSchedules, HrHolidays, HrAuditLogs
```

Every HR table carries `record_company_id` and `record_client_id`. One attendance record per employee per day is enforced by a unique index.

## 4. Roles and permissions

The module uses the existing RBAC. Permission names follow the platform's style (`View Employees` for `hr.employees.view`, and so on) and appear under **Human Resources** on the role screen.

| Role | Default access |
|---|---|
| Super Admin | Everything |
| HR Manager | Employees, documents, departments, positions, attendance, leave, create and calculate payroll, recruitment, reports, settings |
| Department Manager (new) | Own team's employees, attendance and leave decisions |
| Finance Officer (new) | View, approve, finalise and pay payroll; salary view; loans; financial reports. No personnel documents |
| Employee (new) | Own records only |

**Not granted to HR Manager by default:** `Manage Salary`, `Approve Payroll`, `Finalize Payroll`, `Record Payroll Payments`, `Manage Loans`. Grant them on the role screen if your organisation wants that.

## 5. Implemented functionality

| Area | What works |
|---|---|
| Dashboard | Workforce, attendance, leave, contract, salary and payroll figures; charts with table view; quick actions |
| Employees | Full profile, photograph, documents with issue and expiry dates, status, transfer, position and manager changes, history, audit, archive and restore, login linking |
| Departments, positions | Create, edit, activate, heads, statistics, salary ranges |
| Attendance | Single and bulk entry, self check-in and check-out, correction requests and review, monthly summary, schedules with grace periods, holidays |
| Leave | Configurable types (up-front or monthly accrual, carry-forward, documents), request, approve, reject, ask for information, cancel, balances and adjustments, overlap prevention |
| Salary | Components (fixed, percentage, brackets), assignments with effective dates, salary changes and history, several currencies |
| Payroll | Monthly, weekly, biweekly and custom periods; Draft → Calculated → Under review → Approved → Finalised → Partially paid → Paid, or Cancelled; adjustments; optional two-person approval; CSV, Excel and PDF |
| Payslips | PDF, history, own-only access for employees |
| Loans and advances | Application, approval, disbursement, payroll deduction, manual repayment, history, over-repayment protection |
| Recruitment | Vacancies, candidates, CVs, interviews, hiring into an employee record, onboarding tasks |
| Self-service (**My HR**) | Profile, attendance, leave, payslips, loans, documents, onboarding |
| Reports | 13 reports with filters; Excel, CSV and PDF |
| Notifications | Through the existing bell: registration, leave, corrections, contract expiry, payroll approval and finalisation, payslips, loan decisions |

Default leave types and entitlements (annual 16, sick 10, maternity 90, paternity 3, emergency 3, compassionate 3, unpaid) and the Monday–Friday schedule are **starting values**. Adjust them to your policy and the law that applies to you.

## 6. QA results

Results of 12 December 2026.

| Check | Result |
|---|---|
| End-to-end API tests (`npm test`) | 13 of 13 pass |
| Browser check of the screens (headless Edge) | 84 page and click checks pass: no API errors, no horizontal overflow |
| Lint (HR screens, router, navigation) | Clean |
| Production build | Succeeds, with a warning that the single JavaScript bundle is over 500 kB |

The tests start the backend against a throw-away database `<DB_NAME>_test` and a temporary upload folder, so the database user needs permission to create and drop databases. No real data or files are changed.

| Test | Covers |
|---|---|
| Foundation | Departments, positions, employees, login linking |
| Security | Authentication, roles, own-record access, isolation between organisations |
| Documents | Private access, file-type checks |
| Attendance | Validation, duplicates, bulk entry, self check-in, corrections |
| Leave | Overlap, self-approval, balances, attendance effect, cancellation |
| Salary | Restricted changes, history, components |
| Loans | Approval, disbursement, over-repayment |
| Payroll | Calculation, approvals, locking, payments, payslips |
| Recruitment | Candidate to employee with onboarding |
| Screens' data | Reports, dashboard, settings, self-service |
| Dual control | The preparer cannot approve their own payroll |
| Extras | Photograph, monthly accrual, Excel export, account-link safety |
| Regression | Registration, verification, properties, rental requests, queues, subscriptions, notifications, dashboards, users and roles |

The browser check signed in as Super Admin, Department Manager, Finance Officer and Employee, at desktop width and at phone (390 px) and tablet (820 px) widths. It was a one-off run and is not part of `npm test`. The HR Manager role is covered by the API tests only.

Problems found by testing and fixed:

- Creating an employee failed unless an employment type was chosen; it now defaults to full time.
- An employee with salary history or a linked login could be deleted; deletion is now refused when there is history.
- Filtering attendance, leave requests or balances by one employee returned nothing.
- Several pages scrolled sideways on tablet and phone widths.
- Tests wrote uploaded files into the real storage folder; they now use a temporary one.

## 7. Known limitations

**Payroll and money**
- No tax or pension rates are supplied. Configure them as salary components and mark unconfirmed rules as estimates.
- Payments are only recorded. No bank or mobile-money transfer is made.
- Overtime, bonus and commission are entered as components or adjustments; overtime is not derived from attendance.
- Absent and half days can reduce pay; late arrival does not.
- There is no currency conversion. A payroll run covers one currency.

**Attendance and leave**
- One working session per day. Shifts that cross midnight are not supported.
- Check-in uses the server's clock; there is no location or device check.
- Leave is taken in whole days, and one request cannot span two leave years.

**Documents and notifications**
- Generated PDFs use a built-in font that prints only basic Latin characters; others (for example Amharic) appear as `?`.
- Notifications are in-app only (no email or SMS). The expiry and salary-change job runs inside the server every six hours.

**Testing**
- Screens were checked with a one-off headless-browser run, not with automated frontend tests, and not on physical phones or tablets.

**Existing platform behaviour noticed and not changed**
- User creation accepts `record_client_id` from the request body.
- No subscription plans are seeded and subscriptions do not expire automatically.
- `npm run migrate` overwrites company 1 and client 1 (see section 1).

One existing behaviour **was** changed: user creation no longer accepts `employee_id`. Employee links are made only through HR, which checks permission and organisation.
