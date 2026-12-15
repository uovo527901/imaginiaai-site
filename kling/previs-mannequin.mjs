import * as THREE from "https://cdn.jsdelivr.net/npm/three@0.180.0/build/three.module.min.js";
import { joints } from "./previs-mocap-pose.mjs";

const material = color => new THREE.MeshStandardMaterial({ color, roughness: .45 });
const bodyMaterials = [material(0x3fa9ff), material(0xff3b30)];
const jointMaterial = material(0xffffff);
const eyeMaterial = material(0x0a0a0a);
export const headRadius = .115;
export const restHeadHeight = 1.7 - headRadius;
const headOffset = .045;
const ankleHeight = .045;
const shoeThicknessScale = .55;

function splitSurface(geometry, component = 2) {
  const indices = geometry.getIndex().array;
  const positions = geometry.getAttribute("position").array;
  const front = [], back = [];
  for (let index = 0; index < indices.length; index += 3) {
    const [first, second, third] = indices.subarray(index, index + 3);
    const side = positions[first * 3 + component] + positions[second * 3 + component] + positions[third * 3 + component];
    (side >= 0 ? front : back).push(first, second, third);
  }
  geometry.setIndex(front.concat(back));
  geometry.addGroup(0, front.length, 0);
  geometry.addGroup(front.length, back.length, 1);
  return geometry;
}

const capsule = (radius, length, component) => splitSurface(new THREE.CapsuleGeometry(radius, length - 2 * radius, 6, 16, 2), component);
const headGeometry = splitSurface(new THREE.SphereGeometry(headRadius, 24, 16));
const sphere = new THREE.SphereGeometry(1, 16, 12);
const torsoGeometry = capsule(.16, .55);
const pelvisGeometry = capsule(.095, .39);
const shoulderGeometry = capsule(.075, .61);
const shoeGeometry = capsule(ankleHeight, .21, 1);
const limbSegments = [
  ["shoulder", "elbow", .29, .05], ["elbow", "wrist", .28, .045],
  ["hip", "knee", .385, .07], ["knee", "ankle", .36, .055],
].map(([start, end, length, radius]) => ({ start, end, length, geometry: capsule(radius, length) }));
const jointSizes = Object.entries({ shoulder: .06, elbow: .055, wrist: .04, hip: .07, knee: .06, ankle: .045 });
const rest = { hips: [0, .79, 0], chest: [0, 1.36, 0], head: [0, restHeadHeight + headOffset, 0] };
for (const [side, sign] of [["left", 1], ["right", -1]]) {
  for (const [part, x, y, z] of [
    ["shoulder", .32, 1.36, 0], ["elbow", .32, 1.07, 0], ["wrist", .32, .79, 0],
    ["hip", .135, .79, 0], ["knee", .135, .405, 0], ["ankle", .135, ankleHeight, 0], ["toe", .135, ankleHeight, .16],
  ]) rest[side + part] = [sign * x, y, z];
}
const restPose = joints.flatMap(name => rest[name]);
const up = new THREE.Vector3(0, 1, 0);
const front = new THREE.Vector3(0, 0, 1);
const across = new THREE.Vector3(1, 0, 0);

export function createMannequin() {
  const person = new THREE.Group();
  function mesh(parent, geometry, appearance = bodyMaterials) {
    const part = new THREE.Mesh(geometry, appearance);
    parent.add(part);
    return part;
  }
  function ball(parent, radius, appearance = jointMaterial) {
    const part = mesh(parent, sphere, appearance);
    part.scale.setScalar(radius);
    return part;
  }
  const hipsBand = mesh(person, pelvisGeometry);
  const shoulderBand = mesh(person, shoulderGeometry);
  const torso = mesh(person, torsoGeometry);
  torso.scale.set(1.2, 1, .85);
  const neck = ball(person, .06);
  const head = mesh(person, headGeometry);
  ball(head, .022).position.set(0, .046, .105);
  for (const x of [-.04, .04]) ball(head, .012, eyeMaterial).position.set(x, -.013, .105);

  const points = Object.fromEntries(joints.map(name => [name, new THREE.Vector3()]));
  const sides = ["left", "right"].map(side => ({
    segments: limbSegments.map(({ start, end, length, geometry }) => ({
      part: mesh(person, geometry), start: points[side + start], end: points[side + end], length,
    })),
    joints: jointSizes.map(([name, radius]) => [ball(person, radius), points[side + name]]),
    ankle: points[side + "ankle"], toe: points[side + "toe"], shoe: mesh(person, shoeGeometry),
  }));
  const axis = new THREE.Vector3(), lateral = new THREE.Vector3(), depth = new THREE.Vector3();
  const facing = new THREE.Vector3(), shoulderAxis = new THREE.Vector3();
  const basis = new THREE.Matrix4();
  function align(part, frontHint, sideHint = shoulderAxis) {
    if (axis.lengthSq() < 1e-8) axis.copy(up);
    axis.normalize();
    lateral.crossVectors(axis, frontHint);
    if (lateral.lengthSq() < 1e-8) lateral.crossVectors(axis, sideHint).cross(axis);
    if (lateral.lengthSq() < 1e-8) lateral.crossVectors(axis, Math.abs(axis.y) < .9 ? up : front);
    lateral.normalize();
    depth.crossVectors(lateral, axis);
    part.quaternion.setFromRotationMatrix(basis.makeBasis(lateral, axis, depth));
  }

  function show(pose = restPose) {
    joints.forEach((name, index) => points[name].fromArray(pose, index * 3));
    const { hips, chest, head: headPoint, leftshoulder, rightshoulder, lefthip, righthip } = points;
    axis.subVectors(chest, hips);
    shoulderAxis.subVectors(leftshoulder, rightshoulder).normalize();
    if (shoulderAxis.lengthSq() < 1e-8) shoulderAxis.copy(across);
    facing.crossVectors(shoulderAxis, axis).normalize();
    if (facing.lengthSq() < 1e-8) facing.copy(front);
    align(torso, facing);
    torso.position.copy(hips).lerp(chest, .56);
    shoulderBand.position.copy(chest);
    axis.copy(shoulderAxis);
    align(shoulderBand, facing);
    hipsBand.position.copy(hips);
    axis.subVectors(lefthip, righthip);
    align(hipsBand, facing);

    axis.subVectors(headPoint, chest);
    align(head, facing);
    head.position.copy(headPoint).addScaledVector(axis, -headOffset);
    neck.position.copy(chest).lerp(head.position, .44);

    for (const { segments, joints: markers, ankle, toe, shoe } of sides) {
      for (const [part, point] of markers) part.position.copy(point);
      for (const { part, start, end, length } of segments) {
        part.position.copy(start).lerp(end, .5);
        axis.subVectors(start, end);
        part.scale.y = Math.max(axis.length() / length, .01);
        align(part, facing);
      }
      shoe.position.copy(ankle).lerp(toe, .4).addScaledVector(up, ankleHeight * (shoeThicknessScale - 1));
      shoe.scale.z = shoeThicknessScale;
      axis.subVectors(toe, ankle);
      align(shoe, up);
    }
  }

  show();
  return { person, head, show };
}
