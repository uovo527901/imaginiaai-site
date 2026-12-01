import { execFile } from "node:child_process";
import { mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { promisify } from "node:util";
import ffmpeg from "ffmpeg-static";
import { blenderMp4InputLimit, blenderMp4PixelLimit, previsMp4Limit } from "../../kling/previs-export.mjs";

const exec = promisify(execFile);

export default async function previsMp4(request) {
  const url = new URL(request.url);
  if (request.method !== "POST") return new Response(null, { status: 405 });
  if (request.headers.has("origin") && request.headers.get("origin") !== url.origin) return new Response(null, { status: 403 });
  const profile = url.searchParams.get("profile");
  if (!["standard", "seedance", "kling"].includes(profile)) return new Response(null, { status: 400 });
  const blender = url.searchParams.get("blender") === "1";
  const inputLimit = blender ? blenderMp4InputLimit : 1024 * 1024;
  const type = request.headers.get("content-type")?.split(";", 1)[0];
  if (type !== "video/mp4" && (blender || type !== "video/webm")) return new Response(null, { status: 415 });
  if (Number(request.headers.get("content-length")) > inputLimit) return new Response(null, { status: 413 });
  const clip = Buffer.from(await request.arrayBuffer());
  if (clip.length > inputLimit) return new Response(null, { status: 413 });
  const webm = type === "video/webm";
  if (clip.length < 12 || (webm ? clip.readUInt32BE(0) !== 0x1a45dfa3 : clip.toString("ascii", 4, 8) !== "ftyp")) {
    return new Response(null, { status: 422 });
  }

  let directory;
  try {
    directory = await mkdtemp(join(tmpdir(), "previs-mp4-"));
    const input = join(directory, webm ? "source.webm" : "source.mp4");
    const output = join(directory, "previs.mp4");
    await writeFile(input, clip);
    const kling = profile === "kling";
    const videoFilter = [
      "trim=duration=2", `setpts=(PTS-STARTPTS)*${kling ? 1.5 : 1}`, "fps=25", "tpad=stop_mode=clone:stop=-1",
      ...(blender ? ["scale=w='max(2,trunc(iw*min(1,1120/max(iw,ih))/2)*2)':h='max(2,trunc(ih*min(1,1120/max(iw,ih))/2)*2)'"] : []),
      ...(profile !== "standard" ? ["pad=w='max(iw,max(300,ceil(ih/5)*2))':h='max(ih,max(300,ceil(iw/5)*2))':x=(ow-iw)/2:y=(oh-ih)/2"] : []),
      ...(kling ? ["scale=w='if(lt(iw,ih),700,-2)':h='if(lt(iw,ih),-2,700)':eval=init"] : []),
      "setsar=1",
    ].join(",");
    await exec(ffmpeg, [
      "-nostdin", "-v", "error", "-protocol_whitelist", "file", "-f", webm ? "matroska" : "mov",
      ...(webm ? [] : ["-enable_drefs", "0"]), "-max_pixels", String(blender ? blenderMp4PixelLimit : 1254400),
      ...(blender ? ["-c:v", "h264"] : []), "-threads", "2", "-i", input,
      ...(kling ? ["-f", "lavfi", "-i", "anullsrc=channel_layout=mono:sample_rate=48000"] : []),
      "-map", "0:v:0", ...(kling ? ["-map", "1:a:0", "-c:a", "aac"] : ["-an"]), "-map_metadata", "-1", "-map_chapters", "-1",
      "-filter_threads", "2", "-vf", videoFilter, "-t", kling ? "3" : "2", "-c:v", "libx264", "-preset", "veryfast",
      "-crf", "23", "-maxrate", "1400k", "-bufsize", "700k", "-pix_fmt", "yuv420p", "-threads", "2", "-movflags", "+faststart", output,
    ], { timeout: 8_000, maxBuffer: 32_000, signal: request.signal });
    const mp4 = await readFile(output);
    if (mp4.length <= 32 || mp4.length > previsMp4Limit) return new Response(null, { status: 422 });
    return new Response(mp4, { headers: { "Content-Type": "video/mp4", "Cache-Control": "no-store" } });
  } catch {
    return new Response(null, { status: 422 });
  } finally {
    if (directory) await rm(directory, { recursive: true, force: true });
  }
}

export const config = {
  path: "/api/previs-mp4",
  method: "POST",
  rateLimit: { windowLimit: 20, windowSize: 60, aggregateBy: ["ip", "domain"] },
};
