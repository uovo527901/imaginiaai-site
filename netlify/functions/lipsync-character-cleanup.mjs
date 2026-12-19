import { getDatabase } from "@netlify/database";
import { characterStore, mediaIdPattern, removeCharacterMedia } from "../lib/lipsync-characters.mjs";

export default async function cleanupCharacterUploads() {
  const store = characterStore();
  const { sql } = getDatabase();
  const cutoff = Date.now() - 24 * 60 * 60 * 1000;
  for await (const page of store.list({ prefix: "media/", directories: true, paginate: true })) {
    const expired = page.directories.map(directory => directory.split("/")[1])
      .filter(id => mediaIdPattern.test(id) && Number(id.slice(0, 13)) < cutoff);
    if (!expired.length) continue;
    const used = new Set((await sql`SELECT media_id FROM lipsync_characters WHERE media_id = ANY(${expired}::text[])`).map(record => record.media_id));
    for (const id of expired) if (!used.has(id)) await removeCharacterMedia(store, id);
  }
}

export const config = { schedule: "@daily" };
