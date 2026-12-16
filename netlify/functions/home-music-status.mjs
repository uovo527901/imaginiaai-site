import { readMediaRequest, reply } from "../lib/home-media-request.mjs";
import { checkMusic, musicFailure, readMusicTicket } from "../lib/home-music-fal.mjs";

export default async function homeMusicStatus(request) {
  const parsed = await readMediaRequest(request, 1024);
  if (parsed instanceof Response) return parsed;
  const { input, key } = parsed;
  const job = readMusicTicket(input?.ticket, key);
  if (!job) return reply({ error: "input" }, 400);
  try {
    return reply(await checkMusic(job, key));
  } catch (failure) {
    return reply({ providerError: musicFailure(failure, key) }, 502);
  }
}

export const config = {
  path: "/api/home-music-status",
  method: "POST",
  rateLimit: { windowLimit: 30, windowSize: 60, aggregateBy: ["ip", "domain"] },
};
