const { Op } = require('sequelize');
const HrHoliday = require('../../models/HrHoliday');
const HrWorkSchedule = require('../../models/HrWorkSchedule');

const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;
const TIME_RE = /^([01]\d|2[0-3]):[0-5]\d$/;

const isDate = (v) => typeof v === 'string' && DATE_RE.test(v) && !Number.isNaN(Date.parse(`${v}T00:00:00Z`));
const isTime = (v) => typeof v === 'string' && TIME_RE.test(v);

function toDateStr(d) {
    if (!d) return null;
    if (typeof d === 'string') return d.slice(0, 10);
    return new Date(d).toISOString().slice(0, 10);
}

/** Local date (server TZ) as YYYY-MM-DD. */
function today() {
    const d = new Date();
    const pad = (n) => String(n).padStart(2, '0');
    return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

function nowTime() {
    const d = new Date();
    return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
}

function addDays(dateStr, n) {
    const d = new Date(`${dateStr}T00:00:00Z`);
    d.setUTCDate(d.getUTCDate() + n);
    return d.toISOString().slice(0, 10);
}

function* eachDate(start, end) {
    for (let d = start; d <= end; d = addDays(d, 1)) yield d;
}

/** ISO weekday 1 (Mon) … 7 (Sun). */
function isoWeekday(dateStr) {
    const day = new Date(`${dateStr}T00:00:00Z`).getUTCDay();
    return day === 0 ? 7 : day;
}

const minutes = (t) => (isTime(t) ? Number(t.slice(0, 2)) * 60 + Number(t.slice(3)) : null);

function parseWorkDays(schedule) {
    try {
        const days = JSON.parse(schedule?.work_days || '[1,2,3,4,5]');
        const valid = days.map(Number).filter((d) => d >= 1 && d <= 7);
        return new Set(valid.length ? valid : [1, 2, 3, 4, 5]);
    } catch {
        return new Set([1, 2, 3, 4, 5]);
    }
}

const FALLBACK_SCHEDULE = {
    id: null,
    name: 'Standard (Mon–Fri)',
    work_days: '[1,2,3,4,5]',
    start_time: '08:30',
    end_time: '17:30',
    break_minutes: 60,
    grace_minutes: 15,
};

/** Employee's schedule, else the company default, else Mon–Fri 08:30–17:30. */
async function scheduleFor(employee, transaction) {
    if (employee?.schedule_id) {
        const s = await HrWorkSchedule.findByPk(employee.schedule_id, { transaction });
        if (s && s.is_active) return s;
    }
    const def = await HrWorkSchedule.findOne({
        where: { record_company_id: employee?.record_company_id ?? null, is_default: true, is_active: true },
        transaction,
    });
    return def || FALLBACK_SCHEDULE;
}

/** Set of holiday dates (YYYY-MM-DD) for a company within [start, end], recurring ones included. */
async function holidaySet(companyId, start, end, transaction) {
    const rows = await HrHoliday.findAll({
        where: {
            record_company_id: companyId ?? null,
            [Op.or]: [{ date: { [Op.between]: [start, end] } }, { is_recurring: true }],
        },
        transaction,
    });
    const set = new Set();
    const recurring = rows.filter((h) => h.is_recurring).map((h) => toDateStr(h.date).slice(5));
    rows.filter((h) => !h.is_recurring).forEach((h) => set.add(toDateStr(h.date)));
    if (recurring.length) {
        for (const d of eachDate(start, end)) if (recurring.includes(d.slice(5))) set.add(d);
    }
    return set;
}

function isWorkingDay(dateStr, workDays, holidays) {
    return workDays.has(isoWeekday(dateStr)) && !holidays.has(dateStr);
}

function workingDates(start, end, workDays, holidays) {
    if (!start || !end || start > end) return [];
    const out = [];
    for (const d of eachDate(start, end)) if (isWorkingDay(d, workDays, holidays)) out.push(d);
    return out;
}

/** Worked minutes, lateness and default status from check-in/out against a schedule. */
function evaluateAttendance({ check_in, check_out, break_minutes }, schedule) {
    const inMin = minutes(check_in);
    const outMin = minutes(check_out);
    const startMin = minutes(schedule?.start_time) ?? 510;
    const grace = Number(schedule?.grace_minutes ?? 15);
    const brk = break_minutes != null && break_minutes !== '' ? Number(break_minutes) : Number(schedule?.break_minutes ?? 0);
    let worked = 0;
    if (inMin != null && outMin != null) {
        if (outMin < inMin) throw new Error('Check-out time cannot be before check-in time');
        worked = Math.max(0, outMin - inMin - (outMin - inMin > brk ? brk : 0));
    }
    const late = inMin != null && inMin > startMin + grace ? inMin - startMin : 0;
    return { worked_minutes: worked, late_minutes: late, break_minutes: brk, suggestedStatus: late > 0 ? 'late' : 'present' };
}

module.exports = {
    isDate,
    isTime,
    toDateStr,
    today,
    nowTime,
    addDays,
    eachDate,
    isoWeekday,
    parseWorkDays,
    scheduleFor,
    holidaySet,
    isWorkingDay,
    workingDates,
    evaluateAttendance,
    FALLBACK_SCHEDULE,
};
