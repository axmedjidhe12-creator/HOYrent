const crypto = require('crypto');

// Profile photos are personal. Their links carry a signature that only this server can make,
// so a photo opens only through a link the server handed out, in an answer that already checked
// who may see it. A link stops working one or two days later; the same link is handed out all
// day (UTC), so browsers and the app can keep the picture in their cache.
const SIGNED_FOLDERS = ['uploads/users/profile/'];
const DAY_SECONDS = 24 * 60 * 60;

/** `key` is a stored path without its leading slash, e.g. uploads/users/profile/123--a.jpg. */
const needsSignature = (key) => SIGNED_FOLDERS.some((folder) => String(key).startsWith(folder));

// A key of its own, made from the access-token secret, so that no new setting is needed.
const signingKey = () => {
    const secret = process.env.ACCESS_TOKEN_SECRET;
    if (!secret) throw new Error('ACCESS_TOKEN_SECRET is not set');
    return crypto.createHmac('sha256', secret).update('hoyrent media links').digest();
};

const signature = (key, expires) =>
    crypto.createHmac('sha256', signingKey()).update(`${key}\n${expires}`).digest('base64url');

/** The query string that opens `key` until the end of tomorrow (UTC). */
const signedQuery = (key) => {
    const expires = (Math.floor(Date.now() / 1000 / DAY_SECONDS) + 2) * DAY_SECONDS;
    return `exp=${expires}&sig=${signature(key, expires)}`;
};

/** Seconds the link to `key` still works, or 0 when its signature is missing, wrong or out of date. */
const secondsLeft = (key, query) => {
    const exp = query?.exp;
    const sig = query?.sig;
    if (typeof exp !== 'string' || !/^\d{1,12}$/.test(exp) || typeof sig !== 'string') return 0;
    const left = Number(exp) - Math.floor(Date.now() / 1000);
    if (left <= 0) return 0;
    const given = Buffer.from(sig);
    const expected = Buffer.from(signature(key, exp));
    return given.length === expected.length && crypto.timingSafeEqual(given, expected) ? left : 0;
};

module.exports = { needsSignature, signedQuery, secondsLeft };
