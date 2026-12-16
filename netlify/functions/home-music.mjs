import { readMediaRequest, reply } from "../lib/home-media-request.mjs";
import { musicFailure, submitMusic } from "../lib/home-music-fal.mjs";

const genres = {
  jazz: "jazz",
  pop: "pop",
  hiphop: "hip hop",
  cinematic: "cinematic score",
  piano: "soft solo piano",
};

export default async function homeMusic(request) {
  const parsed = await readMediaRequest(request, 8192);
  if (parsed instanceof Response) return parsed;
  const { input, key } = parsed;
  const prompt = typeof input?.prompt === "string" ? input.prompt.trim() : "";
  const { duration, style } = input ?? {};
  if (!prompt || prompt.length > 1000 || typeof style !== "string" || !Object.hasOwn(genres, style) || ![15, 30, 60].includes(duration)) {
    return reply({ error: "input" }, 400);
  }

  try {
    const ticket = await submitMusic({
      prompt: `${prompt}\nMusical style: ${genres[style]}.`,
      duration,
      ...(style === "piano" && { instrumental: true }),
    }, key);
    return reply({ ticket }, 202);
  } catch (failure) {
    return reply({ providerError: musicFailure(failure, key) }, 502);
  }
}

export const config = {
  path: "/api/home-music",
  method: "POST",
  rateLimit: { windowLimit: 3, windowSize: 60, aggregateBy: ["ip", "domain"] },
};
