import { createHash, randomUUID } from "node:crypto";
import { getStore } from "@netlify/blobs";
import { sessionAge } from "./admin-session.mjs";

const day = 24 * 60 * 60 * 1000;
const store = () => getStore({ name: "lipsync-voice-previews", consistency: "strong" });

export async function cacheVoicePreview(session, voiceId, language, generate) {
  const cache = store();
  const key = `v1/${createHash("sha256").update(session).digest("hex")}/${voiceId}/${language}`;
  const cached = await cache.getWithMetadata(key, { type: "blob" });
  const now = Date.now();
  const expires = now + sessionAge * 1000 + day;
  if (cached?.data.size && !cached.metadata.pending && cached.metadata.expires > now) {
    if (cached.etag && expires - cached.metadata.expires >= day) {
      await cache.set(key, cached.data, { metadata: { expires }, onlyIfMatch: cached.etag }).catch(() => {});
    }
    return cached.data;
  }

  const waiting = () => Response.json({ error: "미리듣기를 준비하고 있습니다. 잠시 후 다시 눌러 주세요." }, {
    status: 409, headers: { "Cache-Control": "no-store" },
  });
  if (cached && cached.metadata.expires > now) return waiting();
  const claim = await cache.set(key, randomUUID(), {
    ...(cached?.etag ? { onlyIfMatch: cached.etag } : { onlyIfNew: true }),
    metadata: { expires: now + 60_000, pending: true },
  });
  if (!claim.modified) return waiting();

  let saved = false;
  try {
    const response = await generate();
    if (!response.ok) return response;
    const audio = await response.blob();
    if (!audio.size) return null;
    saved = (await cache.set(key, audio, { onlyIfMatch: claim.etag, metadata: { expires } })).modified;
    return audio;
  } finally {
    if (!saved) {
      await cache.set(key, "", { onlyIfMatch: claim.etag, metadata: { expires: 0 } }).catch(() => {});
    }
  }
}

export async function clearExpiredVoicePreviews() {
  const cache = store();
  const now = Date.now();
  for await (const { blobs } of cache.list({ prefix: "v1/", paginate: true })) {
    for (const { key } of blobs) {
      const entry = await cache.getMetadata(key);
      if (entry && entry.metadata.expires <= now - day) await cache.delete(key);
    }
  }
}
