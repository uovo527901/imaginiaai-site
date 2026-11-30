import { aspectRatios, dubLanguages, lightStyles, toolOptions, toolMediaPath, uploadFormats } from '../../academy/tool-config.mjs';
import { completeUpload, toolStore } from './academy-tool-media.mjs';

export function toolInstructions({ tool, option, duration }) {
  const settings = { task: 'editing', aspect_ratio: 'auto', duration: 'auto' };
  switch (tool) {
    case 'smart-shot': {
      const storyboard = typeof option === 'string' ? option.trim() : '';
      if (!storyboard || storyboard.length > 1500) return null;
      return { task: 'reference', prompt: `Use @Video1 as the source for characters, setting, and visual continuity. Create a cinematic sequence following this storyboard in order:\n${storyboard}` };
    }
    case 'resize-video':
      if (!aspectRatios.includes(option)) return null;
      return { task: 'reference', aspect_ratio: option,
        duration: Number.isInteger(duration) && duration >= 4 && duration <= 30 ? String(duration) : 'auto',
        prompt: `Reframe @Video1 to ${option}. Keep the principal subjects and action in frame. Preserve the shot order, camera motion, timing, and audio as closely as possible. Do not stretch the picture.` };
    case 'dub-video':
      if (typeof option !== 'string' || !Object.hasOwn(dubLanguages, option)) return null;
      return { ...settings, prompt: `Dub the original spoken dialogue in @Video1 into ${dubLanguages[option]}. Generate natural spoken ${dubLanguages[option]} that conveys the same meaning and matches each speaker's timing and tone. Preserve the scene, non-speech audio, and camera movement. No captions or text.` };
    case 'replace-background':
      return { ...settings, prompt: 'Edit @Video1: replace only the background with the setting in @Image1. Match the background perspective to each shot, and preserve the foreground subjects, their appearance and motion, and the camera movement.' };
    case 'relight-video':
      if (!lightStyles.has(option)) return null;
      return { ...settings, prompt: `Relight @Video1 with ${lightStyles.get(option)[1]}. Change only the lighting, reflections, and shadows. Preserve the scene geometry, subjects, motion, and framing.` };
    case 'lip-sync':
      return { ...settings, prompt: 'Edit @Video1 so the visible speaker’s lips follow the timing and phonemes of @Audio1. Use @Audio1 as the spoken audio instead of the original dialogue. Keep the speaker’s identity, gestures, camera motion, and background unchanged.' };
    default:
      return null;
  }
}

export async function prepareToolGeneration(args, origin) {
  const instructions = toolInstructions(args);
  if (!instructions) return { error: 'option' };
  const field = toolOptions.get(args.tool).field;
  const inputs = [['video', args.videoId]];
  if (uploadFormats.has(field)) inputs.push([field, args.referenceId]);
  const store = toolStore();
  const manifests = await Promise.all(inputs.map(([kind, id]) => completeUpload(store, id, kind)));
  if (manifests.some(manifest => !manifest)) return { error: 'file' };

  const payload = { resolution: '720p', codec: 'H264', output_format: 'mp4', generate_audio: true, ...instructions };
  const records = inputs.map(([kind, id], index) => {
    const manifest = manifests[index];
    const [extension] = Object.entries(uploadFormats.get(kind).types).find(([, type]) => type === manifest.type);
    const filename = `source.${extension}`;
    payload[`${kind}_urls`] = [new URL(`${toolMediaPath}${id}/${filename}`, origin).href];
    return [id, { ...manifest, extension: filename }];
  });
  return {
    payload,
    publish: () => Promise.all(records.map(([id, manifest]) => store.setJSON(`uploads/${id}/manifest`, manifest))),
  };
}
