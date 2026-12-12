const { Op } = require('sequelize');
const HrLeaveBalance = require('../../models/HrLeaveBalance');
const HrLeaveBalanceTransaction = require('../../models/HrLeaveBalanceTransaction');
const HrLeaveRequest = require('../../models/HrLeaveRequest');
const HrLeaveType = require('../../models/HrLeaveType');
const HrAttendance = require('../../models/HrAttendance');
const { HrError } = require('./hrAccess');
const { getSettings } = require('./hrSettings');
const { scheduleFor, holidaySet, parseWorkDays, workingDates, isDate, today } = require('./workCalendar');

const ACTIVE_STATUSES = ['pending', 'info_requested', 'approved'];
const num = (v) => Math.round(Number(v || 0) * 100) / 100;

/** Leave year containing a date, given the month (1–12) the leave year starts. */
function leaveYearOf(dateStr, startMonth = 1) {
    const year = Number(dateStr.slice(0, 4));
    const month = Number(dateStr.slice(5, 7));
    return month >= startMonth ? year : year - 1;
}

const remainingOf = (b) => num(Number(b.entitled) + Number(b.carried_forward) + Number(b.adjusted) - Number(b.used));

/** Entitlement earned by a date: all of it up front, or month by month of the leave year. */
function accruedOf(balance, leaveType, startMonth = 1, asOf = today()) {
    const entitled = Number(balance.entitled);
    if (leaveType.accrual_method !== 'monthly') return num(entitled);
    const months = (Number(asOf.slice(0, 4)) - balance.year) * 12 + Number(asOf.slice(5, 7)) - startMonth + 1;
    return num((entitled * Math.min(12, Math.max(0, months))) / 12);
}

/** What can be taken: the remaining balance less the entitlement not yet earned. */
const availableOf = (balance, leaveType, startMonth, asOf) =>
    num(remainingOf(balance) - (num(balance.entitled) - accruedOf(balance, leaveType, startMonth, asOf)));

/** Working days between two dates using the employee's schedule and company holidays. */
async function countLeaveDays(employee, start, end, transaction) {
    if (!isDate(start) || !isDate(end)) throw new HrError('Valid start and end dates are required');
    if (start > end) throw new HrError('End date cannot be before start date');
    const schedule = await scheduleFor(employee, transaction);
    const holidays = await holidaySet(employee.record_company_id, start, end, transaction);
    return workingDates(start, end, parseWorkDays(schedule), holidays);
}

/**
 * Get (or open) the balance for an employee/type/year. Opening a balance
 * records the annual entitlement and any carry-forward from the previous year.
 */
async function ensureBalance(employee, leaveType, year, { transaction, userId } = {}) {
    const where = { employee_id: employee.id, leave_type_id: leaveType.id, year };
    let balance = await HrLeaveBalance.findOne({ where, transaction, lock: transaction ? transaction.LOCK.UPDATE : undefined });
    if (balance) return balance;

    let carried = 0;
    if (leaveType.allow_carry_forward) {
        const prev = await HrLeaveBalance.findOne({
            where: { employee_id: employee.id, leave_type_id: leaveType.id, year: year - 1 },
            transaction,
        });
        if (prev) {
            const cap = leaveType.max_carry_forward_days != null ? Number(leaveType.max_carry_forward_days) : Infinity;
            carried = Math.max(0, Math.min(remainingOf(prev), cap));
        }
    }
    const stampCols = {
        record_client_id: employee.record_client_id,
        record_company_id: employee.record_company_id,
        added_by: userId ?? null,
    };
    balance = await HrLeaveBalance.create(
        { ...where, entitled: leaveType.annual_entitlement_days, carried_forward: carried, ...stampCols },
        { transaction }
    );
    const tx = [{ type: 'entitlement', days: leaveType.annual_entitlement_days, reason: `Annual entitlement ${year}` }];
    if (carried > 0) tx.push({ type: 'carry_forward', days: carried, reason: `Carried forward from ${year - 1}` });
    for (const t of tx) {
        await HrLeaveBalanceTransaction.create(
            { balance_id: balance.id, employee_id: employee.id, leave_type_id: leaveType.id, year, ...t, ...stampCols },
            { transaction }
        );
    }
    return balance;
}

async function assertNoOverlap(employeeId, start, end, { excludeId = null, transaction } = {}) {
    const clash = await HrLeaveRequest.findOne({
        where: {
            employee_id: employeeId,
            status: { [Op.in]: ACTIVE_STATUSES },
            start_date: { [Op.lte]: end },
            end_date: { [Op.gte]: start },
            ...(excludeId ? { id: { [Op.ne]: excludeId } } : {}),
        },
        transaction,
    });
    if (clash) {
        throw new HrError(`This period overlaps another ${clash.status.replace('_', ' ')} leave request (${clash.start_date} – ${clash.end_date})`);
    }
}

/** Validate a new request and return its computed day count. */
async function validateRequest(employee, leaveType, start, end, { transaction, excludeId, documentId } = {}) {
    if (!leaveType || !leaveType.is_active) throw new HrError('Leave type is not available');
    if (Number(leaveType.record_company_id) !== Number(employee.record_company_id)) throw new HrError('Leave type is not available');
    if (['resigned', 'terminated', 'retired'].includes(employee.status) || employee.isRecordArchived) {
        throw new HrError('Leave cannot be requested for a separated or archived employee');
    }
    const dates = await countLeaveDays(employee, start, end, transaction);
    if (!dates.length) throw new HrError('The selected period contains no working days');
    if (leaveType.requires_document && !documentId) throw new HrError(`${leaveType.name} requires a supporting document`);

    const settings = await getSettings(employee.record_company_id, employee.record_client_id, transaction);
    const startYear = leaveYearOf(start, settings.leave_year_start_month);
    if (startYear !== leaveYearOf(end, settings.leave_year_start_month)) {
        throw new HrError('A leave request cannot span two leave years. Submit one request per leave year.');
    }
    await assertNoOverlap(employee.id, start, end, { excludeId, transaction });

    if (leaveType.tracks_balance) {
        const balance = await ensureBalance(employee, leaveType, startYear, { transaction });
        const pending = await HrLeaveRequest.sum('days', {
            where: {
                employee_id: employee.id,
                leave_type_id: leaveType.id,
                status: { [Op.in]: ['pending', 'info_requested'] },
                ...(excludeId ? { id: { [Op.ne]: excludeId } } : {}),
            },
            transaction,
        });
        const available = num(availableOf(balance, leaveType, settings.leave_year_start_month, start) - num(pending));
        if (dates.length > available) {
            throw new HrError(`Insufficient ${leaveType.name} balance: ${num(available)} day(s) available, ${dates.length} requested`);
        }
    }
    return { days: dates.length, dates, year: startYear };
}

/** Approve: consume balance, mark attendance as on leave. Must run inside a transaction. */
async function applyApproval(request, employee, leaveType, { transaction, userId }) {
    const { dates, year } = await validateRequest(employee, leaveType, request.start_date, request.end_date, {
        transaction,
        excludeId: request.id,
        documentId: request.document_id,
    });
    const stampCols = { record_client_id: employee.record_client_id, record_company_id: employee.record_company_id, added_by: userId };

    if (leaveType.tracks_balance) {
        const balance = await ensureBalance(employee, leaveType, year, { transaction, userId });
        balance.used = num(Number(balance.used) + dates.length);
        balance.updated_by = userId;
        await balance.save({ transaction });
        await HrLeaveBalanceTransaction.create(
            {
                balance_id: balance.id,
                employee_id: employee.id,
                leave_type_id: leaveType.id,
                year,
                type: 'used',
                days: dates.length,
                leave_request_id: request.id,
                reason: `Leave ${request.start_date} – ${request.end_date}`,
                ...stampCols,
            },
            { transaction }
        );
    }

    const skipped = [];
    for (const date of dates) {
        const existing = await HrAttendance.findOne({ where: { employee_id: employee.id, date }, transaction });
        if (existing && existing.check_in) {
            skipped.push(date); // employee actually worked that day — keep the real record
            continue;
        }
        if (existing) {
            await existing.update(
                { status: 'on_leave', source: 'leave', leave_request_id: request.id, updated_by: userId },
                { transaction }
            );
        } else {
            await HrAttendance.create(
                { employee_id: employee.id, date, status: 'on_leave', source: 'leave', leave_request_id: request.id, recorded_by: userId, ...stampCols },
                { transaction }
            );
        }
    }
    request.days = dates.length;
    return { skipped };
}

/** Reverse an approved request (cancellation): restore balance, clear leave attendance. */
async function reverseApproval(request, employee, leaveType, { transaction, userId }) {
    const settings = await getSettings(employee.record_company_id, employee.record_client_id, transaction);
    const year = leaveYearOf(request.start_date, settings.leave_year_start_month);
    if (leaveType.tracks_balance) {
        const balance = await ensureBalance(employee, leaveType, year, { transaction, userId });
        balance.used = num(Math.max(0, Number(balance.used) - Number(request.days)));
        await balance.save({ transaction });
        await HrLeaveBalanceTransaction.create(
            {
                balance_id: balance.id,
                employee_id: employee.id,
                leave_type_id: leaveType.id,
                year,
                type: 'reversal',
                days: request.days,
                leave_request_id: request.id,
                reason: 'Approved leave cancelled',
                record_client_id: employee.record_client_id,
                record_company_id: employee.record_company_id,
                added_by: userId,
            },
            { transaction }
        );
    }
    await HrAttendance.destroy({ where: { leave_request_id: request.id, source: 'leave' }, transaction });
}

async function loadType(id, transaction) {
    return HrLeaveType.findByPk(id, { transaction });
}

module.exports = {
    ACTIVE_STATUSES,
    leaveYearOf,
    remainingOf,
    accruedOf,
    availableOf,
    countLeaveDays,
    ensureBalance,
    validateRequest,
    applyApproval,
    reverseApproval,
    loadType,
};
