import { createHmac, timingSafeEqual } from "node:crypto";

function signature(payload, key) {
  return createHmac("sha256", key).update(`home-avatar:${payload}`).digest("base64url");
}

export function issueAvatarTicket(job, key) {
  const payload = Buffer.from(JSON.stringify({ job, expires: Date.now() + 15 * 60_000 })).toString("base64url");
  return `${payload}.${signature(payload, key)}`;
}

export function readAvatarTicket(ticket, key) {
  if (typeof ticket !== "string" || !/^[\w-]{1,300}\.[\w-]{43}$/.test(ticket)) return null;
  const [payload, signed] = ticket.split(".");
  if (!timingSafeEqual(Buffer.from(signed), Buffer.from(signature(payload, key)))) return null;
  const { job, expires } = JSON.parse(Buffer.from(payload, "base64url").toString());
  return Date.now() < expires ? job : null;
}
