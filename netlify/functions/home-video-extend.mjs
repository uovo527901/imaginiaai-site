import { execFile } from "node:child_process";
import { mkdtemp, readFile, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { promisify } from "node:util";
import { getDatabase } from "@netlify/database";
import ffmpeg from "ffmpeg-static";
import { extendedHomeDuration, homeVideoParts, magiModel } from "../../kling/models.mjs";
import { magiFps, magiKey } from "../lib/magi-video.mjs";
import { extensionLeaseMinutes, extensionSegmentStatus, falKey, jobPattern, providerPattern, submitExtension } from "../lib/video-generation.mjs";
import { hasAdminSession } from "./gallery.mjs";
import { downloadVideo, publishVideo } from "./magi-normalize.mjs";

const exec = promisify(execFile);
const localInput = path => ["-protocol_whitelist", "file", "-f", "mov", "-enable_drefs", "0", "-i", path];

async function lastFrame(input, output) {
  await exec(ffmpeg, ["-nostdin", "-v", "error", "-sseof", "-0.25", ...localInput(input),
    "-map", "0:v:0", "-an", "-vf", "scale='min(iw,1920)':-2", "-q:v", "3", "-update", "1", "-y", output],
  { timeout: 20_000, maxBuffer: 128_000 });
  return `data:image/jpeg;base64,${await readFile(output, "base64")}`;
}

async function hasAudio(input) {
  const { stderr } = await exec(ffmpeg, ["-nostdin", "-hide_banner", ...localInput(input),
    "-map", "0:v:0", "-an", "-frames:v", "1", "-f", "null", "-"], { timeout: 10_000, maxBuffer: 128_000 });
  return /^\s*Stream #0:\d+.*?: Audio:/m.test(stderr);
}

function canvasFilter(resolution, ratio) {
  const short = parseInt(resolution, 10);
  const long = Math.ceil(short * 8 / 9) * 2;
  const [width, height] = ratio === "9:16" ? [short, long] : ratio === "1:1" ? [short, short] : [long, short];
  return `scale=${width}:${height}:force_original_aspect_ratio=decrease:force_divisible_by=2,` +
    `pad=${width}:${height}:(ow-iw)/2:(oh-ih)/2,setsar=1,format=yuv420p`;
}

export async function resizeHomeVideo(input, output, model, { resolution, ratio }) {
  const keepAudio = model === magiModel;
  const filter = canvasFilter(resolution, ratio) + (keepAudio ? `,fps=${magiFps}` : "");
  await exec(ffmpeg, ["-nostdin", "-v", "error", ...localInput(input), "-map", "0:v:0",
    ...(keepAudio ? ["-map", "0:a:0?", "-c:a", "aac", "-b:a", "192k"] : []), "-vf", filter,
    "-c:v", "libx264", "-preset", "veryfast", "-crf", "18", "-threads", "2", "-movflags", "+faststart", output],
  { timeout: 240_000, maxBuffer: 256_000 });
}

export async function joinHomeVideo(parts, output, model, ratio, resolution = model === "seedance-2.5" ? "480p" : "1080p") {
  const canvas = canvasFilter(resolution, ratio);
  const filters = homeVideoParts.map((seconds, index) =>
    `[${index}:v]setpts=PTS-STARTPTS,fps=${magiFps},trim=end_frame=${seconds * magiFps},setpts=N/(${magiFps}*TB),${canvas}[video${index}]`);
  filters.push(`[video0][video1]concat=n=2:v=1:a=0,settb=1/${magiFps},setpts=N[video]`);
  const audio = model === magiModel ? await Promise.all(parts.map(hasAudio)) : [];
  if (audio.some(Boolean)) {
    homeVideoParts.forEach((seconds, index) => {
      const source = audio[index] ? `[${index}:a]asetpts=PTS-STARTPTS,aresample=48000,aformat=channel_layouts=stereo,apad`
        : "anullsrc=r=48000:cl=stereo";
      filters.push(`${source},atrim=duration=${seconds}[audio${index}]`);
    });
    filters.push("[audio0][audio1]concat=n=2:v=0:a=1[audio]");
  }
  const { stdout } = await exec(ffmpeg, ["-nostdin", "-v", "error", "-progress", "pipe:1", "-nostats", ...parts.flatMap(localInput),
    "-filter_complex_threads", "2", "-filter_complex", filters.join(";"), "-map", "[video]",
    ...(audio.some(Boolean) ? ["-map", "[audio]", "-c:a", "aac", "-b:a", "192k"] : []),
    "-r", String(magiFps), "-fps_mode", "cfr", "-c:v", "libx264", "-preset", "veryfast", "-crf", "18", "-threads", "2", "-movflags", "+faststart", output],
  { timeout: 240_000, maxBuffer: 256_000 });
  const frames = [...stdout.matchAll(/^frame=(\d+)$/gm)].at(-1)?.[1];
  if (Number(frames) !== extendedHomeDuration * magiFps) throw new Error("Incomplete 45-second video");
}

export default async function extendHomeVideo(request) {
  if (!hasAdminSession(request.headers.get("cookie"))) return;
  if (!request.headers.get("content-type")?.startsWith("application/json") || Number(request.headers.get("content-length")) > 224) return;
  const raw = await request.text();
  if (raw.length > 224) return;
  let jobId, providerId;
  try {
    ({ jobId, providerId } = JSON.parse(raw) ?? {});
  } catch {
    return;
  }
  if (typeof jobId !== "string" || !jobPattern.test(jobId) || typeof providerId !== "string" || !providerPattern.test(providerId)) return;
  const { sql } = getDatabase();
  const [job] = await sql`UPDATE imaginia_video_jobs SET composition_started_at = now()
    WHERE id = ${jobId} AND continuation IS NOT NULL AND result_id IS NULL AND NOT composition_failed
      AND COALESCE(continuation->>'providerId', provider_id) = ${providerId}
      AND (composition_started_at IS NULL OR composition_started_at < now() - ${extensionLeaseMinutes}::int * interval '1 minute')
    RETURNING model, provider_id, continuation`;
  if (!job) return;

  const key = job.model === magiModel ? magiKey() : falKey();
  let directory;
  try {
    const current = (await extensionSegmentStatus(job.model, providerId, key)).body.data;
    if (current?.status === "failed") throw new Error("Video segment failed");
    if (current?.status !== "completed") {
      await sql`UPDATE imaginia_video_jobs SET composition_started_at = NULL WHERE id = ${jobId}`;
      return;
    }
    directory = await mkdtemp(join(tmpdir(), "home-video-"));
    const first = join(directory, "first.mp4");
    const { resizeOnly, ratio, resolution } = job.continuation;
    const output = join(directory, "result.mp4");
    if (resizeOnly) {
      await downloadVideo(current.url, first);
      await resizeHomeVideo(first, output, job.model, { ratio, resolution });
    } else if (!job.continuation.providerId) {
      await downloadVideo(current.url, first);
      const frame = await lastFrame(first, join(directory, "frame.jpg"));
      const next = await submitExtension(job.model, key, frame, job.continuation);
      await sql`UPDATE imaginia_video_jobs SET continuation = (continuation - 'prompt') || jsonb_build_object('providerId', ${next}::text),
        composition_started_at = NULL WHERE id = ${jobId}`;
      return;
    } else {
      const original = (await extensionSegmentStatus(job.model, job.provider_id, key)).body.data;
      if (original?.status === "failed") throw new Error("Original video segment failed");
      if (original?.status !== "completed") {
        await sql`UPDATE imaginia_video_jobs SET composition_started_at = NULL WHERE id = ${jobId}`;
        return;
      }
      const second = join(directory, "second.mp4");
      await downloadVideo(original.url, first);
      await downloadVideo(current.url, second);
      await joinHomeVideo([first, second], output, job.model, ratio, resolution);
    }
    const resultId = await publishVideo(output);
    await sql`UPDATE imaginia_video_jobs SET result_id = ${resultId} WHERE id = ${jobId}`;
  } catch (error) {
    console.warn("[video] Home video processing failed", error instanceof Error ? error.constructor.name : "Error");
    await sql`UPDATE imaginia_video_jobs SET composition_failed = true WHERE id = ${jobId}`;
  } finally {
    if (directory) await rm(directory, { recursive: true, force: true });
  }
}

export const config = { path: "/api/home-video-extend", background: true, method: "POST" };
