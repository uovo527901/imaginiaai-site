import { issueAvatarTicket } from "../lib/home-avatar-ticket.mjs";
import { readMediaRequest, reply } from "../lib/home-media-request.mjs";
import { maxBodyBytes, submit } from "../lib/nano-banana.mjs";

const styles = {
  pixar: "Transform this person into a clearly stylized Pixar-style 3D animated movie character. Sculpt a rounded face, large expressive eyes, smooth stylized skin, and stylized hair. Use soft cinematic lighting and vibrant colors in a fully animated scene. The result must look like a 3D animated film frame, not a photograph, not photorealistic, and not live action.",
  cinematic: "Render this person in a photorealistic, live-action cinematic film still with dramatic movie lighting, shallow depth of field, film color grading, and realistic skin and hair texture. The result must look like footage shot with a real camera, not a 3D animation or a painted illustration.",
  illustration: "Redraw this person and the scene as a flat 2D digital illustration with visible painterly brush strokes, clean shapes, and clear colors. The result must look hand-painted, not 3D, not photorealistic, and not a photograph.",
};

const referencePrompt = "Apply only the selected rendering style to the entire image. Use the reference for likeness and scene content, not for rendering style. Preserve the person's recognizable facial structure, eye shape, nose, mouth, skin tone, age, and distinctive features as rendered in the chosen style. Keep the original hairstyle and clothing, and keep the same necklace if present. Keep the background setting and atmosphere similar to the reference, rendered in the same selected style.";

export default async function homeAvatar(request) {
  const parsed = await readMediaRequest(request, maxBodyBytes);
  if (parsed instanceof Response) return parsed;
  const { input, key } = parsed;
  if (typeof input?.style !== "string" || !Object.hasOwn(styles, input.style)) return reply({ error: "input" }, 400);
  try {
    const response = await submit({
      mode: "edit",
      image: input.image,
      prompt: `${styles[input.style]}\n${referencePrompt}`,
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
