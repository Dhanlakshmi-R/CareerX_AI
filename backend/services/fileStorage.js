import crypto from 'node:crypto';
import fs from 'node:fs/promises';
import path from 'node:path';
import AppError from '../utils/AppError.js';

const EXTENSIONS = {
  pdf: 'pdf',
  docx: 'docx',
};

const storageRoot = path.resolve(
  process.env.RESUME_STORAGE_DIR || path.join(process.cwd(), 'storage', 'resumes')
);

const validateKey = (key) => {
  if (typeof key !== 'string' || !/^[0-9a-fA-F-]{30,90}\.(pdf|docx)$/.test(key)) {
    throw new AppError('Invalid stored file reference', 400);
  }
  return path.join(storageRoot, key);
};

/**
 * Storage abstraction. The local driver keeps files outside any static route.
 * Replace these three functions to move to S3/GridFS without touching controllers.
 */
export const saveResumeFile = async ({ buffer, userId, extension }) => {
  const ext = EXTENSIONS[extension];
  if (!ext) throw new AppError('Unsupported file extension', 400);

  await fs.mkdir(storageRoot, { recursive: true });
  const key = `${userId}-${crypto.randomUUID()}.${ext}`;
  await fs.writeFile(validateKey(key), buffer, { flag: 'wx', mode: 0o600 });
  return key;
};

export const readResumeFile = async (key) => fs.readFile(validateKey(key));

export const deleteResumeFile = async (key) => {
  if (!key) return;
  try {
    await fs.unlink(validateKey(key));
  } catch (error) {
    if (error.code !== 'ENOENT') throw error;
  }
};

export const getStorageInfo = () => ({ driver: 'local', root: storageRoot });
