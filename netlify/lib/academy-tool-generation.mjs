import { aspectRatios, dubLanguages, lightStyles, toolMediaPath, uploadFormats } from '../../academy/tool-config.mjs';
import { lightingReference } from './academy-light-sphere.mjs';
import { completeUpload, toolStore } from './academy-tool-media.mjs';

export const academyToolModels = new Map([
  ['smart-shot', { app: 'bytedance/seedance-2.5', endpoint: 'flash/reference-to-video' }],
  ['resize-video', { app: 'fal-ai/workflow-utilities', endpoint: 'scale-video' }],
  ['dub-video', { app: 'veed/dubbing' }],
  ['replace-background', { app: 'bria/video', endpoint: 'background-removal/v3' }],
  ['relight-video', { app: 'minimax/h3-max', endpoint: 'relight' }],
  ['lip-sync', { app: 'fal-ai/sync-lipsync', endpoint: 'v3' }],
]);

const resizeDimensions = {
  '16:9': { width: 1280, height: 720 },
  '9:16': { width: 720, height: 1280 },
  '1:1': { width: 720, height: 720 },
};

export function toolPayload({ tool, option }, video, audio) {
  switch (tool) {
    case 'smart-shot': {
      const storyboard = typeof option === 'string' ? option.trim() : '';
      if (!storyboard || storyboard.length > 1500) return null;
      return {
        task: 'reference', video_urls: [video], resolution: '720p', codec: 'H264', output_format: 'mp4',
        prompt: `Use @Video1 as reference for the characters, setting, and visual style. Generate a cinematic video following this storyboard in order:\n${storyboard}`,
      };
    }
    case 'resize-video':
      return aspectRatios.includes(option) ? { video_url: video, ...resizeDimensions[option], mode: 'pad' } : null;
    case 'dub-video':
      return typeof option === 'string' && Object.hasOwn(dubLanguages, option) ? { video_url: video, target_language: option } : null;
    case 'replace-background':
      return { video_url: video, background_color: 'Transparent', output_container_and_codec: 'webm_vp9', preserve_audio: true };
    case 'relight-video':
      return lightStyles.has(option) ? { video_url: video, aspect_ratio: 'adaptive', reference_image_url: lightingReference(option) } : null;
    case 'lip-sync':
      return { video_url: video, audio_url: audio, sync_mode: 'cut_off' };
    default:
      return null;
  }
}

export async function prepareToolGeneration(args, origin) {
  if (!academyToolModels.has(args.tool)) return { error: 'option' };
  const store = toolStore();
  const backgroundId = args.tool === 'replace-background' ? args.referenceId : null;
  const uploads = [['video', args.videoId]];
  if (args.tool === 'lip-sync') uploads.push(['audio', args.referenceId]);
  if (args.tool === 'replace-background') uploads.push(['image', backgroundId]);
  const manifests = await Promise.all(uploads.map(([kind, id]) => completeUpload(store, id, kind)));
  if (manifests.some(manifest => !manifest)) return { error: 'file' };

  const records = uploads.flatMap(([kind, id], index) => {
    if (kind === 'image') return [];
    const manifest = manifests[index];
    const [extension] = Object.entries(uploadFormats.get(kind).types).find(([, type]) => type === manifest.type);
    const filename = `source.${extension}`;
    return [[id, { ...manifest, extension: filename }, new URL(`${toolMediaPath}${id}/${filename}`, origin).href]];
  });
  const payload = toolPayload(args, records[0][2], records[1]?.[2]);
  if (!payload) return { error: 'option' };
  return {
    payload,
    backgroundId,
    publish: () => Promise.all(records.map(([id, manifest]) => store.setJSON(`uploads/${id}/manifest`, manifest))),
  };
}
