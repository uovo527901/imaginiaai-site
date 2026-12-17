const verticalFov = 40;
const focalLength = 210 / Math.tan(verticalFov * Math.PI / 360);
const minFaceDistance = 72;
export const cameraUnitsPerMeter = 146;

const dot = (first, second) => first.x * second.x + first.y * second.y + first.z * second.z;
const subtract = (first, second) => ({ x: first.x - second.x, y: first.y - second.y, z: first.z - second.z });

export function mannequinHeadPosition(person, action, rotate) {
  const scale = person.height / 100 * .92;
  const headHeight = action.head === 'down' ? 19 : action.head === 'up' ? 11 : 15;
  const headOffset = action.head === 'tilt' ? 5 : 0;
  const local = rotate(headOffset * scale, (282 - headHeight) * scale, 3 * scale);
  return { x: person.wx + local.x, y: person.wy + local.y, z: person.wz + local.z };
}

export function createManualCamera(position, head) {
  const delta = subtract(head, position);
  const distance = Math.hypot(delta.x, delta.y, delta.z);
  const forward = distance ? { x: delta.x / distance, y: delta.y / distance, z: delta.z / distance } : { x: 0, y: 0, z: -1 };
  const horizontal = Math.hypot(forward.x, forward.z);
  const right = horizontal > 1e-8 ? { x: -forward.z / horizontal, y: 0, z: forward.x / horizontal } : { x: 1, y: 0, z: 0 };
  const up = { x: right.z * -forward.y, y: right.z * forward.x - right.x * forward.z, z: right.x * forward.y };

  function project(horizontal, vertical, groundDepth) {
    const offset = subtract({ x: horizontal, y: vertical, z: groundDepth }, position);
    const depth = dot(offset, forward);
    const scale = focalLength / Math.max(12.5, depth);
    return { x: dot(offset, right) * scale, y: -dot(offset, up) * scale, depth };
  }

  function projectMannequin(anchor) {
    const center = project(anchor.x, anchor.y, anchor.z);
    const scale = focalLength / Math.max(minFaceDistance, center.depth);
    return (horizontal, vertical, groundDepth) => {
      const offset = subtract({ x: horizontal, y: vertical, z: groundDepth }, anchor);
      return { x: center.x + dot(offset, right) * scale, y: center.y - dot(offset, up) * scale, depth: center.depth + dot(offset, forward) };
    };
  }

  return {
    position, forward, right, up, distance, project, projectMannequin,
    yaw: Math.atan2(forward.x, -forward.z) * 180 / Math.PI,
    magnification: focalLength / Math.max(minFaceDistance, distance),
  };
}

export function createSceneCamera({ actors, subject, yaw, height, distance, position }) {
  const head = subject?.pose.head;
  const offset = position && head && subtract(head, position);
  const face = offset ? Math.hypot(offset.x, offset.y, offset.z) < .9 * cameraUnitsPerMeter : distance < .9;
  const group = actors.length > 1 && !face;
  const points = (group ? actors : subject ? [subject] : []).flatMap(({ person, pose }) => {
    const extent = Math.max(80, Math.abs(pose.head.x - person.wx) + 30, Math.abs(pose.head.z - person.wz) + 30);
    return [-extent, extent].flatMap(across => [-extent, extent].flatMap(depth => [person.wy, pose.head.y + 24].map(vertical => ({
      x: person.wx + across, y: vertical, z: person.wz + depth,
    }))));
  });
  const midpoint = axis => (Math.min(...points.map(point => point[axis])) + Math.max(...points.map(point => point[axis]))) / 2;
  const target = face && head ? head : points.length ? { x: midpoint('x'), y: midpoint('y'), z: midpoint('z') } : { x: 0, y: 40, z: 0 };
  if (position) return createManualCamera(position, group ? target : head ?? target);

  if (subject && !group && !face && distance < 1.8) target.y = (target.y + subject.pose.head.y) / 2;
  const radians = yaw * Math.PI / 180;
  const cameraHeight = face && subject ? subject.pose.head.y + (height - 1.2) * cameraUnitsPerMeter : height * cameraUnitsPerMeter;
  const orbit = radius => createManualCamera({ x: target.x + Math.sin(radians) * radius, y: cameraHeight, z: target.z + Math.cos(radians) * radius }, target);
  let radius = distance * cameraUnitsPerMeter;
  let camera = orbit(radius);
  if (group || (!face && distance >= 1.8)) {
    for (let step = 0; step < 12 && points.some(point => {
      const projected = camera.project(point.x, point.y, point.z);
      return projected.depth < minFaceDistance || Math.abs(projected.x) > 294 || Math.abs(projected.y) > 186;
    }); step++) camera = orbit(radius *= 1.2);
  }
  return camera;
}

export function stageDragPoint(svg, event) {
  return new DOMPoint(event.clientX, event.clientY).matrixTransform(svg.getScreenCTM().inverse());
}

export function moveManualCamera(position, screenDelta, { yaw, pitch, magnification, raise }, head) {
  const radians = yaw * Math.PI / 180;
  const across = screenDelta.x / magnification;
  const depth = raise ? 0 : screenDelta.y / (magnification * Math.max(.35, Math.abs(Math.sin((18 + pitch) * Math.PI / 180))));
  const next = {
    x: position.x + Math.cos(radians) * across - Math.sin(radians) * depth,
    y: Math.max(0, position.y - (raise ? screenDelta.y / magnification : 0)),
    z: position.z + Math.sin(radians) * across + Math.cos(radians) * depth,
  };
  if (!head) return next;

  let offset = subtract(next, head);
  let distance = Math.hypot(offset.x, offset.y, offset.z);
  if (distance >= minFaceDistance) return next;
  if (distance < 1e-8) {
    offset = subtract(position, head);
    distance = Math.hypot(offset.x, offset.y, offset.z);
    if (distance < 1e-8) return { ...head, z: head.z + minFaceDistance };
  }
  const clearance = minFaceDistance / distance;
  return { x: head.x + offset.x * clearance, y: Math.max(0, head.y + offset.y * clearance), z: head.z + offset.z * clearance };
}
