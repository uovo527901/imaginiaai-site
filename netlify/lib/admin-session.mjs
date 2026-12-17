import { createHmac, timingSafeEqual } from "node:crypto";
import { Buffer } from "node:buffer";

export const sessionName = "imaginia_admin";

export function sameValue(left, right) {
  const leftBytes = Buffer.from(left);
  const rightBytes = Buffer.from(right);
  return leftBytes.length === rightBytes.length && timingSafeEqual(leftBytes, rightBytes);
}

export function isPasswordHash(hash) {
  return /^(?:scrypt:[a-f0-9]{32}:)?[a-f0-9]{64}$/i.test(hash);
}

export function signSession(expiry, passwordHash) {
  return createHmac("sha256", passwordHash).update(`imaginia-admin:v2:${expiry}`).digest("hex");
}

export function verifyAdminSession(cookieHeader, passwordHash) {
  const cookie = cookieHeader?.split(/;\s*/).find(value => value.startsWith(`${sessionName}=`));
  const match = /^(\d{10})\.([a-f0-9]{64})$/.exec(cookie?.slice(sessionName.length + 1) ?? "");
  if (!match || Number(match[1]) <= Math.floor(Date.now() / 1000)) return false;
  return isPasswordHash(passwordHash) && sameValue(match[2], signSession(match[1], passwordHash));
}
