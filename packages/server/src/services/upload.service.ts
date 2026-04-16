import { mkdir } from 'node:fs/promises';
import { join } from 'node:path';
import { createWriteStream } from 'node:fs';
import { pipeline } from 'node:stream/promises';
import { v4 as uuidv4 } from 'uuid';
import type { MultipartFile } from '@fastify/multipart';
import { config } from '../config.js';

const MAX_FILE_SIZE = 5 * 1024 * 1024; // 5MB
const ALLOWED_MIMES = ['image/jpeg', 'image/png', 'image/gif', 'image/webp', 'image/avif'];

let dirReady = false;

async function ensureUploadDir(): Promise<void> {
  if (dirReady) return;
  await mkdir(config.uploadDir, { recursive: true });
  dirReady = true;
}

export async function saveUpload(file: MultipartFile): Promise<string> {
  // Validate mime type
  if (!ALLOWED_MIMES.includes(file.mimetype)) {
    throw new Error(`Unsupported file type: ${file.mimetype}. Allowed: ${ALLOWED_MIMES.join(', ')}`);
  }

  await ensureUploadDir();

  // Generate unique filename
  const ext = file.filename.split('.').pop() || 'jpg';
  const filename = `${uuidv4()}.${ext}`;
  const filepath = join(config.uploadDir, filename);

  // Stream to disk
  const writeStream = createWriteStream(filepath);

  // Use pipeline for proper stream handling
  await pipeline(file.file, writeStream);

  // Check size after write
  if (file.file.bytesRead > MAX_FILE_SIZE) {
    // Clean up oversized file
    const { unlink } = await import('node:fs/promises');
    await unlink(filepath).catch(() => {});
    throw new Error(`File exceeds maximum size of ${MAX_FILE_SIZE / 1024 / 1024}MB`);
  }

  return `/uploads/${filename}`;
}
