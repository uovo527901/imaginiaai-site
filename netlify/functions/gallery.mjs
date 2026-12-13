import { createHash, createHmac, scrypt, timingSafeEqual } from "node:crypto";
import { promisify } from "node:util";
import { getDatabase } from "@netlify/database";

const deriveKey = promisify(scrypt);
const sessionName = "imaginia_admin";
const sessionAge = 60 * 60;

function json(body, status = 200, headers = {}) {
  return Response.json(body, { status, headers: { "Cache-Control": "no-store", ...headers } });
}

function sameValue(left, right) {
  const leftBytes = Buffer.from(left);
  const rightBytes = Buffer.from(right);
  return leftBytes.length === rightBytes.length && timingSafeEqual(leftBytes, rightBytes);
}

function isPasswordHash(hash) {
  return /^(?:scrypt:[a-f0-9]{32}:)?[a-f0-9]{64}$/i.test(hash);
}

function signSession(expiry, passwordHash) {
  return createHmac("sha256", passwordHash).update(`imaginia-admin:v2:${expiry}`).digest("hex");
}

function sessionCookie(value, maxAge) {
  return { "Set-Cookie": `${sessionName}=${value}; Path=/; HttpOnly; Secure; SameSite=Strict; Max-Age=${maxAge}` };
}

export async function loginAdmin(password) {
  const passwordHash = process.env.ADMIN_PASSWORD_HASH;
  if (!passwordHash) return json({ ok: false, error: "관리자 비밀번호 해시가 설정되어 있지 않아요." }, 503);
  if (!isPasswordHash(passwordHash)) return json({ ok: false, error: "관리자 비밀번호 해시 형식이 올바르지 않아요." }, 503);
  if (typeof password !== "string" || !password || password.length > 1024) {
    return json({ ok: false, error: "비밀번호가 틀렸어요." }, 401);
  }
  const [, salt, digest] = passwordHash.split(":");
  const candidate = salt ? await deriveKey(password, salt, 32) : createHash("sha256").update(password).digest();
  if (!sameValue(candidate, Buffer.from(digest ?? passwordHash, "hex"))) return json({ ok: false, error: "비밀번호가 틀렸어요." }, 401);
  const expiry = Math.floor(Date.now() / 1000) + sessionAge;
  return json({ ok: true }, 200, sessionCookie(`${expiry}.${signSession(expiry, passwordHash)}`, sessionAge));
}

export function logoutAdmin() {
  return json({ ok: true }, 200, sessionCookie("", 0));
}

export function hasAdminSession(cookieHeader) {
  const cookie = cookieHeader?.split(/;\s*/).find(value => value.startsWith(`${sessionName}=`));
  const match = /^(\d{10})\.([a-f0-9]{64})$/.exec(cookie?.slice(sessionName.length + 1) ?? "");
  if (!match || Number(match[1]) <= Math.floor(Date.now() / 1000)) return false;
  const passwordHash = process.env.ADMIN_PASSWORD_HASH;
  return isPasswordHash(passwordHash) && sameValue(match[2], signSession(match[1], passwordHash));
}

export default async function gallery(request) {
  try {
    if (request.method === "GET") {
      const [state] = await getDatabase().sql`SELECT user_works, overrides FROM imaginia_gallery_state WHERE singleton`;
      return json({ userWorks: state?.user_works ?? [], overrides: state?.overrides ?? {} });
    }
    if (request.method !== "POST") return json({ error: "Method not allowed" }, 405);
    if (!request.headers.get("content-type")?.startsWith("application/json")) return json({ error: "Expected JSON" }, 415);

    const body = await request.text();
    if (Buffer.byteLength(body) > 256 * 1024) return json({ error: "Gallery data is too large" }, 413);
    let data;
    try {
      data = JSON.parse(body);
    } catch {
      return json({ error: "Invalid JSON" }, 400);
    }
    const action = data?.action;
    if (action === "lock") return logoutAdmin();
    if (action !== "save") return json({ error: "Unknown action" }, 400);
    if (!hasAdminSession(request.headers.get("cookie"))) return json({ error: "Gallery admin session expired" }, 401);

    const { userWorks, overrides } = data;
    if (!Array.isArray(userWorks) || !overrides || typeof overrides !== "object" || Array.isArray(overrides)) {
      return json({ error: "Invalid gallery data" }, 400);
    }
    await getDatabase().sql`INSERT INTO imaginia_gallery_state (user_works, overrides)
      VALUES (${JSON.stringify(userWorks)}::jsonb, ${JSON.stringify(overrides)}::jsonb)
      ON CONFLICT (singleton) DO UPDATE SET user_works = EXCLUDED.user_works, overrides = EXCLUDED.overrides`;
    return json({ ok: true });
  } catch {
    return json({ error: "Could not access gallery data" }, 500);
  }
}
