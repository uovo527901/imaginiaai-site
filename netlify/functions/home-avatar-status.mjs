import { readAvatarTicket } from "../lib/home-avatar-ticket.mjs";
import { readMediaRequest, reply } from "../lib/home-media-request.mjs";
import { check } from "../lib/nano-banana.mjs";

export default async function homeAvatarStatus(request) {
  const parsed = await readMediaRequest(request, 1024);
  if (parsed instanceof Response) return parsed;
  const { input, key } = parsed;
  try {
    const job = readAvatarTicket(input?.ticket, key);
    return job ? await check(job, key) : reply({ error: "input" }, 400);
  } catch {
    return reply({ error: "status" }, 502);
  }
}

export const config = {
  path: "/api/home-avatar-status",
  method: "POST",
  rateLimit: { windowLimit: 30, windowSize: 60, aggregateBy: ["ip", "domain"] },
};
