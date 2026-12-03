import { randomUUID } from 'node:crypto';
import { uploadChunkBytes, uploadFormats } from '../../academy/tool-config.mjs';
import { findUpload, toolStore } from '../lib/academy-tool-media.mjs';
import { videoAction } from '../lib/video-generation.mjs';

function json(status, data) {
  return Response.json(data, { status, headers: { 'Cache-Control': 'no-store' } });
}

function validHeader(bytes, type) {
  const ascii = (start, end) => bytes.toString('ascii', start, end);
  switch (type) {
    case 'video/mp4': return ascii(4, 8) === 'ftyp';
    case 'video/quicktime': return ['ftyp', 'moov', 'wide', 'mdat'].includes(ascii(4, 8));
    case 'video/webm': return bytes.subarray(0, 4).toString('hex') === '1a45dfa3';
    case 'image/jpeg': return bytes.subarray(0, 3).equals(Buffer.from([255, 216, 255]));
    case 'image/png': return bytes.subarray(0, 8).equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]));
    case 'image/webp': return ascii(0, 4) === 'RIFF' && ascii(8, 12) === 'WEBP';
    case 'audio/wav': return ascii(0, 4) === 'RIFF' && ascii(8, 12) === 'WAVE';
    case 'audio/mpeg': return ascii(0, 3) === 'ID3' || (bytes[0] === 255 && (bytes[1] & 224) === 224);
    default: return false;
  }
}

export default async function academyToolUploads(request, context) {
  const invalid = () => json(400, { code: 'file' });
  const url = new URL(request.url);
  const origin = request.headers.get('origin');
  if (origin && origin !== url.origin) return json(403, { code: 'admin' });
  try {
    const store = toolStore();
    if (request.method === 'POST') {
      if (!request.headers.get('content-type')?.startsWith('application/json')) return invalid();
      const raw = await request.text();
      if (raw.length > 512) return invalid();
      const { kind, type, size } = JSON.parse(raw) ?? {};
      const format = uploadFormats.get(kind);
      if (!format || !Object.values(format.types).includes(type) || !Number.isSafeInteger(size) || size < 12 || size > format.size) return invalid();
      const { body } = await videoAction('video.access', { home: kind === 'studio-video' }, request.headers.get('cookie'), undefined, url.origin, context?.ip);
      if (!body.data?.available) return json(503, { code: body.data?.code ?? 'provider' });
      if (body.data.remaining === 0) return json(429, { code: 'limit' });
      const id = `${Date.now()}-${randomUUID()}`;
      await store.setJSON(`uploads/${id}/manifest`, { kind, type, size });
      return json(201, { id });
    }
    if (request.method === 'PUT') {
      const id = url.searchParams.get('id');
      const part = url.searchParams.get('part');
      if (!/^(0|[1-9]\d?)$/.test(part ?? '') || request.headers.get('content-type') !== 'application/octet-stream') return invalid();
      const manifest = await findUpload(store, id);
      if (!manifest) return invalid();
      if (manifest.kind === 'studio-video') {
        const { body } = await videoAction('video.access', { home: true }, request.headers.get('cookie'), undefined, url.origin, context?.ip);
        if (!body.data?.available) return json(403, { code: 'paid' });
      }
      const expected = Math.min(uploadChunkBytes, manifest.size - Number(part) * uploadChunkBytes);
      if (expected <= 0) return invalid();
      const bytes = Buffer.from(await request.arrayBuffer());
      if (bytes.length !== expected || (part === '0' && !validHeader(bytes, manifest.type))) return invalid();
      await store.set(`uploads/${id}/part-${part}`, bytes, { onlyIfNew: true });
      return json(200, { ok: true });
    }
    return new Response(null, { status: 405, headers: { Allow: 'POST, PUT' } });
  } catch (error) {
    return error instanceof SyntaxError ? invalid() : json(503, { code: 'upload' });
  }
}
