import { uploadIdPattern, uploadLifetimeMs } from '../../academy/tool-config.mjs';
import { toolStore } from '../lib/academy-tool-media.mjs';

export default async function academyToolCleanup() {
  const store = toolStore();
  const cutoff = Date.now() - uploadLifetimeMs;
  for await (const page of store.list({ prefix: 'uploads/', directories: true, paginate: true })) {
    for (const directory of page.directories) {
      const id = directory.split('/')[1];
      if (!uploadIdPattern.test(id) || Number(id.slice(0, 13)) >= cutoff) continue;
      const { blobs } = await store.list({ prefix: `uploads/${id}/` });
      await Promise.all(blobs.map(({ key }) => store.delete(key)));
    }
  }
}

export const config = { schedule: '@hourly' };
