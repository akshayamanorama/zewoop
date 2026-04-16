import { mkdir, readFile, unlink } from 'node:fs/promises';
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

/**
 * Verify actual file type by reading magic bytes from the file header.
 * Returns true if the file matches a known image type.
 */
async function verifyMagicBytes(filepath: string): Promise<boolean> {
  const buffer = Buffer.alloc(12);
  const fileHandle = await import('node:fs/promises').then((fs) => fs.open(filepath, 'r'));
  try {
    await fileHandle.read(buffer, 0, 12, 0);
  } finally {
    await fileHandle.close();
  }

  // JPEG: FF D8 FF
  if (buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff) {
    return true;
  }

  // PNG: 89 50 4E 47
  if (buffer[0] === 0x89 && buffer[1] === 0x50 && buffer[2] === 0x4e && buffer[3] === 0x47) {
    return true;
  }

  // GIF: 47 49 46
  if (buffer[0] === 0x47 && buffer[1] === 0x49 && buffer[2] === 0x46) {
    return true;
  }

  // WebP: RIFF....WEBP (52 49 46 46 at 0, 57 45 42 50 at 8)
  if (
    buffer[0] === 0x52 &&
    buffer[1] === 0x49 &&
    buffer[2] === 0x46 &&
    buffer[3] === 0x46 &&
    buffer[8] === 0x57 &&
    buffer[9] === 0x45 &&
    buffer[10] === 0x42 &&
    buffer[11] === 0x50
  ) {
    return true;
  }

  return false;
}

export async function saveUpload(file: MultipartFile): Promise<string> {
  // Validate mime type (initial check based on Content-Type header)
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
    await unlink(filepath).catch(() => {});
    throw new Error(`File exceeds maximum size of ${MAX_FILE_SIZE / 1024 / 1024}MB`);
  }

  // Verify actual file type via magic bytes
  const isValidImage = await verifyMagicBytes(filepath);
  if (!isValidImage) {
    await unlink(filepath).catch(() => {});
    throw new Error('File content does not match a supported image type (JPEG, PNG, GIF, WebP)');
  }

  return `/uploads/${filename}`;
}
