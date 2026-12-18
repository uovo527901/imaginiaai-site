import { createHash, randomBytes, scrypt } from "node:crypto";
import { promisify } from "node:util";
import { getDatabase } from "@netlify/database";
import { isPasswordHash, readAdminSession, revokedSessionName, sameValue, sessionAge, sessionName, signSession, verifyAdminSession } from "../lib/admin-session.mjs";

const deriveKey = promisify(scrypt);
function json(body, status = 200, headers = {}) {
  const responseHeaders = new Headers(headers);
  responseHeaders.set("Cache-Control", "no-store");
  return Response.json(body, { status, headers: responseHeaders });
}

function sessionCookie(name, value, maxAge) {
  return `${name}=${value}; Path=/; HttpOnly; Secure; SameSite=Strict; Max-Age=${maxAge}`;
}

function issueSession(id, passwordHash) {
  const expiry = Math.floor(Date.now() / 1000) + sessionAge;
  return { "Set-Cookie": sessionCookie(sessionName, `${expiry}.${id}.${signSession(expiry, passwordHash, id)}`, sessionAge) };
}

export function renewAdminSession(cookieHeader) {
  const passwordHash = process.env.ADMIN_PASSWORD_HASH;
  const id = readAdminSession(cookieHeader, passwordHash);
  return id ? issueSession(id, passwordHash) : {};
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
  return json({ ok: true }, 200, issueSession(randomBytes(16).toString("hex"), passwordHash));
}

export function logoutAdmin(cookieHeader) {
  const headers = new Headers({ "Set-Cookie": sessionCookie(sessionName, "", 0) });
  const id = readAdminSession(cookieHeader, process.env.ADMIN_PASSWORD_HASH);
  if (id) headers.append("Set-Cookie", sessionCookie(revokedSessionName, id, sessionAge));
  return json({ ok: true }, 200, headers);
}

export function hasAdminSession(cookieHeader) {
  return verifyAdminSession(cookieHeader, process.env.ADMIN_PASSWORD_HASH);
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
    if (action === "lock") return logoutAdmin(request.headers.get("cookie"));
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
