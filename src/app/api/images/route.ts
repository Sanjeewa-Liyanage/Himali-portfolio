import { NextResponse } from 'next/server';
import { IMAGE_TYPES, MAX_IMAGE_BYTES, saveImage, sniffImage } from '@/lib/images';

export const dynamic = 'force-dynamic';

const ADMIN_PASSKEY = process.env.ADMIN_PASSKEY || 'sudo';

// POST multipart form data: "file" (image) and optional "prefix" (e.g. "profile", project id).
export async function POST(request: Request) {
  if (request.headers.get('Authorization') !== `Bearer ${ADMIN_PASSKEY}`) {
    return NextResponse.json({ error: 'Unauthorized: Invalid Passkey' }, { status: 401 });
  }

  try {
    const form = await request.formData();
    const file = form.get('file');
    if (!(file instanceof File)) {
      return NextResponse.json({ error: 'No file provided' }, { status: 400 });
    }
    if (file.size > MAX_IMAGE_BYTES) {
      return NextResponse.json({ error: 'Image is larger than 5 MB' }, { status: 413 });
    }

    const bytes = new Uint8Array(await file.arrayBuffer());
    const type = sniffImage(bytes);
    if (!type || !IMAGE_TYPES[type]) {
      return NextResponse.json({ error: 'Use a JPEG, PNG, WebP, GIF or AVIF image' }, { status: 415 });
    }

    const prefix = typeof form.get('prefix') === 'string' ? String(form.get('prefix')) : 'image';
    const url = await saveImage(bytes, type, prefix);
    return NextResponse.json({ url });
  } catch (error) {
    console.error('Image upload failed:', error);
    return NextResponse.json({ error: 'Upload failed' }, { status: 500 });
  }
}
