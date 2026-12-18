import { createHmac, timingSafeEqual } from "node:crypto";
import { Buffer } from "node:buffer";

export const sessionName = "imaginia_admin";
export const revokedSessionName = "imaginia_admin_revoked";
export const sessionAge = 30 * 24 * 60 * 60;

export function sameValue(left, right) {
  const leftBytes = Buffer.from(left);
  const rightBytes = Buffer.from(right);
  return leftBytes.length === rightBytes.length && timingSafeEqual(leftBytes, rightBytes);
}

export function isPasswordHash(hash) {
  return /^(?:scrypt:[a-f0-9]{32}:)?[a-f0-9]{64}$/i.test(hash);
}

export function signSession(expiry, passwordHash, id) {
  const payload = id ? `imaginia-admin:v3:${expiry}:${id}` : `imaginia-admin:v2:${expiry}`;
  return createHmac("sha256", passwordHash).update(payload).digest("hex");
}

export function readAdminSession(cookieHeader, passwordHash) {
  const cookies = cookieHeader?.split(/;\s*/) ?? [];
  const cookie = cookies.find(value => value.startsWith(`${sessionName}=`));
  const match = /^(\d{10})\.(?:([a-f0-9]{32})\.)?([a-f0-9]{64})$/.exec(cookie?.slice(sessionName.length + 1) ?? "");
  if (!match || !isPasswordHash(passwordHash)) return null;
  const [, expiry, id, signature] = match;
  if (Number(expiry) <= Math.floor(Date.now() / 1000) || !sameValue(signature, signSession(expiry, passwordHash, id))) return null;
  const sessionId = id ?? signature.slice(0, 32);
  return cookies.includes(`${revokedSessionName}=${sessionId}`) ? null : sessionId;
}

export function verifyAdminSession(cookieHeader, passwordHash) {
  return readAdminSession(cookieHeader, passwordHash) !== null;
}
