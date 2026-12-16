import fs from 'fs/promises';
import fsSync from 'fs';
import path from 'path';
import { AppError } from '../middleware/errorHandler.js';
import { uploadsDir } from '../config/paths.js';
import { getConfig } from '../config/index.js';

// Local-disk replacement for Supabase Storage. Multer already hands
// controllers an in-memory Buffer (storage-agnostic), so only this module's
// internals change - callers keep using the same {path, publicUrl} shape.

export const uploadFile = async (bucket, filePath, buffer) => {
  const fullPath = path.join(uploadsDir, bucket, filePath);
  await fs.mkdir(path.dirname(fullPath), { recursive: true });
  await fs.writeFile(fullPath, buffer);

  return { path: filePath, publicUrl: getPublicUrl(bucket, filePath) };
};

export const deleteFile = async (bucket, filePath) => {
  const fullPath = path.join(uploadsDir, bucket, filePath);
  try {
    await fs.unlink(fullPath);
  } catch (err) {
    if (err.code !== 'ENOENT') throw err;
  }
  return { success: true };
};

export const getPublicUrl = (bucket, filePath) => {
  const { port } = getConfig();
  return `http://localhost:${port}/uploads/${bucket}/${filePath}`;
};

export const listFiles = (bucket, subPath = '') => {
  const dir = path.join(uploadsDir, bucket, subPath);
  if (!fsSync.existsSync(dir)) return [];
  return fsSync.readdirSync(dir);
};

export const generateUniqueFileName = (originalName) => {
  const timestamp = Date.now();
  const randomStr = Math.random().toString(36).substring(2, 8);
  const ext = originalName.split('.').pop();
  const nameWithoutExt = originalName.replace(/\.[^/.]+$/, '');
  const sanitized = nameWithoutExt.replace(/[^a-z0-9]/gi, '_').toLowerCase();
  return `${sanitized}_${timestamp}_${randomStr}.${ext}`;
};

export const validateImageFile = (file, maxSizeMB = 5) => {
  const allowedTypes = ['image/jpeg', 'image/jpg', 'image/png', 'image/webp'];
  const maxSizeBytes = maxSizeMB * 1024 * 1024;

  if (!file) throw new AppError('No file provided', 400);
  if (!allowedTypes.includes(file.mimetype)) {
    throw new AppError('Invalid file type. Only JPEG, PNG, and WebP are allowed', 400);
  }
  if (file.size > maxSizeBytes) {
    throw new AppError(`File too large. Maximum size is ${maxSizeMB}MB`, 400);
  }
  return true;
};
