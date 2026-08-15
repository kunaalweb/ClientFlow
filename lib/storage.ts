import 'server-only';
import { promises as fs } from 'fs';
import path from 'path';
import { put, del } from '@vercel/blob';
import { randomBytes } from 'crypto';

export interface StoredFile {
  url: string;
  storageKey: string | null;
  size: number;
}

const LOCAL_UPLOAD_DIR = path.join(process.cwd(), 'public', 'uploads');

function sanitizeFilename(name: string): string {
  const base = path.basename(name).replace(/[^a-zA-Z0-9._-]/g, '_');
  return `${Date.now()}-${randomBytes(4).toString('hex')}-${base}`;
}

function provider(): 'local' | 'vercel-blob' {
  return process.env.STORAGE_PROVIDER === 'vercel-blob' ? 'vercel-blob' : 'local';
}

/**
 * Save an uploaded file to the configured storage provider and return
 * the public URL plus the key needed to delete it later.
 */
export async function saveFile(buffer: Buffer, filename: string): Promise<StoredFile> {
  const safeName = sanitizeFilename(filename);

  if (provider() === 'vercel-blob') {
    const blob = await put(safeName, buffer, { access: 'public' });
    return { url: blob.url, storageKey: blob.url, size: buffer.length };
  }

  await fs.mkdir(LOCAL_UPLOAD_DIR, { recursive: true });
  const filePath = path.join(LOCAL_UPLOAD_DIR, safeName);
  await fs.writeFile(filePath, buffer);
  return { url: `/uploads/${safeName}`, storageKey: safeName, size: buffer.length };
}

/**
 * Delete a previously uploaded file from the configured storage provider.
 */
export async function deleteFile(storageKey: string | null): Promise<void> {
  if (!storageKey) return;

  if (provider() === 'vercel-blob') {
    await del(storageKey);
    return;
  }

  const filePath = path.join(LOCAL_UPLOAD_DIR, path.basename(storageKey));
  try {
    await fs.unlink(filePath);
  } catch {
    // File may already be gone; nothing to do
  }
}
