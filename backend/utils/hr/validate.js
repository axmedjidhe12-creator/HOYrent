const { HrError } = require('./hrAccess');
const { isDate, isTime } = require('./workCalendar');

const empty = (v) => v === undefined || v === null || (typeof v === 'string' && v.trim() === '');

/** Server-side validators. Every HR write passes through these — client values are never trusted. */
const v = {
    str(value, { field = 'Field', required = false, max = 255 } = {}) {
        if (empty(value)) {
            if (required) throw new HrError(`${field} is required`);
            return null;
        }
        const s = String(value).trim().replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g, '');
        if (s.length > max) throw new HrError(`${field} must be at most ${max} characters`);
        return s;
    },
    text(value, opts = {}) {
        return v.str(value, { max: 5000, ...opts });
    },
    email(value, { field = 'Email', required = false } = {}) {
        const s = v.str(value, { field, required, max: 160 });
        if (s && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(s)) throw new HrError(`${field} must be a valid email address`);
        return s ? s.toLowerCase() : s;
    },
    phone(value, { field = 'Phone', required = false } = {}) {
        const s = v.str(value, { field, required, max: 30 });
        if (s && !/^[+\d][\d\s\-()]{5,29}$/.test(s)) throw new HrError(`${field} must be a valid phone number`);
        return s;
    },
    date(value, { field = 'Date', required = false } = {}) {
        if (empty(value)) {
            if (required) throw new HrError(`${field} is required`);
            return null;
        }
        const s = String(value).slice(0, 10);
        if (!isDate(s)) throw new HrError(`${field} must be a valid date (YYYY-MM-DD)`);
        return s;
    },
    time(value, { field = 'Time', required = false } = {}) {
        if (empty(value)) {
            if (required) throw new HrError(`${field} is required`);
            return null;
        }
        const s = String(value).slice(0, 5);
        if (!isTime(s)) throw new HrError(`${field} must be a valid time (HH:MM)`);
        return s;
    },
    oneOf(value, list, { field = 'Value', required = false } = {}) {
        if (empty(value)) {
            if (required) throw new HrError(`${field} is required`);
            return null;
        }
        if (!list.includes(value)) throw new HrError(`${field} must be one of: ${list.join(', ')}`);
        return value;
    },
    id(value, { field = 'Id', required = false } = {}) {
        if (empty(value)) {
            if (required) throw new HrError(`${field} is required`);
            return null;
        }
        const n = Number(value);
        if (!Number.isInteger(n) || n <= 0) throw new HrError(`${field} is invalid`);
        return n;
    },
    int(value, { field = 'Value', min = 0, max = 100000, required = false } = {}) {
        if (empty(value)) {
            if (required) throw new HrError(`${field} is required`);
            return null;
        }
        const n = Number(value);
        if (!Number.isInteger(n) || n < min || n > max) throw new HrError(`${field} must be a whole number between ${min} and ${max}`);
        return n;
    },
    num(value, { field = 'Value', min = 0, max = 1e12, required = false } = {}) {
        if (empty(value)) {
            if (required) throw new HrError(`${field} is required`);
            return null;
        }
        const n = Number(value);
        if (!Number.isFinite(n) || n < min || n > max) throw new HrError(`${field} must be a number between ${min} and ${max}`);
        return n;
    },
    bool(value, fallback = false) {
        if (value === undefined || value === null || value === '') return fallback;
        return value === true || value === 'true' || value === 1 || value === '1';
    },
    ids(value, { field = 'Ids' } = {}) {
        if (empty(value)) return [];
        const arr = Array.isArray(value) ? value : String(value).split(',');
        return arr.map((x) => v.id(x, { field, required: true }));
    },
};

module.exports = v;
