/**
 * Decimal-safe money helpers. All arithmetic is done in integer minor units
 * (cents); DECIMAL(15,2) strings from MySQL are parsed without float drift.
 */

function toCents(value) {
    if (value === null || value === undefined || value === '') return 0;
    const str = String(value).trim();
    if (!/^-?\d+(\.\d+)?$/.test(str)) {
        const n = Number(str);
        if (!Number.isFinite(n)) throw new Error(`Invalid amount: ${value}`);
        return Math.round(n * 100);
    }
    const negative = str.startsWith('-');
    const [whole, frac = ''] = str.replace('-', '').split('.');
    const fracPadded = (frac + '000').slice(0, 3);
    let cents = Number(whole) * 100 + Number(fracPadded.slice(0, 2));
    if (Number(fracPadded[2]) >= 5) cents += 1; // round half up on the 3rd decimal
    return negative ? -cents : cents;
}

const fromCents = (cents) => (Math.round(cents) / 100).toFixed(2);

/** Round-half-up of cents × rate% (rate may have up to 4 decimals). */
function percentOf(cents, rate) {
    const r = Number(rate) || 0;
    return Math.round((cents * Math.round(r * 10000)) / 1000000);
}

/** amount × numerator / denominator, rounded half up. */
function prorate(cents, numerator, denominator) {
    if (!denominator) return 0;
    return Math.round((cents * numerator) / denominator);
}

/**
 * Progressive brackets. brackets: [{from, to, rate}] in major units, `to` null = no cap.
 * Returns cents.
 */
function bracketAmount(baseCents, brackets = []) {
    if (!Array.isArray(brackets) || baseCents <= 0) return 0;
    let total = 0;
    brackets
        .map((b) => ({
            from: toCents(b.from ?? 0),
            to: b.to === null || b.to === undefined || b.to === '' ? Infinity : toCents(b.to),
            rate: Number(b.rate) || 0,
        }))
        .sort((a, b) => a.from - b.from)
        .forEach(({ from, to, rate }) => {
            if (baseCents <= from) return;
            const slice = Math.min(baseCents, to) - from;
            if (slice > 0) total += percentOf(slice, rate);
        });
    return total;
}

function parseAmount(value, { field = 'Amount', allowZero = true, allowNull = false } = {}) {
    if (value === null || value === undefined || value === '') {
        if (allowNull) return null;
        throw new Error(`${field} is required`);
    }
    const n = Number(value);
    if (!Number.isFinite(n) || n < 0 || (!allowZero && n === 0)) {
        throw new Error(`${field} must be a ${allowZero ? 'non-negative' : 'positive'} number`);
    }
    if (n > 9999999999999) throw new Error(`${field} is too large`);
    return fromCents(toCents(value));
}

module.exports = { toCents, fromCents, percentOf, prorate, bracketAmount, parseAmount };
