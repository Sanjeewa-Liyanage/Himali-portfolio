import { readImage } from '@/lib/images';

export const dynamic = 'force-dynamic';

// Serves images uploaded on Netlify (stored in Netlify Blobs).
export async function GET(_request: Request, { params }: { params: Promise<{ key: string }> }) {
  const { key } = await params;
  const image = await readImage(key);
  if (!image) return new Response('Not found', { status: 404 });
  return new Response(image.data, {
    headers: {
      'Content-Type': image.type,
      // Keys are unique per upload, so the bytes never change.
      'Cache-Control': 'public, max-age=31536000, immutable',
      'X-Content-Type-Options': 'nosniff',
    },
  });
}
