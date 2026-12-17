import { execFile } from 'node:child_process';
import { randomUUID } from 'node:crypto';
import { createWriteStream } from 'node:fs';
import { mkdtemp, open, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { Transform } from 'node:stream';
import { pipeline } from 'node:stream/promises';
import { setTimeout } from 'node:timers/promises';
import { promisify } from 'node:util';
import { getDatabase } from '@netlify/database';
import ffmpeg from 'ffmpeg-static';
import { uploadChunkBytes, uploadFormats } from '../../academy/tool-config.mjs';
import { completeUpload, partCount, toolStore } from '../lib/academy-tool-media.mjs';
import { falJobStatus, falKey, jobPattern } from '../lib/video-generation.mjs';
import { hasAdminSession } from './gallery.mjs';

const encode = promisify(execFile);
const maxForegroundBytes = 250_000_000;
const maxResultBytes = 150_000_000;

async function waitForForeground(providerId, key) {
  const deadline = Date.now() + 9 * 60_000;
  while (Date.now() < deadline) {
    const status = await falJobStatus('replace-background', providerId, key).catch(() => null);
    if (status?.body.data?.status === 'completed') return status.body.data.url;
    if (status?.body.data?.status === 'failed' || ['job', 'provider'].includes(status?.body.code)) break;
    await setTimeout(4000);
  }
  throw new Error('Foreground not available');
}

async function saveForeground(url, path) {
  const signal = AbortSignal.timeout(45_000);
  const response = await fetch(url, { redirect: 'error', signal });
  if (!response.ok || !response.body || Number(response.headers.get('content-length')) > maxForegroundBytes) {
    await response.body?.cancel();
    throw new Error('Invalid foreground download');
  }
  let size = 0;
  const limit = new Transform({
    transform(chunk, encoding, callback) {
      size += chunk.length;
      if (size > maxForegroundBytes) callback(new Error('Foreground too large'));
      else callback(null, chunk);
    },
  });
  await pipeline(response.body, limit, createWriteStream(path), { signal });
}

async function saveBackground(store, id, directory) {
  const manifest = await completeUpload(store, id, 'image');
  if (!manifest) throw new Error('Background not available');
  const [extension] = Object.entries(uploadFormats.get('image').types).find(([, type]) => type === manifest.type);
  const path = join(directory, `background.${extension}`);
  const parts = await Promise.all(Array.from({ length: partCount(manifest.size) }, (_, part) =>
    store.get(`uploads/${id}/part-${part}`, { type: 'arrayBuffer' })));
  await writeFile(path, Buffer.concat(parts.map(bytes => Buffer.from(bytes))));
  return path;
}

export async function compositeVideo(background, foreground, output) {
  const filters = [
    '[1:v]split[reference][foreground]',
    '[0:v]format=yuv420p[image]',
    '[image][reference]scale2ref=w=iw:h=ih:force_original_aspect_ratio=increase[photo][canvas]',
    '[canvas][photo]overlay=x=(W-w)/2:y=(H-h)/2:shortest=1[background]',
    '[background][foreground]overlay=format=yuv420:shortest=1,pad=ceil(iw/2)*2:ceil(ih/2)*2[video]',
  ].join(';');
  await encode(ffmpeg, [
    '-nostdin', '-v', 'error', '-protocol_whitelist', 'file', '-f', 'image2', '-loop', '1', '-i', background,
    '-protocol_whitelist', 'file', '-f', 'matroska', '-c:v', 'libvpx-vp9', '-i', foreground,
    '-filter_complex_threads', '2', '-filter_complex', filters,
    '-map', '[video]', '-map', '1:a?', '-c:v', 'libx264', '-preset', 'veryfast', '-threads', '2',
    '-pix_fmt', 'yuv420p', '-c:a', 'aac', '-movflags', '+faststart', output,
  ], { timeout: 180_000, maxBuffer: 128_000 });
}

async function publishResult(store, path) {
  const id = `${Date.now()}-${randomUUID()}`;
  const file = await open(path, 'r');
  try {
    const { size } = await file.stat();
    if (size <= 0 || size > maxResultBytes) throw new Error('Invalid output size');
    for (let offset = 0; offset < size; offset += uploadChunkBytes) {
      const bytes = Buffer.alloc(Math.min(uploadChunkBytes, size - offset));
      const { bytesRead } = await file.read(bytes, 0, bytes.length, offset);
      if (bytesRead !== bytes.length) throw new Error('Incomplete composition');
      await store.set(`uploads/${id}/part-${offset / uploadChunkBytes}`, bytes);
    }
    await store.setJSON(`uploads/${id}/manifest`, { kind: 'video', size, type: 'video/mp4', extension: 'result.mp4' });
    return id;
  } finally {
    await file.close();
  }
}

export default async function composeBackground(request) {
  if (!hasAdminSession(request.headers.get('cookie'))) return;
  if (request.method !== 'POST') return;
  if (request.headers.get('origin') && request.headers.get('origin') !== new URL(request.url).origin) return;
  const raw = await request.text();
  if (raw.length > 512) return;
  let jobId;
  try {
    ({ jobId } = JSON.parse(raw) ?? {});
  } catch {
    return;
  }
  if (typeof jobId !== 'string' || !jobPattern.test(jobId)) return;
  const key = falKey();
  if (!key) return;

  const { sql } = getDatabase();
  const [job] = await sql`UPDATE imaginia_video_jobs SET composition_started_at = now()
    WHERE id = ${jobId} AND model = 'replace-background' AND provider_id IS NOT NULL
    AND background_id IS NOT NULL AND result_id IS NULL AND NOT composition_failed
    AND (composition_started_at IS NULL OR composition_started_at < now() - interval '15 minutes')
    RETURNING provider_id, background_id`;
  if (!job) return;

  let directory;
  try {
    const url = await waitForForeground(job.provider_id, key);
    directory = await mkdtemp(join(tmpdir(), 'academy-composite-'));
    const store = toolStore();
    const background = await saveBackground(store, job.background_id, directory);
    const foreground = join(directory, 'foreground.webm');
    const output = join(directory, 'result.mp4');
    await saveForeground(url, foreground);
    await compositeVideo(background, foreground, output);
    const resultId = await publishResult(store, output);
    await sql`UPDATE imaginia_video_jobs SET result_id = ${resultId} WHERE id = ${jobId}`;
  } catch (error) {
    console.warn('[academy-background] composition failed', error instanceof Error ? error.constructor.name : 'Error');
    await sql`UPDATE imaginia_video_jobs SET composition_failed = true WHERE id = ${jobId}`;
  } finally {
    if (directory) await rm(directory, { recursive: true, force: true });
  }
}

export const config = { path: '/api/academy-tool-composite-background', background: true, method: 'POST' };
