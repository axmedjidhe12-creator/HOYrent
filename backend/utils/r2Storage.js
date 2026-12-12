const fs = require('fs');
const path = require('path');
const { S3Client, PutObjectCommand, DeleteObjectCommand } = require('@aws-sdk/client-s3');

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
    return `${base}/${key}`;
  }

  if (req) {
    return `${req.protocol}://${req.get('host')}/${key}`;
  }
  return `/${key}`;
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

/**
 * Upload an express-fileupload file to R2 (or local fallback).
 * @returns {{ filename, filepath, mimetype, size, type, key }}
 */
const uploadFile = async (file, folder, options = {}) => {
  if (!file) {
    throw new Error('No file provided');
  }

  const key = buildKey(folder, file.name, options.suffix ?? '');
  const filepath = `/${key}`;

  if (isR2Enabled()) {
    const body = getFileBody(file);
    try {
      await getClient().send(
        new PutObjectCommand({
          Bucket: process.env.R2_BUCKET_NAME,
          Key: key,
          Body: body,
          ContentType: file.mimetype || 'application/octet-stream',
          ContentLength: body.length,
        })
      );
    } catch (err) {
      console.error('R2 upload failed:', err?.name || err?.Code, err?.message || err);
      throw err;
    }
    cleanupTemp(file);
    return {
      filename: file.name,
      filepath,
      mimetype: file.mimetype,
      size: file.size ?? body.length,
      type: 'r2',
      key,
    };
  }

  const localPath = path.join('./files', key);
  fs.mkdirSync(path.dirname(localPath), { recursive: true });
  await file.mv(localPath);
  return {
    filename: file.name,
    filepath,
    mimetype: file.mimetype,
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
