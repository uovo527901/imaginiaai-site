import { getDeployStore, getStore } from "@netlify/blobs";
import { characterPartBytes } from "../../lipsync-character-config.mjs";

export const characterStore = () => process.env.CONTEXT === "production"
  ? getStore({ name: "lipsync-characters", consistency: "strong" })
  : getDeployStore({ name: "lipsync-characters", consistency: "strong" });
export const mediaIdPattern = /^\d{13}-[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/;
export const uploadLifetime = 60 * 60 * 1000;
export const mediaPrefix = id => `media/${id}/`;
export const partKey = (id, part) => `${mediaPrefix(id)}${part}`;
export const manifestKey = id => `${mediaPrefix(id)}manifest`;
export const countParts = size => Math.ceil(size / characterPartBytes);

export async function removeCharacterMedia(store, id) {
  const { blobs } = await store.list({ prefix: mediaPrefix(id) });
  await Promise.all(blobs.map(({ key }) => store.delete(key)));
}
