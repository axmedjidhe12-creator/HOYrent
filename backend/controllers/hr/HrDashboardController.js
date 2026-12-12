const express = require('express');
const route = express.Router();
const db = require('../../database');
const verifyRoles = require('../../middlewares/verifyRoles');
const Roles = require('../../roles');
const Employee = require('../../models/Employee');
const { HR, can, isSuperAdmin, handle, employeeAccess } = require('../../utils/hr/hrAccess');
const { getSettings } = require('../../utils/hr/hrSettings');
const { fromCents, toCents } = require('../../utils/hr/money');
const { today, addDays } = require('../../utils/hr/workCalendar');

const query = async (sql, replacements) => (await db.query(sql, { replacements }))[0];

const monthsBack = (n) => {
    const now = new Date();
    return Array.from({ length: n }, (_, i) => {
        const d = new Date(now.getFullYear(), now.getMonth() - (n - 1 - i), 1);
        return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
    });
};

route.get('/', verifyRoles(Roles.hr_dashboardRoles), handle(async (req, res) => {
    const allowed = (...names) => isSuperAdmin(req) || can(req, ...names);
    const access = await employeeAccess(req, { hrPermission: HR.EMP_VIEW });
    const companyId = req.tenant?.companyId ?? null;
    const scoped = !isSuperAdmin(req);
    const params = {
        companyId: companyId ?? -1,
        ids: access.ids?.length ? access.ids : [-1],
        today: today(),
    };
    // Every query is limited to the organisation and, for managers, to their team.
    const org = (alias) => (scoped ? `AND ${alias}.record_company_id = :companyId` : '');
    const team = (column) => (access.all ? '' : `AND ${column} IN (:ids)`);
    const empWhere = `e.isRecordArchived = 0 ${org('e')} ${team('e.id')}`;
    const separated = Employee.SEPARATED_STATUSES;

    const [totals] = await query(
        `SELECT COUNT(*) AS total,
                SUM(e.status IN ('active','on_probation')) AS active,
                SUM(e.status IN ('suspended','resigned','terminated','retired')) AS inactive,
                SUM(e.join_date >= :since AND e.join_date <= :today) AS new_employees
         FROM Employees e WHERE ${empWhere}`,
        { ...params, since: addDays(today(), -30) }
    );
    const byDepartment = await query(
        `SELECT COALESCE(d.name, 'Unassigned') AS name, COUNT(*) AS value
         FROM Employees e LEFT JOIN HrDepartments d ON d.id = e.department_id
         WHERE ${empWhere} AND e.status NOT IN (:separated) GROUP BY name ORDER BY value DESC`,
        { ...params, separated }
    );
    const byType = await query(
        `SELECT e.employee_type AS name, COUNT(*) AS value FROM Employees e
         WHERE ${empWhere} AND e.status NOT IN (:separated) GROUP BY e.employee_type`,
        { ...params, separated }
    );

    const data = {
        scope: access.all ? 'organisation' : 'team',
        employees: {
            total: Number(totals.total || 0),
            active: Number(totals.active || 0),
            inactive: Number(totals.inactive || 0),
            new_employees: Number(totals.new_employees || 0),
        },
        byDepartment: byDepartment.map((r) => ({ name: r.name, value: Number(r.value) })),
        byType: byType.map((r) => ({ name: r.name, value: Number(r.value) })),
    };

    const months = monthsBack(6);
    const since = `${months[0]}-01`;

    if (allowed(HR.LEAVE_VIEW, HR.LEAVE_APPROVE, HR.TEAM)) {
        const [leave] = await query(
            `SELECT SUM(l.status IN ('pending','info_requested')) AS pending,
                    COUNT(DISTINCT CASE WHEN l.status = 'approved' AND :today BETWEEN l.start_date AND l.end_date THEN l.employee_id END) AS on_leave
             FROM HrLeaveRequests l WHERE 1=1 ${org('l')} ${team('l.employee_id')}`,
            params
        );
        data.employees.on_leave = Number(leave.on_leave || 0);
        data.pendingLeave = Number(leave.pending || 0);
        const byLeaveType = await query(
            `SELECT t.name, SUM(l.days) AS value FROM HrLeaveRequests l JOIN HrLeaveTypes t ON t.id = l.leave_type_id
             WHERE l.status = 'approved' AND YEAR(l.start_date) = YEAR(:today) ${org('l')} ${team('l.employee_id')}
             GROUP BY t.name ORDER BY value DESC`,
            params
        );
        data.leaveStats = byLeaveType.map((r) => ({ name: r.name, value: Number(r.value) }));
    }

    if (allowed(HR.ATT_VIEW, HR.ATT_MANAGE, HR.TEAM)) {
        const todayRows = await query(
            `SELECT a.status, COUNT(*) AS c FROM HrAttendances a WHERE a.date = :today ${org('a')} ${team('a.employee_id')} GROUP BY a.status`,
            params
        );
        data.attendanceToday = Object.fromEntries(todayRows.map((r) => [r.status, Number(r.c)]));
        const trend = await query(
            `SELECT DATE_FORMAT(a.date, '%Y-%m') AS month, a.status, COUNT(*) AS c FROM HrAttendances a
             WHERE a.date >= :since ${org('a')} ${team('a.employee_id')} GROUP BY month, a.status`,
            { ...params, since }
        );
        const get = (month, status) => Number(trend.find((r) => r.month === month && r.status === status)?.c || 0);
        data.attendanceTrend = months.map((month) => ({
            month,
            present: get(month, 'present'),
            late: get(month, 'late'),
            absent: get(month, 'absent'),
            on_leave: get(month, 'on_leave'),
        }));
        const current = months[months.length - 1];
        data.attendanceBreakdown = trend.filter((r) => r.month === current).map((r) => ({ name: r.status, value: Number(r.c) }));
        data.absences = get(current, 'absent');
        data.lateArrivals = get(current, 'late');
    }

    if (allowed(HR.EMP_VIEW, HR.TEAM)) {
        const settings = await getSettings(companyId, req.tenant?.clientId ?? null);
        data.contractAlertDays = settings.contract_alert_days;
        const expiring = await query(
            `SELECT e.id, e.code, CONCAT(e.first_name, ' ', e.last_name) AS name, e.contract_end_date
             FROM Employees e WHERE ${empWhere} AND e.status NOT IN (:separated)
               AND e.contract_end_date IS NOT NULL AND e.contract_end_date <= :until
             ORDER BY e.contract_end_date LIMIT 20`,
            { ...params, separated, until: addDays(today(), settings.contract_alert_days) }
        );
        data.expiringContracts = expiring;
    }

    if (allowed(HR.SAL_VIEW, HR.SAL_MANAGE, HR.PAY_VIEW)) {
        const salaries = await query(
            `SELECT e.salary_currency AS currency, SUM(e.basic_salary) AS total FROM Employees e
             WHERE ${empWhere} AND e.status NOT IN (:separated) AND e.basic_salary IS NOT NULL GROUP BY e.salary_currency`,
            { ...params, separated }
        );
        data.monthlySalary = salaries.map((r) => ({ currency: r.currency, total: fromCents(toCents(r.total)) }));
    }

    if (allowed(HR.PAY_VIEW)) {
        const runs = await query(
            `SELECT r.status, r.currency, COUNT(*) AS c, SUM(r.total_net) AS net, SUM(r.total_paid) AS paid
             FROM HrPayrollRuns r WHERE r.status <> 'cancelled' ${org('r')} GROUP BY r.status, r.currency`,
            params
        );
        const count = (statuses) => runs.filter((r) => statuses.includes(r.status)).reduce((s, r) => s + Number(r.c), 0);
        data.payroll = {
            pending: count(['draft', 'calculated', 'under_review', 'approved']),
            completed: count(['finalized', 'partially_paid', 'paid']),
            paymentStatus: {
                awaiting: count(['finalized']),
                partially_paid: count(['partially_paid']),
                paid: count(['paid']),
            },
        };
        const expense = await query(
            `SELECT DATE_FORMAT(r.start_date, '%Y-%m') AS month, r.currency, SUM(r.total_net) AS net
             FROM HrPayrollRuns r WHERE r.status IN ('finalized','partially_paid','paid') AND r.start_date >= :since ${org('r')}
             GROUP BY month, r.currency`,
            { ...params, since }
        );
        const currencies = [...new Set(expense.map((r) => r.currency))];
        data.payrollCurrencies = currencies;
        data.payrollTrend = months.map((month) => ({
            month,
            ...Object.fromEntries(currencies.map((c) => [c, Number(expense.find((r) => r.month === month && r.currency === c)?.net || 0)])),
        }));
    }

    if (allowed(HR.RECRUIT, HR.EMP_VIEW)) {
        const hires = await query(
            `SELECT DATE_FORMAT(e.join_date, '%Y-%m') AS month, COUNT(*) AS c FROM Employees e
             WHERE ${empWhere} AND e.join_date >= :since GROUP BY month`,
            { ...params, since }
        );
        const applications = allowed(HR.RECRUIT)
            ? await query(
                  `SELECT DATE_FORMAT(a.createdAt, '%Y-%m') AS month, COUNT(*) AS c FROM HrJobApplications a
                   WHERE a.createdAt >= :since ${org('a')} GROUP BY month`,
                  { ...params, since }
              )
            : [];
        const pick = (rows, month) => Number(rows.find((r) => r.month === month)?.c || 0);
        data.recruitmentTrend = months.map((month) => ({ month, hires: pick(hires, month), applications: pick(applications, month) }));
    }

    res.json(data);
}));

module.exports = route;
