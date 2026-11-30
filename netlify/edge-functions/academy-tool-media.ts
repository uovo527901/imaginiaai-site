import type { Config } from '@netlify/edge-functions';
import { toolMediaPath, uploadChunkBytes } from '../../academy/tool-config.mjs';
import { findUpload, toolStore } from '../lib/academy-tool-media.mjs';

function parseRange(header: string | null, size: number) {
  if (!header) return { start: 0, end: size - 1 };
  const match = /^bytes=(\d*)-(\d*)$/i.exec(header);
  if (!match || (!match[1] && !match[2])) return null;
  const start = match[1] ? Number(match[1]) : Math.max(0, size - Number(match[2]));
  const end = match[1] && match[2] ? Math.min(size - 1, Number(match[2])) : size - 1;
  return start <= end ? { start, end } : null;
}

function streamParts(store: ReturnType<typeof toolStore>, id: string, start: number, end: number) {
  let offset = start;
  let cancelled = false;
  return new ReadableStream<Uint8Array>({
    async pull(controller) {
      const part = Math.floor(offset / uploadChunkBytes);
      const bytes = await store.get(`uploads/${id}/part-${part}`, { type: 'arrayBuffer' });
      if (cancelled) return;
      const from = offset % uploadChunkBytes;
      const length = Math.min(end - offset + 1, uploadChunkBytes - from);
      if (!bytes || bytes.byteLength < from + length) throw new Error('Missing reference media');
      controller.enqueue(new Uint8Array(bytes, from, length));
      offset += length;
      if (offset > end) controller.close();
    },
    cancel() { cancelled = true; },
  });
}

export default async function academyToolMedia(request: Request) {
  if (request.method !== 'GET' && request.method !== 'HEAD') return new Response(null, { status: 405, headers: { Allow: 'GET, HEAD' } });
  const [id, extension, extra] = new URL(request.url).pathname.slice(toolMediaPath.length).split('/');
  const headers = new Headers({ 'Cache-Control': 'private, no-store', 'X-Content-Type-Options': 'nosniff' });
  const store = toolStore();
  const manifest = await findUpload(store, id);
  if (!manifest?.extension || extra !== undefined || extension !== manifest.extension) return new Response(null, { status: 404, headers });

  const range = request.headers.get('range');
  const slice = parseRange(range, manifest.size);
  headers.set('Accept-Ranges', 'bytes');
  if (!slice) {
    headers.set('Content-Range', `bytes */${manifest.size}`);
    return new Response(null, { status: 416, headers });
  }
  const { start, end } = slice;
  headers.set('Content-Type', manifest.type);
  headers.set('Content-Length', String(end - start + 1));
  if (range) headers.set('Content-Range', `bytes ${start}-${end}/${manifest.size}`);
  return new Response(request.method === 'HEAD' ? null : streamParts(store, id, start, end), { status: range ? 206 : 200, headers });
}

export const config: Config = { path: `${toolMediaPath}*` };
