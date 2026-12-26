const fs = require('fs');
const path = require('path');
const { S3Client, PutObjectCommand, DeleteObjectCommand } = require('@aws-sdk/client-s3');
const { needsSignature, signedQuery } = require('./mediaLinks');

const FOLDERS = {
  USER_PROFILE: 'uploads/users/profile',
  LANDLORDS: 'uploads/landlords',
  PROPERTIES: 'uploads/properties',
  COMMON: 'uploads/common',
};

const isR2Enabled = () =>
  Boolean(
    process.env.R2_ACCOUNT_ID &&
      process.env.R2_ACCESS_KEY_ID &&
      process.env.R2_SECRET_ACCESS_KEY &&
      process.env.R2_BUCKET_NAME
  );

const getPublicBaseUrl = () => {
  const raw = (process.env.R2_PUBLIC_URL || '').replace(/\/$/, '');
  if (!raw) return '';
  // The S3 API host is not publicly readable — ignore it if misconfigured
  if (raw.includes('.r2.cloudflarestorage.com')) {
    console.warn(
      'R2_PUBLIC_URL looks like the S3 API endpoint. Use your R2.dev public URL (https://pub-xxxx.r2.dev) or a custom domain instead.'
    );
    return '';
  }
  return raw;
};

let client;

const getClient = () => {
  if (!client) {
    client = new S3Client({
      region: 'auto',
      endpoint: `https://${process.env.R2_ACCOUNT_ID}.r2.cloudflarestorage.com`,
      credentials: {
        accessKeyId: process.env.R2_ACCESS_KEY_ID,
        secretAccessKey: process.env.R2_SECRET_ACCESS_KEY,
      },
      // Required for Cloudflare R2 — newer AWS SDK checksum defaults are not supported
      requestChecksumCalculation: 'WHEN_REQUIRED',
      responseChecksumValidation: 'WHEN_REQUIRED',
    });
  }
  return client;
};

const sanitizeFileName = (name) =>
  String(name || 'file')
    .replace(/\s+/g, '_')
    .replace(/[^a-zA-Z0-9._-]/g, '');

const toObjectKey = (filepath) => {
  if (!filepath) return null;
  if (/^https?:\/\//i.test(filepath)) {
    const base = getPublicBaseUrl();
    if (base && filepath.startsWith(base)) {
      return filepath.slice(base.length).replace(/^\//, '');
    }
    try {
      return new URL(filepath).pathname.replace(/^\//, '');
    } catch {
      return null;
    }
  }
  return String(filepath).replace(/^\//, '');
};

/** Absolute URL for a stored filepath (R2 public URL or local API host). */
const resolveMediaUrl = (filepath, req) => {
  if (!filepath) return null;
  if (/^https?:\/\//i.test(filepath)) return filepath;

  const key = String(filepath).replace(/^\//, '');
  const base = getPublicBaseUrl();
  if (base) {
    // A public R2 bucket shows its files to anyone: profile photos there are not protected.
    return `${base}/${key}`;
  }

  // Profile photos open only through a signed link (see mediaLinks.js).
  const signed = needsSignature(key) ? `?${signedQuery(key)}` : '';
  if (req) {
    return `${req.protocol}://${req.get('host')}/${key}${signed}`;
  }
  return `/${key}${signed}`;
};

const buildKey = (folder, originalName, suffix = '') => {
  const safe = sanitizeFileName(originalName);
  const stamp = `${Date.now()}${suffix ? `-${suffix}` : ''}`;
  return `${folder}/${stamp}--${safe}`;
};

const cleanupTemp = (file) => {
  if (file?.tempFilePath && fs.existsSync(file.tempFilePath)) {
    fs.unlink(file.tempFilePath, () => {});
  }
};

/** Prefer a Buffer so R2 gets ContentLength and avoids stream checksum retries. */
const getFileBody = (file) => {
  if (file.data && Buffer.isBuffer(file.data) && file.data.length) {
    return file.data;
  }
  if (file.tempFilePath && fs.existsSync(file.tempFilePath)) {
    return fs.readFileSync(file.tempFilePath);
  }
  if (file.data) {
    return Buffer.isBuffer(file.data) ? file.data : Buffer.from(file.data);
  }
  throw new Error('Upload file has no readable data');
};

const PICTURES = [
  { mimetype: 'image/jpeg', extensions: ['.jpg', '.jpeg'], matches: (head) => head.subarray(0, 3).toString('hex') === 'ffd8ff' },
  { mimetype: 'image/png', extensions: ['.png'], matches: (head) => head.subarray(0, 4).toString('hex') === '89504e47' },
  { mimetype: 'image/gif', extensions: ['.gif'], matches: (head) => head.subarray(0, 4).toString() === 'GIF8' },
  {
    mimetype: 'image/webp',
    extensions: ['.webp'],
    matches: (head) => head.subarray(0, 4).toString() === 'RIFF' && head.subarray(8, 12).toString() === 'WEBP',
  },
  { mimetype: 'image/avif', extensions: ['.avif'], matches: (head) => head.subarray(4, 12).toString() === 'ftypavif' },
];

const readHead = (file) => {
  if (file.data?.length) return file.data.subarray(0, 12);
  const head = Buffer.alloc(12);
  const handle = fs.openSync(file.tempFilePath, 'r');
  fs.readSync(handle, head, 0, 12, 0);
  fs.closeSync(handle);
  return head;
};

/**
 * What the file really is, going by its first bytes and not by what the sender calls it.
 * The extension decides how a browser treats the file later, so it is corrected to match.
 */
const checkPicture = (file) => {
  const head = readHead(file);
  const picture = PICTURES.find((candidate) => candidate.matches(head));
  if (!picture) {
    cleanupTemp(file);
    throw new Error('Only JPG, PNG, WEBP, GIF and AVIF pictures can be uploaded');
  }
  const name = String(file.name || 'picture');
  const extension = path.extname(name).toLowerCase();
  return {
    mimetype: picture.mimetype,
    name: picture.extensions.includes(extension)
      ? name
      : `${name.slice(0, name.length - extension.length)}${picture.extensions[0]}`,
  };
};

/**
 * Upload an express-fileupload file to R2 (or local fallback).
 * @returns {{ filename, filepath, mimetype, size, type, key }}
 */
const uploadFile = async (file, folder, options = {}) => {
  if (!file) {
    throw new Error('No file provided');
  }

  const { name, mimetype } = checkPicture(file);
  const key = buildKey(folder, name, options.suffix ?? '');
  const filepath = `/${key}`;

  if (isR2Enabled()) {
    const body = getFileBody(file);
    try {
      await getClient().send(
        new PutObjectCommand({
          Bucket: process.env.R2_BUCKET_NAME,
          Key: key,
          Body: body,
          ContentType: mimetype,
          ContentLength: body.length,
        })
      );
    } catch (err) {
      console.error('R2 upload failed:', err?.name || err?.Code, err?.message || err);
      throw err;
    }
    cleanupTemp(file);
    return {
      filename: name,
      filepath,
      mimetype,
      size: file.size ?? body.length,
      type: 'r2',
      key,
    };
  }

  const localPath = path.join('./files', key);
  fs.mkdirSync(path.dirname(localPath), { recursive: true });
  await file.mv(localPath);
  return {
    filename: name,
    filepath,
    mimetype,
    size: file.size,
    type: 'localStorage',
    key,
  };
};

const deleteObject = async (filepath) => {
  const key = toObjectKey(filepath);
  if (!key) return;

  if (isR2Enabled()) {
    try {
      await getClient().send(
        new DeleteObjectCommand({
          Bucket: process.env.R2_BUCKET_NAME,
          Key: key,
        })
      );
    } catch (err) {
      console.error('R2 delete failed:', err?.message || err);
    }
    return;
  }

  const localPath = path.join('files', key);
  if (fs.existsSync(localPath)) {
    fs.unlink(localPath, () => {});
  }
};

module.exports = {
  FOLDERS,
  isR2Enabled,
  resolveMediaUrl,
  uploadFile,
  deleteObject,
  toObjectKey,
};
