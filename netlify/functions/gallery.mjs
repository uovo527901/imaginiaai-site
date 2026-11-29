import { getDatabase } from "@netlify/database";
import { clearAdminSession, hasAdminSession } from "../lib/admin-session.mjs";

function json(body, status = 200, headers = {}) {
  return Response.json(body, { status, headers: { "Cache-Control": "no-store", ...headers } });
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
    if (action === "lock") return json({ ok: true }, 200, { "Set-Cookie": clearAdminSession() });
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
