const crypto = require('crypto');
const jwt = require('jsonwebtoken');
const User = require('../models/User');

// Refresh tokens (the long login) are stored only as a SHA-256 fingerprint: reading the
// database gives nobody a working login. Each use of a token gives a new one (rotation), and
// the one before keeps working for a short moment only, for answers that cross on the way
// (two browser tabs, a reply lost to a weak signal). A token older than that coming back means
// someone holds a copy, so the account is signed out everywhere.
const GRACE_MS = 2 * 60 * 1000;

const hashToken = (token) => crypto.createHash('sha256').update(String(token)).digest('hex');

const sameHash = (a, b) =>
    typeof a === 'string' && typeof b === 'string' && a.length === b.length && a.length > 0 &&
    crypto.timingSafeEqual(Buffer.from(a), Buffer.from(b));

// The random id makes two tokens for the same person in the same second different.
const signRefreshToken = (userId) =>
    jwt.sign({ id: userId, jti: crypto.randomBytes(16).toString('hex') }, process.env.REFRESH_TOKEN_SECRET, {
        expiresIn: process.env.REFRESH_TOKEN_EXPIRES_IN,
        algorithm: 'HS256',
    });

/** The user id in a refresh token, or null when it is not one of ours or has run out. */
const refreshTokenUserId = (token) => {
    if (!token || typeof token !== 'string') return null;
    try {
        const decoded = jwt.verify(token, process.env.REFRESH_TOKEN_SECRET, { algorithms: ['HS256'] });
        return decoded?.id ?? null;
    } catch {
        return null;
    }
};

const durationMs = (text = '') => {
    const value = parseInt(text, 10);
    const unit = { s: 1000, m: 60 * 1000, h: 60 * 60 * 1000, d: 24 * 60 * 60 * 1000 }[String(text).slice(-1)];
    if (!value || !unit) throw new Error('REFRESH_TOKEN_EXPIRES_IN must look like 30d, 12h, 90m or 600s');
    return value * unit;
};

const setRefreshCookie = (res, token) =>
    res.cookie('rt', token, {
        httpOnly: true,
        secure: process.env.NODE_ENV === 'production',
        maxAge: durationMs(process.env.REFRESH_TOKEN_EXPIRES_IN),
    });

/** A new login: the token's fingerprint is stored on `user` (saved by the caller) and any older one is forgotten. */
const startSession = (user) => {
    const token = signRefreshToken(user.id);
    user.refresh_token = hashToken(token);
    user.previous_refresh_token = '';
    user.refresh_rotated_at = null;
    return token;
};

/** Signs the account out on every device. */
const endSessions = (userId) =>
    User.update({ refresh_token: '', previous_refresh_token: '', refresh_rotated_at: null }, { where: { id: userId } });

/**
 * How `token` stands for `user`: 'current'; 'recent' (the one just replaced, within the grace);
 * 'reused' (replaced earlier: a copy is in use); or null (unknown, e.g. signed out or signed in elsewhere).
 */
const tokenStanding = (user, token) => {
    const hash = hashToken(token);
    if (sameHash(user.refresh_token, hash)) return 'current';
    if (!sameHash(user.previous_refresh_token, hash)) return null;
    const rotatedAt = user.refresh_rotated_at ? new Date(user.refresh_rotated_at).getTime() : 0;
    return Date.now() - rotatedAt < GRACE_MS ? 'recent' : 'reused';
};

/**
 * Replaces the token: returns the new one, or null when another request replaced it first.
 * Only one of two requests at the same moment wins, so the stored token and the one given out agree.
 * A 'recent' token (its answer was lost) gets a new one too; the grace is not extended by it.
 */
const rotateSession = async (user, standing) => {
    const token = signRefreshToken(user.id);
    const where = { id: user.id, refresh_token: user.refresh_token };
    const changes =
        standing === 'current'
            ? { refresh_token: hashToken(token), previous_refresh_token: user.refresh_token, refresh_rotated_at: new Date() }
            : { refresh_token: hashToken(token) };
    if (standing !== 'current') where.previous_refresh_token = user.previous_refresh_token;
    const [changed] = await User.update(changes, { where });
    return changed ? token : null;
};

module.exports = {
    hashToken,
    refreshTokenUserId,
    setRefreshCookie,
    startSession,
    endSessions,
    tokenStanding,
    rotateSession,
};
