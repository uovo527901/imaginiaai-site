import { createHmac, timingSafeEqual } from "node:crypto";

const sessionName = "imaginia_admin";
const sessionAge = 60 * 60;
const galleryScope = "imaginia-gallery";
const generationScope = "imaginia-generation";

function signSession(expiry, password, scope) {
  return createHmac("sha256", password).update(`${scope}:${expiry}`).digest("hex");
}

function sessionCookie(value, maxAge) {
  return `${sessionName}=${value}; Path=/; HttpOnly; Secure; SameSite=Strict; Max-Age=${maxAge}`;
}

export function startAdminSession(password, allowGeneration) {
  const expiry = Math.floor(Date.now() / 1000) + sessionAge;
  const scope = allowGeneration ? generationScope : galleryScope;
  return sessionCookie(`${expiry}.${signSession(expiry, password, scope)}`, sessionAge);
}

export function clearAdminSession() {
  return sessionCookie("", 0);
}

function hasSession(cookieHeader, scopes) {
  const cookie = cookieHeader?.split(/;\s*/).find(value => value.startsWith(`${sessionName}=`));
  const [expiry, signature] = cookie?.slice(sessionName.length + 1).split(".") ?? [];
  if (!/^\d{10}$/.test(expiry) || Number(expiry) <= Math.floor(Date.now() / 1000) || !/^[a-f0-9]{64}$/.test(signature)) return false;
  const password = process.env.ADMIN_PASSWORD;
  if (!password) return false;
  const actual = Buffer.from(signature, "hex");
  return scopes.some(scope => timingSafeEqual(actual, Buffer.from(signSession(expiry, password, scope), "hex")));
}

export function hasAdminSession(cookieHeader) {
  return hasSession(cookieHeader, [galleryScope, generationScope]);
}

export function hasGenerationSession(cookieHeader) {
  return hasSession(cookieHeader, [generationScope]);
}
