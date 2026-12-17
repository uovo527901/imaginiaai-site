import type { Config } from "@netlify/edge-functions";
import { verifyAdminSession } from "../lib/admin-session.mjs";

export default function generationWorkers(request: Request) {
  if (request.method === "POST" && !verifyAdminSession(request.headers.get("cookie"), Netlify.env.get("ADMIN_PASSWORD_HASH"))) {
    return Response.json({ error: "admin" }, { status: 401, headers: { "Cache-Control": "no-store" } });
  }
}

export const config: Config = {
  path: ["/api/home-video-extend", "/api/magi-normalize", "/api/academy-tool-composite-background"],
};
