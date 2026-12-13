import { getStore } from '@netlify/blobs';
import { randomUUID } from 'crypto';
import fs from 'fs/promises';
import path from 'path';

// Image uploads from the admin control panel.
//  - Local development: written to public/uploads and served as static files.
//  - Netlify: stored in the "portfolio-images" blob store and served by /api/images/[key].

const IS_NETLIFY = process.env.NETLIFY === 'true' || process.env.NETLIFY_BLOBS_CONTEXT;
const LOCAL_DIR = path.join(process.cwd(), 'public', 'uploads');
const STORE = 'portfolio-images';

export const MAX_IMAGE_BYTES = 5 * 1024 * 1024;

/** Raster types only: SVG is excluded because it can carry script. */
export const IMAGE_TYPES: Record<string, string> = {
  'image/jpeg': 'jpg',
  'image/png': 'png',
  'image/webp': 'webp',
  'image/gif': 'gif',
  'image/avif': 'avif',
};

/** Checks the file's leading bytes so a renamed non-image is rejected. */
export function sniffImage(bytes: Uint8Array): string | null {
  const b = bytes;
  if (b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff) return 'image/jpeg';
  if (b[0] === 0x89 && b[1] === 0x50 && b[2] === 0x4e && b[3] === 0x47) return 'image/png';
  if (b[0] === 0x47 && b[1] === 0x49 && b[2] === 0x46) return 'image/gif';
  const ascii = (from: number, to: number) => String.fromCharCode(...b.slice(from, to));
  if (ascii(0, 4) === 'RIFF' && ascii(8, 12) === 'WEBP') return 'image/webp';
  if (ascii(4, 8) === 'ftyp' && /avi[fs]/.test(ascii(8, 12))) return 'image/avif';
  return null;
}

/** Stores an image and returns the URL the site should use for it. */
export async function saveImage(bytes: Uint8Array, type: string, prefix: string) {
  const ext = IMAGE_TYPES[type];
  const safePrefix = prefix.replace(/[^a-z0-9-]/gi, '').slice(0, 24) || 'image';
  const key = `${safePrefix}-${Date.now()}-${randomUUID().slice(0, 8)}.${ext}`;

  if (IS_NETLIFY) {
    const store = getStore(STORE);
    const copy = new Uint8Array(bytes);
    await store.set(key, copy.buffer as ArrayBuffer, { metadata: { type } });
    return `/api/images/${key}`;
  }

  await fs.mkdir(LOCAL_DIR, { recursive: true });
  await fs.writeFile(path.join(LOCAL_DIR, key), bytes);
  return `/uploads/${key}`;
}

/** Reads an image stored in Netlify Blobs. Returns null when missing or not on Netlify. */
export async function readImage(key: string) {
  if (!IS_NETLIFY || !/^[a-z0-9-]+\.[a-z]+$/i.test(key)) return null;
  const store = getStore(STORE);
  const result = await store.getWithMetadata(key, { type: 'arrayBuffer' });
  if (!result) return null;
  const type = typeof result.metadata?.type === 'string' ? result.metadata.type : 'application/octet-stream';
  return { data: result.data, type };
}
