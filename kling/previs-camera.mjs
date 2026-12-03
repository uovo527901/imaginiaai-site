export const cameraKeyframes = [0, 2, 5, 10];

const frontDistance = 6;
const dollyDistance = progress => 8.4 - 3.6 * progress;

export const cameraPresets = [
  {
    id: "orbit-360",
    label: "Orbit 360",
    instruction: "one continuous smooth 360-degree orbit, constant speed, never stops, never zooms",
    positions: ["Front of subject", "Front right · 72°", "Behind subject · 180°", "Back at start · 360°"],
    position(progress) {
      const angle = 2 * Math.PI * progress;
      return [frontDistance * Math.sin(angle), 0, frontDistance * Math.cos(angle)];
    },
  },
  {
    id: "dolly-in",
    label: "Dolly In",
    instruction: "one smooth forward dolly from a wide shot to a close shot, physically moving toward the subject at constant speed, fixed lens, no zoom",
    positions: ["Wide starting position", "Advancing toward subject", "Midway to subject", "Close to subject"],
    position: progress => [0, 0, dollyDistance(progress)],
  },
  {
    id: "pull-back",
    label: "Pull Back",
    instruction: "one smooth backward dolly away from the subject, starting close and revealing more of the surroundings, fixed lens, no zoom",
    positions: ["Close to subject", "Moving away from subject", "Midway to wide shot", "Wide ending position"],
    position: progress => [0, 0, dollyDistance(1 - progress)],
  },
  {
    id: "crane-up",
    label: "Crane Up",
    instruction: "one smooth vertical crane rise from eye level to a high angle, tilting down to keep the subject centered, fixed lens, no zoom",
    positions: ["Eye level", "Just above eye level", "Halfway up the rise", "High angle looking down"],
    position: progress => [0, 4.2 * progress, frontDistance],
  },
  {
    id: "push-in",
    label: "Push In",
    instruction: "a slow, subtle forward camera push toward the subject, keeping the same angle and a fixed lens, no zoom",
    positions: ["Starting frame", "Gentle forward move", "Slightly closer", "Subtle close framing"],
    position: progress => [0, 0, frontDistance - .8 * progress],
  },
  {
    id: "static",
    label: "Static",
    instruction: "locked-off camera for the entire shot, fixed framing, no camera motion or zoom",
    positions: Array(4).fill("Locked at starting position"),
    position: () => [0, 0, frontDistance],
  },
];

function projector(width, height, focal, [cameraX, cameraY, cameraZ]) {
  const distance = Math.hypot(cameraX, cameraY, cameraZ);
  const levelDistance = Math.hypot(cameraX, cameraZ);
  return (worldX, worldY, worldZ = 0) => {
    const horizontal = (cameraZ * worldX - cameraX * worldZ) / levelDistance;
    const vertical = (levelDistance * worldY - cameraY * (cameraX * worldX + cameraZ * worldZ) / levelDistance) / distance;
    const depth = distance - (cameraX * worldX + cameraY * worldY + cameraZ * worldZ) / distance;
    return [width / 2 + focal * horizontal / depth, height / 2 - focal * vertical / depth];
  };
}

function outline(context, points) {
  context.beginPath();
  for (const [horizontal, vertical] of points) context.lineTo(horizontal, vertical);
  context.closePath();
}

function drawPhotoTriangle(context, still, sourceX, sourceY, width, height, origin, horizontal, vertical) {
  const edgeX = [horizontal[0] - origin[0], horizontal[1] - origin[1]];
  const edgeY = [vertical[0] - origin[0], vertical[1] - origin[1]];
  const area = Math.abs(edgeX[0] * edgeY[1] - edgeX[1] * edgeY[0]);
  if (area < .01) return;

  const centerX = (origin[0] + horizontal[0] + vertical[0]) / 3;
  const centerY = (origin[1] + horizontal[1] + vertical[1]) / 3;
  const longestEdge = Math.max(Math.hypot(...edgeX), Math.hypot(...edgeY), Math.hypot(edgeX[0] - edgeY[0], edgeX[1] - edgeY[1]));
  const overlap = Math.min(2, 1.8 * longestEdge / area);
  context.save();
  outline(context, [origin, horizontal, vertical].map(([pointX, pointY]) => [
    pointX + overlap * (pointX - centerX), pointY + overlap * (pointY - centerY),
  ]));
  context.clip();
  context.translate(...origin);
  context.transform(edgeX[0] / width, edgeX[1] / width, edgeY[0] / height, edgeY[1] / height, 0, 0);
  context.drawImage(still, -sourceX, -sourceY);
  context.restore();
}

export function drawPresetCamera(context, still, preset) {
  const { width, height } = still;
  if (preset.label === "Static") return () => context.drawImage(still, 0, 0);

  const focal = Math.max(width, height) * .95;
  const photoScale = .75 * frontDistance / focal;
  const ground = -height * photoScale / 2 - .18;

  return progress => {
    const camera = preset.position(progress);
    const project = projector(width, height, focal, camera);
    const point = (sourceX, sourceY) => project((sourceX - width / 2) * photoScale, (height / 2 - sourceY) * photoScale);

    context.fillStyle = "#101823";
    context.fillRect(0, 0, width, height);
    context.beginPath();
    for (let line = -4; line <= 4; line++) {
      context.moveTo(...project(-4, ground, line));
      context.lineTo(...project(4, ground, line));
      context.moveTo(...project(line, ground, -4));
      context.lineTo(...project(line, ground, 4));
    }
    context.strokeStyle = "#354558";
    context.stroke();

    const corners = [point(0, 0), point(width, 0), point(width, height), point(0, height)];
    if (!camera[0] && !camera[1]) {
      const [left, top] = corners[0];
      context.drawImage(still, left, top, corners[2][0] - left, corners[2][1] - top);
    } else {
      context.save();
      outline(context, corners);
      context.clip();
      const strips = 20;
      const stripWidth = camera[1] ? width : width / strips;
      const stripHeight = camera[1] ? height / strips : height;
      for (let strip = 0; strip < strips; strip++) {
        const left = camera[1] ? 0 : strip * stripWidth;
        const top = camera[1] ? strip * stripHeight : 0;
        const right = left + stripWidth;
        const bottom = top + stripHeight;
        const topLeft = point(left, top);
        const topRight = point(right, top);
        const bottomLeft = point(left, bottom);
        const bottomRight = point(right, bottom);
        drawPhotoTriangle(context, still, left, top, stripWidth, stripHeight, topLeft, topRight, bottomLeft);
        drawPhotoTriangle(context, still, right, bottom, -stripWidth, -stripHeight, bottomRight, bottomLeft, topRight);
      }
      context.restore();
    }
    outline(context, corners);
    context.strokeStyle = "#728193";
    context.stroke();
  };
}
