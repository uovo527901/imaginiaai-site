import { issueAvatarTicket } from "../lib/home-avatar-ticket.mjs";
import { readMediaRequest, reply } from "../lib/home-media-request.mjs";
import { maxBodyBytes, submit } from "../lib/nano-banana.mjs";

const styles = {
  pixar: "a Pixar-style 3D animated portrait with softly sculpted shapes and warm studio lighting",
  cinematic: "a realistic cinematic portrait with directional lighting and subtle film color grading",
  illustration: "an illustrated portrait with expressive brushwork and a soft, hand-painted background",
};

export default async function homeAvatar(request) {
  const parsed = await readMediaRequest(request, maxBodyBytes);
  if (parsed instanceof Response) return parsed;
  const { input, key } = parsed;
  if (typeof input?.style !== "string" || !Object.hasOwn(styles, input.style)) return reply({ error: "input" }, 400);
  try {
    const response = await submit({
      mode: "edit",
      image: input.image,
      prompt: `Turn this photo into ${styles[input.style]}. Keep the exact same person and clearly recognizable face. Preserve the original face shape, facial proportions, eyes, nose, mouth, skin tone, age, and distinctive features. Do not swap, replace, or beautify the face. Change only the rendering style, lighting, and background.`,
    }, key);
    if (!response.ok) return response;
    const { job } = await response.json();
    return reply({ ticket: issueAvatarTicket(job, key) }, 202);
  } catch {
    return reply({ error: "generate" }, 502);
  }
}

export const config = {
  path: "/api/home-avatar",
  method: "POST",
  rateLimit: { windowLimit: 3, windowSize: 60, aggregateBy: ["ip", "domain"] },
};
