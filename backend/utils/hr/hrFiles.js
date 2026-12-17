const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const { HrError } = require('./hrAccess');

/**
 * Private HR file storage. Files live in backend/storage/hr — outside the
 * `files/` folder that Express serves statically — and are only streamed
 * through authorised routes. Landlord documents use the same storage, in the
 * `landlords` folder, behind the landlord routes.
 */
const ROOT = process.env.HR_STORAGE_DIR || path.join(__dirname, '..', '..', 'storage', 'hr');

const ALLOWED = {
    'application/pdf': '.pdf',
    'image/jpeg': '.jpg',
    'image/png': '.png',
    'image/webp': '.webp',
    'application/msword': '.doc',
    'application/vnd.openxmlformats-officedocument.wordprocessingml.document': '.docx',
};
const MAX_BYTES = 10 * 1024 * 1024;

// Magic-number check so a renamed executable cannot pass as a PDF/image.
function sniff(buffer) {
    if (!buffer || buffer.length < 4) return null;
    const hex = buffer.subarray(0, 8).toString('hex');
    if (hex.startsWith('25504446')) return 'application/pdf';
    if (hex.startsWith('ffd8ff')) return 'image/jpeg';
    if (hex.startsWith('89504e47')) return 'image/png';
    if (buffer.subarray(0, 4).toString() === 'RIFF' && buffer.subarray(8, 12).toString() === 'WEBP') return 'image/webp';
    if (hex.startsWith('d0cf11e0')) return 'application/msword';
    if (hex.startsWith('504b0304')) return 'application/vnd.openxmlformats-officedocument.wordprocessingml.document';
    return null;
}

function readHead(file) {
    if (file?.data && file.data.length) return file.data.subarray(0, 16);
    if (file?.tempFilePath && fs.existsSync(file.tempFilePath)) {
        const fd = fs.openSync(file.tempFilePath, 'r');
        const buf = Buffer.alloc(16);
        fs.readSync(fd, buf, 0, 16, 0);
        fs.closeSync(fd);
        return buf;
    }
    return null;
}

function getUpload(req, field = 'file') {
    const entry = req.files?.[field];
    if (!entry) return null;
    return Array.isArray(entry) ? entry[0] : entry;
}

async function savePrivateFile(file, folder = 'documents') {
    if (!file) throw new HrError('A file is required');
    // Rejected uploads must not linger in the temp folder, which sits inside the public directory.
    const discard = (message) => {
        if (file.tempFilePath) fs.rm(file.tempFilePath, { force: true }, () => {});
        throw new HrError(message);
    };
    if (file.size > MAX_BYTES) discard('File is larger than 10 MB');
    const detected = sniff(readHead(file));
    if (!detected || !ALLOWED[detected]) {
        discard('Only PDF, JPG, PNG, WEBP, DOC and DOCX files are allowed');
    }
    // DOCX is a zip container; accept it only when the client also says it is a Word file.
    if (detected === 'application/vnd.openxmlformats-officedocument.wordprocessingml.document' && !/\.docx$/i.test(file.name)) {
        discard('Unsupported file type');
    }
    const key = path.posix.join(folder, `${Date.now()}-${crypto.randomBytes(12).toString('hex')}${ALLOWED[detected]}`);
    const dest = path.join(ROOT, key);
    fs.mkdirSync(path.dirname(dest), { recursive: true });
    await file.mv(dest);
    return {
        storage_key: key,
        original_name: String(file.name || 'document').replace(/[^\w.\- ()]/g, '_').slice(0, 200),
        mimetype: detected,
        size: file.size,
    };
}

function resolvePrivatePath(key) {
    const full = path.resolve(ROOT, key || '');
    if (!full.startsWith(path.resolve(ROOT) + path.sep)) throw new HrError('Invalid file path', 400);
    if (!fs.existsSync(full)) throw new HrError('File not found', 404);
    return full;
}

function sendPrivateFile(res, key, originalName, mimetype) {
    const full = resolvePrivatePath(key);
    res.setHeader('Content-Type', mimetype || 'application/octet-stream');
    res.setHeader('Cache-Control', 'private, no-store');
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Content-Disposition', `attachment; filename="${encodeURIComponent(originalName || 'document')}"`);
    fs.createReadStream(full).pipe(res);
}

function removePrivateFile(key) {
    try {
        const full = resolvePrivatePath(key);
        fs.unlink(full, () => {});
    } catch {
        /* already gone */
    }
}

module.exports = { getUpload, savePrivateFile, sendPrivateFile, removePrivateFile };
