import { getDatabase } from "@netlify/database";
import { studioDurationsFor, studioVideoSizes } from "../../kling/models.mjs";
import { cameraPresets } from "../../kling/previs-camera.mjs";
import { hasAdminSession } from "./gallery.mjs";

function json(body, status = 200) {
  return Response.json(body, { status, headers: { "Cache-Control": "no-store", Vary: "Cookie" } });
}

export default async function videoStudioSettings(request) {
  if (request.method !== "GET" && request.method !== "PUT") return json({ error: "Method not allowed" }, 405);
  if (!hasAdminSession(request.headers.get("cookie"))) return json({ error: "Admin login required" }, 401);

  if (request.method === "GET") {
    try {
      const [saved] = await getDatabase().sql`SELECT settings FROM imaginia_video_studio_settings WHERE singleton`;
      return json({ settings: saved?.settings ?? null });
    } catch {
      return json({ error: "Studio settings unavailable" }, 503);
    }
  }

  if (request.headers.get("origin") !== new URL(request.url).origin) return json({ error: "Origin not allowed" }, 403);
  if (request.headers.get("content-type")?.split(";")[0].trim().toLowerCase() !== "application/json") {
    return json({ error: "Expected JSON" }, 415);
  }

  let settings;
  try {
    const body = await request.text();
    if (Buffer.byteLength(body) > 2048) return json({ error: "Studio settings are too large" }, 413);
    const { model, duration, ratio, cameraPreset } = JSON.parse(body);
    if (!studioDurationsFor(model).includes(duration) || typeof ratio !== "string" || !Object.hasOwn(studioVideoSizes, ratio) ||
        !(cameraPreset === null || cameraPresets.some(preset => preset.id === cameraPreset))) {
      return json({ error: "Invalid Studio settings" }, 400);
    }
    settings = { model, duration, ratio, cameraPreset };
  } catch {
    return json({ error: "Invalid Studio settings" }, 400);
  }

  try {
    await getDatabase().sql`INSERT INTO imaginia_video_studio_settings (settings) VALUES (${JSON.stringify(settings)}::jsonb)
      ON CONFLICT (singleton) DO UPDATE SET settings = EXCLUDED.settings`;
    return json({ settings });
  } catch {
    return json({ error: "Could not save Studio settings" }, 503);
  }
}
