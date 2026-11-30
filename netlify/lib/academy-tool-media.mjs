import { getStore } from '@netlify/blobs';
import { currentUploadId, uploadChunkBytes } from '../../academy/tool-config.mjs';

export const toolStore = () => getStore({ name: 'academy-tool-uploads', consistency: 'strong' });

export async function findUpload(store, id) {
  return currentUploadId(id) ? store.get(`uploads/${id}/manifest`, { type: 'json' }) : null;
}

export function partCount(size) {
  return Math.ceil(size / uploadChunkBytes);
}

export async function completeUpload(store, id, kind) {
  const manifest = await findUpload(store, id);
  if (manifest?.kind !== kind) return null;
  const parts = await Promise.all(Array.from({ length: partCount(manifest.size) }, (_, part) =>
    store.getMetadata(`uploads/${id}/part-${part}`)));
  return parts.every(Boolean) ? manifest : null;
}
