import { getStore } from '@netlify/blobs';
import type { Config } from '@netlify/edge-functions';
import { mediaPath, mediaStoreName, videoChunkBytes, videoIdPattern } from '../../academy/video-config.mjs';

function parseRange(header: string | null, size: number) {
  if (header === null) return { start: 0, end: size - 1 };
  const match = /^bytes=(\d*)-(\d*)$/i.exec(header);
  if (!match || (!match[1] && !match[2])) return null;
  const start = match[1] ? Number(match[1]) : Math.max(0, size - Number(match[2]));
  const end = match[1] && match[2] ? Math.min(size - 1, Number(match[2])) : size - 1;
  return start <= end ? { start, end } : null;
}

function streamRange(store: ReturnType<typeof getStore>, id: string, start: number, end: number) {
  let offset = start;
  let cancelled = false;
  return new ReadableStream<Uint8Array>({
    async pull(controller) {
      const part = Math.floor(offset / videoChunkBytes);
      const bytes = await store.get(`${id}/${part}`, { type: 'arrayBuffer' });
      if (cancelled) return;
      const from = offset % videoChunkBytes;
      const length = Math.min(end - offset + 1, videoChunkBytes - from);
      if (!bytes || bytes.byteLength < from + length) throw new Error('Missing video data');
      controller.enqueue(new Uint8Array(bytes, from, length));
      offset += length;
      if (offset > end) controller.close();
    },
    cancel() { cancelled = true; },
  });
}

export default async function academyVideoMedia(request: Request) {
  if (!['GET', 'HEAD'].includes(request.method)) return new Response(null, { status: 405, headers: { Allow: 'GET, HEAD' } });
  const [id, resource, extra] = new URL(request.url).pathname.slice(mediaPath.length).split('/');
  const notFound = () => new Response(null, { status: 404, headers: { 'Cache-Control': 'no-store' } });
  if (!videoIdPattern.test(id) || !['video', 'poster'].includes(resource) || extra !== undefined) return notFound();

  try {
    const store = getStore({ name: mediaStoreName, consistency: 'strong' });
    const manifest = await store.get(`${id}/published`, { type: 'json' }) as { size: number; type: string } | null;
    if (!manifest) return notFound();
    const isHead = request.method === 'HEAD';
    const headers = new Headers({ 'Cache-Control': 'public, max-age=31536000, immutable, no-transform', 'X-Content-Type-Options': 'nosniff' });
    if (resource === 'poster') {
      const poster = await store.get(`${id}/poster`, { type: 'arrayBuffer' });
      if (!poster) return notFound();
      headers.set('Content-Type', 'image/jpeg');
      headers.set('Content-Length', String(poster.byteLength));
      return new Response(isHead ? null : poster, { headers });
    }

    const { size, type } = manifest;
    const rangeHeader = isHead ? null : request.headers.get('range');
    const range = parseRange(rangeHeader, size);
    headers.set('Accept-Ranges', 'bytes');
    if (!range) {
      return new Response(null, { status: 416, headers: { 'Content-Range': `bytes */${size}`, 'Cache-Control': 'no-store' } });
    }
    const { start, end } = range;
    headers.set('Content-Type', type);
    headers.set('Content-Length', String(end - start + 1));
    if (rangeHeader) headers.set('Content-Range', `bytes ${start}-${end}/${size}`);
    return new Response(isHead ? null : streamRange(store, id, start, end), { status: rangeHeader ? 206 : 200, headers });
  } catch {
    return new Response(null, { status: 502, headers: { 'Cache-Control': 'no-store' } });
  }
}

export const config: Config = { path: '/academy/video-media/*' };
