import { getDatabase } from "@netlify/database";
import { defaultPricing, validatePricing } from "../../pricing-config.mjs";
import { hasAdminSession } from "./gallery.mjs";

function json(body, status = 200) {
  return Response.json(body, { status, headers: { "Cache-Control": "no-store" } });
}

export default async function homePricing(request) {
  if (request.method === "GET") {
    try {
      const [saved] = await getDatabase().sql`SELECT config FROM imaginia_home_pricing WHERE singleton`;
      return json(saved ? validatePricing(saved.config) : defaultPricing);
    } catch {
      return json({ error: "Pricing unavailable" }, 503);
    }
  }

  if (request.method !== "PUT") return json({ error: "Method not allowed" }, 405);
  if (!hasAdminSession(request.headers.get("cookie"))) return json({ error: "Admin login required" }, 401);
  if (request.headers.get("origin") !== new URL(request.url).origin) return json({ error: "Origin not allowed" }, 403);
  if (request.headers.get("content-type")?.split(";")[0].trim().toLowerCase() !== "application/json") {
    return json({ error: "Expected JSON" }, 415);
  }

  const body = await request.text();
  if (Buffer.byteLength(body) > 32 * 1024) return json({ error: "Pricing data is too large" }, 413);
  let config;
  try {
    config = validatePricing(JSON.parse(body));
  } catch {
    return json({ error: "Invalid pricing data" }, 400);
  }
  try {
    await getDatabase().sql`INSERT INTO imaginia_home_pricing (config) VALUES (${JSON.stringify(config)}::jsonb)
      ON CONFLICT (singleton) DO UPDATE SET config = EXCLUDED.config`;
    return json(config);
  } catch {
    return json({ error: "Could not save pricing" }, 503);
  }
}
