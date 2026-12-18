import { clearExpiredVoicePreviews } from "../lib/lipsync-voice-preview.mjs";

export default async function lipsyncVoicePreviewCleanup() {
  await clearExpiredVoicePreviews();
}

export const config = { schedule: "@daily" };
