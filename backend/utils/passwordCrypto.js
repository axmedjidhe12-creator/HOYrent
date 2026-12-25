const crypto = require('crypto');
const fs = require('fs');
const path = require('path');
const bcrypt = require('bcrypt');

/**
 * Passwords and RSA, in two places.
 *
 * On the way here: the website encrypts each password with the public "transit" key, together
 * with a one-time challenge from this server, so a password read off the network cannot be
 * read, and a request read off the network cannot be sent again.
 *
 * In the database: a password is hashed with bcrypt as before, and the hash is then encrypted
 * with the "storage" key. A copy of the database alone gives nothing to guess against, and even
 * with the private key a password is never more than its bcrypt hash: it cannot be decrypted.
 *
 * Both private keys are files in storage/keys (git-ignored). Without the storage key nobody can
 * log in, so it must be backed up. `npm run password-keys` creates missing keys; it never replaces one.
 */

const KEY_DIR = process.env.PASSWORD_KEYS_DIR || path.join(__dirname, '..', 'storage', 'keys');
const KEY_FILES = { transit: 'password-transit.pem', storage: 'password-storage.pem' };
const MODULUS_BITS = 3072;
const OAEP = { padding: crypto.constants.RSA_PKCS1_OAEP_PADDING, oaepHash: 'sha256' };

const STORED_PREFIX = '$rsa1$';
const SENT_PREFIX = '$enc1$';
const CHALLENGE_MS = 10 * 60 * 1000;
const BCRYPT_ROUNDS = 10;

class PasswordError extends Error {}

const keys = {};

/** The key pair of one purpose, read once. Its id names it in what it encrypts. */
const keyPair = (purpose) => {
    if (keys[purpose]) return keys[purpose];
    const file = path.join(KEY_DIR, KEY_FILES[purpose]);
    if (!fs.existsSync(file)) {
        throw new Error(`The password key ${file} is missing. Restore it from the backup, or run "npm run password-keys" on a new installation.`);
    }
    const privateKey = crypto.createPrivateKey(fs.readFileSync(file));
    const publicKey = crypto.createPublicKey(privateKey);
    const der = publicKey.export({ type: 'spki', format: 'der' });
    keys[purpose] = {
        privateKey,
        publicKey,
        publicPem: publicKey.export({ type: 'spki', format: 'pem' }),
        id: crypto.createHash('sha256').update(der).digest('hex').slice(0, 8),
    };
    return keys[purpose];
};

/** Creates the key files that do not exist yet. Returns the ones it created. */
const ensureKeys = () => {
    fs.mkdirSync(KEY_DIR, { recursive: true });
    const created = [];
    for (const [purpose, name] of Object.entries(KEY_FILES)) {
        const file = path.join(KEY_DIR, name);
        if (fs.existsSync(file)) continue;
        const { privateKey } = crypto.generateKeyPairSync('rsa', { modulusLength: MODULUS_BITS });
        fs.writeFileSync(file, privateKey.export({ type: 'pkcs8', format: 'pem' }), { mode: 0o600, flag: 'wx' });
        created.push(file);
        delete keys[purpose];
    }
    return created;
};

// ---- In the database ----

const isStoredEncrypted = (stored) => typeof stored === 'string' && stored.startsWith(STORED_PREFIX);

/** A bcrypt hash, encrypted for the database. */
const encryptStoredHash = (hash) => {
    const { publicKey, id } = keyPair('storage');
    const sealed = crypto.publicEncrypt({ key: publicKey, ...OAEP }, Buffer.from(hash, 'utf8'));
    return `${STORED_PREFIX}${id}$${sealed.toString('base64')}`;
};

const decryptStoredHash = (stored) => {
    const [, , id, sealed] = stored.split('$');
    const { privateKey, id: ownId } = keyPair('storage');
    if (id !== ownId) throw new Error(`A password was stored with storage key ${id}, but the key in use is ${ownId}`);
    return crypto.privateDecrypt({ key: privateKey, ...OAEP }, Buffer.from(sealed, 'base64')).toString('utf8');
};

/** What is stored for a new password. */
const hashPassword = async (password) => encryptStoredHash(await bcrypt.hash(String(password), BCRYPT_ROUNDS));

/**
 * Whether the password is right. `upgrade` is what to store instead, for a hash from before
 * the encryption: such a hash is encrypted the first time its owner logs in.
 */
const verifyPassword = async (password, stored) => {
    if (!stored || typeof password !== 'string') return { ok: false };
    if (isStoredEncrypted(stored)) {
        return { ok: await bcrypt.compare(password, decryptStoredHash(stored)) };
    }
    const ok = await bcrypt.compare(password, stored);
    return { ok, upgrade: ok ? encryptStoredHash(stored) : undefined };
};

// ---- On the way here ----

const challengeSecret = () => `${process.env.ACCESS_TOKEN_SECRET}:password-challenge`;
const sign = (text) => crypto.createHmac('sha256', challengeSecret()).update(text).digest('base64url').slice(0, 22);

/** Challenges already used, until they expire. One server process holds them. */
const usedChallenges = new Map();
const forgetExpired = (now) => {
    for (const [challenge, expires] of usedChallenges) if (expires < now) usedChallenges.delete(challenge);
};

/** What the browser needs to encrypt a password: the public key and a challenge for one request. */
const transitKey = () => {
    const { publicPem, id } = keyPair('transit');
    const expires = (Date.now() + CHALLENGE_MS).toString(36);
    const random = crypto.randomBytes(12).toString('base64url');
    const body = `${expires}.${random}`;
    return { key_id: id, public_key: publicPem, challenge: `${body}.${sign(body)}`, max_bytes: MODULUS_BITS / 8 - 66 };
};

const openSent = (value) => {
    const { privateKey } = keyPair('transit');
    let payload;
    try {
        const text = crypto.privateDecrypt({ key: privateKey, ...OAEP }, Buffer.from(value.slice(SENT_PREFIX.length), 'base64')).toString('utf8');
        payload = JSON.parse(text);
    } catch {
        throw new PasswordError('Your password could not be read. Please try again.');
    }
    if (typeof payload?.p !== 'string' || typeof payload?.c !== 'string') {
        throw new PasswordError('Your password could not be read. Please try again.');
    }
    return payload;
};

const checkChallenge = (challenge, now) => {
    const [expires, random, signature] = challenge.split('.');
    const body = `${expires}.${random}`;
    const expected = sign(body);
    const valid =
        signature?.length === expected.length &&
        crypto.timingSafeEqual(Buffer.from(signature), Buffer.from(expected));
    if (!valid) throw new PasswordError('Your password could not be read. Please try again.');
    if (parseInt(expires, 36) < now) throw new PasswordError('The page waited too long. Please try again.');
    if (usedChallenges.has(challenge)) throw new PasswordError('This request was already sent. Please try again.');
};

/** Whether a password may still arrive unencrypted: the phone app sends them so until it is updated. */
const plainAllowed = () => process.env.PASSWORD_PLAIN_ALLOWED !== 'false';

/**
 * Middleware: the named body fields hold encrypted passwords; each is replaced by the password.
 * All of them must carry the same unused challenge, which is then used up.
 */
const readPasswords = (...fields) => (req, res, next) => {
    try {
        const now = Date.now();
        let challenge = null;
        for (const field of fields) {
            const value = req.body?.[field];
            if (value == null || value === '') continue;
            if (typeof value !== 'string' || !value.startsWith(SENT_PREFIX)) {
                if (!plainAllowed()) throw new PasswordError('Please update the app or reload the page, then try again.');
                continue;
            }
            const payload = openSent(value);
            if (challenge !== null && payload.c !== challenge) {
                throw new PasswordError('Your password could not be read. Please try again.');
            }
            checkChallenge(payload.c, now);
            challenge = payload.c;
            req.body[field] = payload.p;
        }
        if (challenge) {
            forgetExpired(now);
            usedChallenges.set(challenge, parseInt(challenge.split('.')[0], 36));
        }
        next();
    } catch (err) {
        if (err instanceof PasswordError) return res.json({ error: true, message: err.message });
        console.error('Reading a password failed:', err?.message || err);
        return res.status(500).json({ error: true, message: 'Something went wrong' });
    }
};

module.exports = {
    ensureKeys,
    hashPassword,
    verifyPassword,
    encryptStoredHash,
    isStoredEncrypted,
    transitKey,
    readPasswords,
};
