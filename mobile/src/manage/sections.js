// What the people who run HooyRent see: one entry for each list. A list is offered to whoever
// the website would offer it to, using the website's own permission names.
import {
  Banknote,
  Briefcase,
  Building,
  Building2,
  CalendarCheck,
  CalendarDays,
  Clock,
  CreditCard,
  FileText,
  HandCoins,
  House,
  IdCard,
  Inbox,
  Network,
  Receipt,
  UserCheck,
  UsersRound,
  Wallet,
} from "lucide-react-native";

import { account_and_settings } from "../../../frontend/src/app/slices/role/account_and_settings";
import { hr_module } from "../../../frontend/src/app/slices/role/hr";
import { human_resourses } from "../../../frontend/src/app/slices/role/human_resourses";
import { rental_management } from "../../../frontend/src/app/slices/role/rental_management";

const P = { ...account_and_settings, ...human_resourses, ...rental_management, ...hr_module };

export const can = (user, list) => list.some((permission) => user?.permissions?.includes(permission));
/** Everyone who is signed in and is not a tenant has a management dashboard. */
export const isStaff = (user) => Boolean(user) && String(user.role).toLowerCase() !== "tenant";

const person = (p) => [p?.first_name, p?.last_name].filter(Boolean).join(" ") || "—";
const date = (value) => (value ? String(value).slice(0, 10) : "—");
export const money = (value, currency) =>
  value === null || value === undefined ? "—" : `${Number(value).toLocaleString("en-US")} ${currency ?? ""}`.trim();
const times = (from, to) => `${from?.slice(0, 5) ?? "—"} – ${to?.slice(0, 5) ?? "—"}`;
const join = (...parts) => parts.filter(Boolean).join(" · ");
const PICTURE = /\.(jpe?g|png|webp|gif)($|\?)/i;
const pictures = (...groups) => groups.flatMap((files) => files ?? []).map((file) => file?.filepath).filter((path) => PICTURE.test(path ?? ""));

const OPEN = ["pending", "under_review"];
// What is still waiting for an answer comes first, then the newest.
const waitingFirst = (rows) =>
  [...rows].sort((a, b) => OPEN.includes(b.status) - OPEN.includes(a.status) || String(b.createdAt).localeCompare(String(a.createdAt)));

const requests = {
  key: "requests",
  group: "Rentals",
  title: "Rental Requests",
  icon: Inbox,
  show: (user) => can(user, P.rentalRequest.view),
  path: "/api/rental-requests",
  rows: waitingFirst,
  item: (r, user) => {
    const answer = (title, status, variant) => ({
      title,
      variant,
      method: "PUT",
      path: "/api/rental-requests/status",
      body: { id: r.id, _status: status },
    });
    // The server checks again that a landlord owns the home.
    const decides = OPEN.includes(r.status) && (can(user, ["Manage Rental Queue"]) || user.role === "Landlord");
    return {
      title: r.RequestProperty?.title ?? "—",
      subtitle: join(person(r.RequestTenant), `#${r.queue_position}`),
      status: r.status,
      value: date(r.createdAt),
      facts: [
        ["Tenant", person(r.RequestTenant)],
        ["Phone", r.RequestTenant?.phone],
        ["Email", r.RequestTenant?.email],
        ["City", r.RequestProperty?.city],
        ["Price", money(r.RequestProperty?.price)],
        ["Position", r.queue_position],
        ["Expires", date(r.expires_at)],
        ["Message", r.message],
        ["Review notes", r.review_notes],
      ],
      actions: decides
        ? [
            { ...answer("Accept", "accepted", "primary"), confirm: "The home will be marked as rented and the rest of its queue closed." },
            ...(r.status === "pending" ? [answer("Under review", "under_review", "outline")] : []),
            { ...answer("Reject", "rejected", "softDanger"), confirm: "This applicant will be told the request was rejected." },
          ]
        : [],
    };
  },
};

const properties = {
  key: "properties",
  group: "Rentals",
  title: "Properties",
  icon: House,
  show: (user) => can(user, P.property.view),
  path: "/api/properties",
  // Each home in the list shows its first photo, so it is known at a glance.
  cover: true,
  // The page that adds a home, offered to whoever the website lets add one.
  create: { screen: "AddHome", title: "Add a home", allowed: (user) => can(user, P.property.add) },
  item: (p, user) => {
    const actions = [];
    if (!p.is_verified && can(user, P.property.verify)) {
      actions.push(
        { title: "Verify", variant: "primary", method: "PUT", path: "/api/properties/verify", body: { id: p.id, _status: "verified" } },
        { title: "Reject", variant: "softDanger", method: "PUT", path: "/api/properties/verify", body: { id: p.id, _status: "rejected" }, reason: "_rejection_reason" },
      );
    }
    if (p.is_verified && can(user, P.property.edit)) {
      const set = (title, status, extra) => ({
        title,
        variant: "outline",
        method: "PUT",
        path: "/api/properties",
        body: { id: p.id, _status: status, _is_available: status === "active" },
        ...extra,
      });
      if (p.status === "active") actions.push(set("Mark as rented", "rented", { confirm: "Its queue will be closed and those waiting will be told." }));
      if (p.status === "rented") actions.push(set("Mark as available", "active"));
    }
    return {
      title: p.title,
      subtitle: join(p.city, money(p.price, p.currency)),
      status: p.status,
      value: p.property_type,
      images: pictures(p.images),
      facts: [
        ["Landlord", person(p.PropertyLandlord)],
        ["Phone", p.PropertyLandlord?.phone],
        ["Address", p.address],
        ["City", p.city],
        ["Price", money(p.price, p.currency)],
        ["Bedrooms", p.bedrooms],
        ["Bathrooms", p.bathrooms],
        ["sqm Area", p.area_sqm],
        ["Verified", p.is_verified ? "Yes" : "No"],
        ["Rejection reason", p.rejection_reason],
      ],
      actions,
    };
  },
};

const landlords = {
  key: "landlords",
  group: "Rentals",
  title: "Landlords",
  icon: UserCheck,
  show: (user) => can(user, P.landlord.view),
  path: "/api/landlords",
  item: (l, user) => {
    const decide = (title, status, variant, extra) => ({
      title,
      variant,
      method: "PUT",
      path: "/api/landlords/verify",
      body: { id: l.id, _status: status },
      ...extra,
    });
    const verifies = can(user, P.landlord.verify);
    return {
      title: l.business_name || person(l.LandlordUser),
      subtitle: join(l.city, l.LandlordUser?.phone),
      status: l.verification_status,
      images: pictures(l.id_document, l.ownership_document, l.authorization_document),
      facts: [
        ["Name", person(l.LandlordUser)],
        ["Email", l.LandlordUser?.email],
        ["Phone", l.LandlordUser?.phone],
        ["National ID", l.national_id],
        ["Address", l.address],
        ["City", l.city],
        ["Rejection reason", l.rejection_reason],
      ],
      actions: verifies
        ? [
            ...(l.verification_status !== "verified" ? [decide("Verify", "verified", "primary")] : []),
            ...(l.verification_status !== "rejected"
              ? [decide("Reject", "rejected", "softDanger", { reason: "_rejection_reason" })]
              : []),
          ]
        : [],
    };
  },
};

const users = {
  key: "users",
  group: "Administration",
  title: "Users",
  icon: UsersRound,
  show: (user) => can(user, P.user.view),
  path: "/api/users",
  item: (u) => ({
    title: u.full_name || person(u),
    subtitle: join(u.role, u.email),
    status: u.blocked ? "suspended" : u.active ? "active" : "inactive",
    facts: [
      ["Username", u.username],
      ["Email", u.email],
      ["Phone", u.phone],
      ["Role", u.role],
      ["Confirmed", u.confirmed ? "Yes" : "No"],
    ],
  }),
};

const clients = {
  key: "clients",
  group: "Administration",
  title: "Clients",
  icon: Building,
  show: (user) => can(user, P.client.view),
  path: "/api/clients",
  item: (row) => ({
    title: row.full_name,
    subtitle: join(row.email, row.phone),
    facts: [
      ["Email", row.email],
      ["Phone", row.phone],
      ["Address", row.address],
      ["Companies", row.companiesCount],
      ["About", row.about_client],
    ],
  }),
};

const companies = {
  key: "companies",
  group: "Administration",
  title: "Companies",
  icon: Building2,
  show: (user) => can(user, P.company.view),
  path: "/api/companies",
  item: (row) => ({
    title: row.name,
    subtitle: join(row.city, row.phone),
    facts: [
      ["Legal name", row.legal_name],
      ["Email", row.email],
      ["Phone", row.phone],
      ["City", row.city],
      ["Country", row.country],
      ["Currency", row.base_currency],
    ],
  }),
};

const subscriptions = {
  key: "subscriptions",
  group: "Administration",
  title: "Subscription Mgmt",
  icon: CreditCard,
  show: (user) => can(user, P.subscription.admin),
  path: "/api/subscriptions",
  item: (s) => ({
    title: person(s.SubscriptionLandlord),
    subtitle: s.SubscriptionPlan?.name,
    status: s.status,
    value: money((s.custom_price_cents ?? s.SubscriptionPlan?.price_cents ?? 0) / 100, s.currency),
    facts: [
      ["Plan", s.SubscriptionPlan?.name],
      ["Email", s.SubscriptionLandlord?.email],
      ["Started", date(s.started_at)],
      ["Expires", date(s.expires_at)],
      ["Notes", s.notes],
    ],
  }),
};

const employees = {
  key: "employees",
  group: "HR Management",
  title: "Employees",
  icon: IdCard,
  show: (user) => can(user, P.hr.employees),
  path: "/api/hr/employees?limit=100",
  item: (e) => ({
    title: person(e),
    subtitle: join(e.Position?.title, e.Department?.name) || e.code,
    status: e.status,
    facts: [
      ["Code", e.code],
      ["Phone", e.phone],
      ["Email", e.email],
      ["Department", e.Department?.name],
      ["Position", e.Position?.title],
      ["Employment type", e.employee_type?.replace(/_/g, " ")],
      ["Joined", date(e.join_date)],
      ["Basic salary", e.basic_salary ? money(e.basic_salary, e.salary_currency) : null],
    ],
  }),
};

const departments = {
  key: "departments",
  group: "HR Management",
  title: "Departments",
  icon: Network,
  show: (user) => can(user, P.hr.departments),
  path: "/api/hr/departments",
  item: (d) => ({
    title: d.name,
    subtitle: d.code,
    status: d.is_active ? "active" : "inactive",
    facts: [
      ["Head", d.Head ? person(d.Head) : null],
      ["Employees", d.stats?.total],
      ["Active", d.stats?.active],
      ["On leave today", d.stats?.on_leave_today],
      ["Positions", d.stats?.positions],
      ["Description", d.description],
    ],
  }),
};

const positions = {
  key: "positions",
  group: "HR Management",
  title: "Positions",
  icon: Briefcase,
  show: (user) => can(user, P.hr.positions),
  path: "/api/hr/positions",
  item: (p) => ({
    title: p.title,
    subtitle: p.Department?.name,
    status: p.is_active ? "active" : "inactive",
    facts: [
      ["Employees", p.employee_count],
      ["Level", p.level],
      ["Salary range", p.salary_max ? `${money(p.salary_min)} – ${money(p.salary_max, p.currency)}` : null],
      ["Description", p.description],
    ],
  }),
};

const attendance = {
  key: "attendance",
  group: "HR Management",
  title: "Attendance",
  icon: Clock,
  show: (user) => can(user, P.hr.attendance),
  path: "/api/hr/attendance?limit=100",
  item: (a) => ({
    title: person(a.Employee),
    subtitle: join(date(a.date), times(a.check_in, a.check_out)),
    status: a.status,
    facts: [
      ["Date", date(a.date)],
      ["Check-in", a.check_in],
      ["Check-out", a.check_out],
      ["Minutes worked", a.worked_minutes],
      ["Minutes late", a.late_minutes],
      ["Notes", a.notes],
    ],
  }),
};

const leave = {
  key: "leave",
  group: "HR Management",
  title: "Leave Management",
  icon: CalendarCheck,
  show: (user) => can(user, P.hr.leave),
  path: "/api/hr/leave/requests?limit=100",
  rows: (data) => waitingFirst(data.data ?? []),
  item: (r, user) => {
    const decide = (title, decision, variant, extra) => ({
      title,
      variant,
      method: "POST",
      path: `/api/hr/leave/requests/${r.id}/decision`,
      body: { decision },
      ...extra,
    });
    const decides = r.status === "pending" && can(user, ["Approve Leave"]);
    return {
      title: person(r.Employee),
      subtitle: join(r.LeaveType?.name, `${date(r.start_date)} – ${date(r.end_date)}`),
      status: r.status,
      facts: [
        ["Leave type", r.LeaveType?.name],
        ["From", date(r.start_date)],
        ["To", date(r.end_date)],
        ["Days", r.days],
        ["Reason", r.reason],
        ["Comments", r.review_comments],
      ],
      actions: decides
        ? [decide("Approve", "approve", "primary"), decide("Reject", "reject", "softDanger", { reason: "comments" })]
        : [],
    };
  },
};

const payroll = {
  key: "payroll",
  group: "HR Management",
  title: "Payroll",
  icon: Banknote,
  show: (user) => can(user, P.hr.payroll),
  path: "/api/hr/payroll",
  item: (run) => ({
    title: run.name || run.reference,
    subtitle: join(run.reference, `${date(run.start_date)} – ${date(run.end_date)}`),
    status: run.status,
    value: money(run.total_net, run.currency),
    facts: [
      ["Employees", run.employee_count],
      ["Total earnings", money(run.total_earnings, run.currency)],
      ["Total deductions", money(run.total_deductions, run.currency)],
      ["Net pay", money(run.total_net, run.currency)],
      ["Paid", money(run.total_paid, run.currency)],
      ["Payment date", date(run.payment_date)],
    ],
  }),
};

const payslip = (p) => ({
  title: p.employee_name,
  subtitle: join(p.payslip_number, p.Run?.name ?? p.Run?.reference),
  status: p.payment_status,
  value: money(p.net_salary, p.currency),
  facts: [
    ["Period", p.Run ? `${date(p.Run.start_date)} – ${date(p.Run.end_date)}` : null],
    ["Basic salary", money(p.basic_salary, p.currency)],
    ["Total earnings", money(p.total_earnings, p.currency)],
    ["Total deductions", money(p.total_deductions, p.currency)],
    ["Net pay", money(p.net_salary, p.currency)],
    ["Days absent", p.absent_days],
    ["Payment date", date(p.paid_at)],
  ],
});

const payslips = {
  key: "payslips",
  group: "HR Management",
  title: "Payslips",
  icon: Receipt,
  show: (user) => can(user, P.hr.payslips),
  path: "/api/hr/payslips?limit=100",
  item: payslip,
};

const loanFacts = (loan) => [
  ["Amount", money(loan.amount, loan.currency)],
  ["Repayment months", loan.repayment_months],
  ["Instalment", money(loan.installment_amount, loan.currency)],
  ["Outstanding", money(loan.outstanding_balance, loan.currency)],
  ["Requested", date(loan.request_date)],
  ["Reason", loan.reason],
  ["Review notes", loan.review_notes],
];

const loans = {
  key: "loans",
  group: "HR Management",
  title: "Loans & Advances",
  icon: HandCoins,
  show: (user) => can(user, P.hr.loans),
  path: "/api/hr/loans?limit=100",
  item: (loan) => {
    const decide = (title, decision, variant, extra) => ({
      title,
      variant,
      method: "POST",
      path: `/api/hr/loans/${loan.id}/decision`,
      body: { decision },
      ...extra,
    });
    return {
      title: person(loan.Employee),
      subtitle: loan.type?.replace(/_/g, " "),
      status: loan.status,
      value: money(loan.amount, loan.currency),
      facts: loanFacts(loan),
      actions:
        loan.status === "pending"
          ? [decide("Approve", "approve", "primary"), decide("Reject", "reject", "softDanger", { reason: "notes" })]
          : [],
    };
  },
};

const recruitment = {
  key: "recruitment",
  group: "HR Management",
  title: "Recruitment",
  icon: FileText,
  show: (user) => can(user, P.hr.recruitment),
  path: "/api/hr/recruitment/vacancies",
  item: (v) => ({
    title: v.title,
    subtitle: join(v.Department?.name, v.employment_type?.replace(/_/g, " ")),
    status: v.status,
    facts: [
      ["Openings", v.openings],
      ["Applications", v.applications],
      ["Hired", v.hired],
      ["Deadline", date(v.deadline)],
      ["Description", v.description],
      ["Requirements", v.requirements],
    ],
  }),
};

const self = (user) => can(user, P.hr.self);

const myAttendance = {
  key: "my-attendance",
  group: "My HR",
  title: "My attendance",
  icon: Clock,
  show: self,
  path: "/api/hr/me/attendance",
  rows: (data) => data.records,
  /** Buttons above the list. */
  tools: [
    { title: "Check in", variant: "primary", method: "POST", path: "/api/hr/me/check-in" },
    { title: "Check out", variant: "outline", method: "POST", path: "/api/hr/me/check-out" },
  ],
  item: (a) => ({
    title: date(a.date),
    subtitle: times(a.check_in, a.check_out),
    status: a.status,
    facts: [
      ["Check-in", a.check_in],
      ["Check-out", a.check_out],
      ["Minutes worked", a.worked_minutes],
      ["Minutes late", a.late_minutes],
    ],
  }),
};

const myLeave = {
  key: "my-leave",
  group: "My HR",
  title: "My leave",
  icon: CalendarDays,
  show: self,
  path: "/api/hr/me/leave",
  rows: (data) => data.requests,
  form: "leave",
  item: (r) => ({
    title: r.LeaveType?.name ?? "—",
    subtitle: `${date(r.start_date)} – ${date(r.end_date)}`,
    status: r.status,
    facts: [
      ["Days", r.days],
      ["Reason", r.reason],
      ["Comments", r.review_comments],
    ],
    actions:
      r.status === "pending"
        ? [{ title: "Cancel request", variant: "softDanger", method: "POST", path: `/api/hr/me/leave/${r.id}/cancel`, confirm: "The request will be withdrawn." }]
        : [],
  }),
};

const myPayslips = {
  key: "my-payslips",
  group: "My HR",
  title: "My payslips",
  icon: Receipt,
  show: self,
  path: "/api/hr/me/payslips",
  item: (p) => ({ ...payslip(p), title: p.Run?.name ?? p.payslip_number, subtitle: p.payslip_number }),
};

const myLoans = {
  key: "my-loans",
  group: "My HR",
  title: "My loans",
  icon: Wallet,
  show: self,
  path: "/api/hr/me/loans",
  item: (loan) => ({
    title: loan.type?.replace(/_/g, " ") ?? "—",
    subtitle: date(loan.request_date),
    status: loan.status,
    value: money(loan.amount, loan.currency),
    facts: loanFacts(loan),
  }),
};

export const SECTIONS = [
  requests,
  properties,
  landlords,
  employees,
  departments,
  positions,
  attendance,
  leave,
  payroll,
  payslips,
  loans,
  recruitment,
  myAttendance,
  myLeave,
  myPayslips,
  myLoans,
  users,
  clients,
  companies,
  subscriptions,
];

export const GROUPS = ["Rentals", "HR Management", "My HR", "Administration"];

export const sectionOf = (key) => SECTIONS.find((section) => section.key === key);

/** The list inside a server answer: a bare array, or one that is paged. */
export const rowsOf = (section, data) => {
  if (!data) return [];
  if (section.rows) return section.rows(data) ?? [];
  const rows = Array.isArray(data) ? data : data.data;
  return Array.isArray(rows) ? rows : [];
};
