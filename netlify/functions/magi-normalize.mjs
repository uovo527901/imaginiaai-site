import { execFile } from "node:child_process";
import { randomUUID } from "node:crypto";
import { createWriteStream } from "node:fs";
import { mkdtemp, open, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { Transform } from "node:stream";
import { pipeline } from "node:stream/promises";
import { promisify } from "node:util";
import { getDatabase } from "@netlify/database";
import ffmpeg from "ffmpeg-static";
import { uploadChunkBytes } from "../../academy/tool-config.mjs";
import { toolStore } from "../lib/academy-tool-media.mjs";
import { magiFps, magiKey, magiOutputUrl, magiRequest } from "../lib/magi-video.mjs";
import { jobPattern, providerPattern } from "../lib/video-generation.mjs";
import { hasAdminSession } from "./gallery.mjs";

const exec = promisify(execFile);
const byteLimit = 150_000_000;

export async function downloadVideo(url, path) {
  const signal = AbortSignal.timeout(45_000);
  const response = await fetch(url, { redirect: "error", signal });
  if (!response.ok || !response.body || Number(response.headers.get("content-length")) > byteLimit) throw new Error("Download failed");
  let size = 0;
  const limit = new Transform({
    transform(chunk, _encoding, done) {
      size += chunk.length;
      if (size > byteLimit) done(new Error("Video too large"));
      else done(null, chunk);
    },
  });
  await pipeline(response.body, limit, createWriteStream(path), { signal });
}

export async function normalizeMagiVideo(input, output) {
  await exec(ffmpeg, [
    "-nostdin", "-v", "error", "-protocol_whitelist", "file", "-f", "mov", "-enable_drefs", "0", "-i", input,
    "-map", "0:v:0", "-map", "0:a:0?", "-c:a", "aac", "-b:a", "192k",
    "-vf", `fps=${magiFps}`, "-c:v", "libx264", "-preset", "veryfast", "-crf", "18",
    "-pix_fmt", "yuv420p", "-threads", "2", "-movflags", "+faststart", output,
  ], { timeout: 180_000, maxBuffer: 128_000 });
}

export async function publishVideo(path) {
  const id = `${Date.now()}-${randomUUID()}`;
  const store = toolStore();
  const file = await open(path, "r");
  try {
    const { size } = await file.stat();
    if (!size || size > byteLimit) throw new Error("Invalid output size");
    for (let offset = 0; offset < size; offset += uploadChunkBytes) {
      const bytes = Buffer.alloc(Math.min(uploadChunkBytes, size - offset));
      const { bytesRead } = await file.read(bytes, 0, bytes.length, offset);
      if (bytesRead !== bytes.length) throw new Error("Incomplete output");
      await store.set(`uploads/${id}/part-${offset / uploadChunkBytes}`, bytes);
    }
    await store.setJSON(`uploads/${id}/manifest`, { kind: "video", size, type: "video/mp4", extension: "result.mp4" });
    return id;
  } finally {
    await file.close();
  }
}

export default async function normalizeMagi(request) {
  if (!hasAdminSession(request.headers.get("cookie"))) return;
  if (!request.headers.get("content-type")?.startsWith("application/json") || Number(request.headers.get("content-length")) > 100) return;
  const raw = await request.text();
  if (raw.length > 100) return;
  let jobId;
  try {
    ({ jobId } = JSON.parse(raw) ?? {});
  } catch {
    return;
  }
  if (typeof jobId !== "string" || !jobPattern.test(jobId)) return;

  const key = magiKey();
  if (!key) return;
  const { sql } = getDatabase();
  const [candidate] = await sql`SELECT provider_id FROM imaginia_video_jobs WHERE id = ${jobId} AND model = 'magi-2'
    AND continuation IS NULL AND result_id IS NULL AND NOT composition_failed
    AND (composition_started_at IS NULL OR composition_started_at < now() - interval '5 minutes')`;
  if (typeof candidate?.provider_id !== "string" || !providerPattern.test(candidate.provider_id)) return;
  const { data } = await magiRequest(key, { id: candidate.provider_id });
  const url = magiOutputUrl(data);
  if (!url || data.framespersecond === magiFps) return;

  const [job] = await sql`UPDATE imaginia_video_jobs SET composition_started_at = now()
    WHERE id = ${jobId} AND continuation IS NULL AND result_id IS NULL AND NOT composition_failed
    AND (composition_started_at IS NULL OR composition_started_at < now() - interval '5 minutes') RETURNING id`;
  if (!job) return;

  let directory;
  try {
    directory = await mkdtemp(join(tmpdir(), "magi-video-"));
    const input = join(directory, "source.mp4");
    const output = join(directory, "result.mp4");
    await downloadVideo(url, input);
    await normalizeMagiVideo(input, output);
    const resultId = await publishVideo(output);
    await sql`UPDATE imaginia_video_jobs SET result_id = ${resultId} WHERE id = ${jobId}`;
  } catch (error) {
    console.warn("[video] Magi frame rate conversion failed", error instanceof Error ? error.constructor.name : "Error");
    await sql`UPDATE imaginia_video_jobs SET composition_failed = true WHERE id = ${jobId}`;
  } finally {
    if (directory) await rm(directory, { recursive: true, force: true });
  }
}

export const config = { path: "/api/magi-normalize", background: true, method: "POST" };
