import * as THREE from "https://cdn.jsdelivr.net/npm/three@0.180.0/build/three.module.min.js";

export const captureRate = 20;
export const joints = ["hips", "chest", "head", ...["left", "right"].flatMap(side =>
  ["shoulder", "elbow", "wrist", "hip", "knee", "ankle", "toe"].map(part => `${side}${part}`))];

const up = new THREE.Vector3(0, 1, 0);
const down = new THREE.Vector3(0, -1, 0);
const forward = new THREE.Vector3(0, 0, 1);
const across = new THREE.Vector3(1, 0, 0);

function direction(start, end, fallback) {
  if (!start || !end || start.distanceToSquared(end) < 1e-8) return fallback.clone();
  return end.clone().sub(start).normalize();
}

export function createPoseSolver(smoothing = 1, anchorFirstPose = false) {
  let previous, floor;
  return (source, travel) => {
    const solved = { hips: new THREE.Vector3(travel.x, .79 + travel.y, travel.z) };
    const trunk = direction(source.hips, source.chest, up);
    const shoulders = direction(source.rightshoulder, source.leftshoulder, across);
    const pelvis = direction(source.righthip, source.lefthip, shoulders);
    const facing = shoulders.clone().cross(trunk).normalize();
    if (facing.lengthSq() < .01) facing.copy(forward);
    solved.chest = solved.hips.clone().addScaledVector(trunk, .57);
    solved.head = solved.chest.clone().addScaledVector(direction(source.chest, source.head, trunk), .27);
    for (const [side, sign] of [["left", 1], ["right", -1]]) {
      const shoulder = `${side}shoulder`, elbow = `${side}elbow`, wrist = `${side}wrist`;
      const hip = `${side}hip`, knee = `${side}knee`, ankle = `${side}ankle`, toe = `${side}toe`;
      solved[shoulder] = solved.chest.clone().addScaledVector(shoulders, sign * .32);
      solved[hip] = solved.hips.clone().addScaledVector(pelvis, sign * .135);
      for (const [start, end, length, fallback] of [
        [shoulder, elbow, .29, down], [elbow, wrist, .28, down],
        [hip, knee, .385, down], [knee, ankle, .36, down], [ankle, toe, .16, facing],
      ]) {
        const lastDirection = previous ? direction(previous[start], previous[end], fallback) : fallback;
        solved[end] = solved[start].clone().addScaledVector(direction(source[start], source[end], lastDirection), length);
      }
    }
    const sole = Math.min(...["leftankle", "rightankle", "lefttoe", "righttoe"].map(name => solved[name].y)) - .045;
    if (floor === undefined) floor = anchorFirstPose ? sole : 0;
    const lift = Math.max(-floor, -sole);
    for (const name of joints) solved[name].y += lift;
    if (previous && smoothing < 1) for (const name of joints) solved[name].lerp(previous[name], 1 - smoothing);
    previous = solved;
    return joints.flatMap(name => solved[name].toArray().map(component => Math.round(component * 10_000) / 10_000));
  };
}

export function poseAtTime(clip, time) {
  const { frames } = clip;
  if (time <= frames[0].time) return frames[0].pose;
  if (time >= frames.at(-1).time) return frames.at(-1).pose;
  let low = 0, high = frames.length - 1;
  while (high - low > 1) {
    const middle = (low + high) >>> 1;
    if (frames[middle].time <= time) low = middle;
    else high = middle;
  }
  const start = frames[low], end = frames[high];
  const blend = (time - start.time) / (end.time - start.time);
  return start.pose.map((value, index) => THREE.MathUtils.lerp(value, end.pose[index], blend));
}
