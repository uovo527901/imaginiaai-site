import { cameraUnitsPerMeter } from './manual-camera.mjs';

export const mannequinHeight = 1.85;
export const headLength = mannequinHeight / 7.5;
const legLength = .46;
const ankleHeight = .065;
const hipHeight = ankleHeight + 2 * legLength;
const headRadius = headLength / 2 / 1.3;
const chinHeight = mannequinHeight - headLength;
const neckHeight = 1.526;
const upperArmLength = .295;
const forearmLength = .255;

const sides = [
  { suffix: 'L', label: '왼쪽', sign: -1 },
  { suffix: 'R', label: '오른쪽', sign: 1 },
];
export const mannequinJoints = [
  ['pelvis', '골반'], ['waist', '허리'], ['chest', '가슴'], ['neck', '목'], ['head', '머리'],
  ...sides.flatMap(({ suffix, label }) => [
    ['shoulder', '어깨'], ['elbow', '팔꿈치'], ['wrist', '손목'],
    ['hip', '고관절'], ['knee', '무릎'], ['ankle', '발목'],
  ].map(([id, part]) => [`${id}${suffix}`, `${label} ${part}`])),
];

const origin = [0, 0, 0];
const identity = [[1, 0, 0], [0, 1, 0], [0, 0, 1]];
const add = (first, second) => first.map((value, index) => value + second[index]);
const subtract = (first, second) => first.map((value, index) => value - second[index]);
const dot = (first, second) => first[0] * second[0] + first[1] * second[1] + first[2] * second[2];
const cross = (first, second) => [
  first[1] * second[2] - first[2] * second[1],
  first[2] * second[0] - first[0] * second[2],
  first[0] * second[1] - first[1] * second[0],
];
const magnitude = vector => Math.hypot(...vector);
const normalize = vector => {
  const length = magnitude(vector) || 1;
  return vector.map(value => value / length);
};
const apply = (basis, vector) => [0, 1, 2].map(index => (
  basis[0][index] * vector[0] + basis[1][index] * vector[1] + basis[2][index] * vector[2]
));
const compose = (parent, local) => local.map(axis => apply(parent, axis));
const relative = (parent, target) => target.map(axis => parent.map(reference => dot(reference, axis)));

function euler({ x: pitch = 0, y: yaw = 0, z: roll = 0 } = {}) {
  if (!pitch && !yaw && !roll) return identity;
  const [angleX, angleY, angleZ] = [pitch, yaw, roll].map(angle => angle * Math.PI / 180);
  const [cosX, cosY, cosZ] = [angleX, angleY, angleZ].map(Math.cos);
  const [sinX, sinY, sinZ] = [angleX, angleY, angleZ].map(Math.sin);
  return identity.map(([horizontal, height, depth]) => {
    const turned = horizontal * cosY + depth * sinY;
    const forward = -horizontal * sinY + depth * cosY;
    const vertical = height * cosX - forward * sinX;
    return [turned * cosZ - vertical * sinZ, turned * sinZ + vertical * cosZ, height * sinX + forward * cosX];
  });
}

function aimedDown(direction) {
  if (magnitude(direction) < 1e-6) return identity;
  const up = normalize(direction.map(value => -value));
  const reference = Math.abs(up[2]) > .94 ? [0, 1, 0] : [0, 0, 1];
  const across = normalize(cross(up, reference));
  return [across, up, cross(across, up)];
}

function tint(normal, material) {
  if (material === 'mark') return '#F2F7FF';
  const color = normal[2] >= 0 ? [63, 169, 255] : [255, 59, 48];
  const light = 0.94 + .12 * dot(normal, [-.33, .85, .35]);
  return `rgb(${color.map(channel => Math.min(255, Math.round(channel * light))).join(',')})`;
}

function loft(rows, { sides: segments = 12, bevel = 1, material = 'wood' } = {}) {
  const vertices = rows.flatMap(([height, width, front, back = front, shift = 0]) => (
    Array.from({ length: segments }, (_, index) => {
      const angle = index * 2 * Math.PI / segments;
      const shape = value => Math.sign(value) * Math.abs(value) ** bevel;
      const depth = shape(Math.sin(angle));
      return [width * shape(Math.cos(angle)), height, shift + depth * (depth >= 0 ? front : back)];
    })
  ));
  const polygons = [];
  for (let row = 0; row + 1 < rows.length; row++) {
    for (let section = 0; section < segments; section++) {
      const lower = row * segments;
      const next = (section + 1) % segments;
      polygons.push([lower + section, lower + section + segments, lower + next + segments, lower + next]);
    }
  }
  polygons.push(Array.from({ length: segments }, (_, index) => index));
  polygons.push(Array.from({ length: segments }, (_, index) => vertices.length - index - 1));
  const faces = polygons.map(indices => {
    const [first, second, third] = indices.map(index => vertices[index]);
    const normal = normalize(cross(subtract(second, first), subtract(third, first)));
    return { indices, fill: tint(normal, material) };
  });
  return { vertices, faces };
}

function sphere(radius, material) {
  return { jointRadius: radius, ...loft(Array.from({ length: 7 }, (_, row) => {
    const angle = Math.PI * row / 6;
    return [-Math.cos(angle) * radius, Math.max(.02, Math.sin(angle)) * radius];
  }).map(([height, width]) => [height, width, width]), { sides: 10, material }) };
}

const meshes = {
  head: loft(Array.from({ length: 13 }, (_, row) => {
    const angle = Math.PI * row / 12;
    const upper = -Math.cos(angle);
    const width = headRadius * Math.max(.016, Math.sin(angle)) * (1 + .18 * upper);
    return [(upper + 1) * headLength / 2, width, .90 * width, .96 * width];
  }), { sides: 24 }),
  mark: loft([[-.008, .004, .004], [-.002, .016, .013], [.009, .012, .026, .006], [.023, .001, .041, .038]], { sides: 10, material: 'mark' }),
  neck: loft([[-.012, .043, .037], [.012, .049, .040], [.060, .043, .036], [.094, .037, .033]]),
  chest: loft([
    [-.024, .090, .066, .071], [.026, .108, .084, .080], [.148, .153, .094, .100],
    [.247, .183, .094, .099], [.282, .166, .083, .084], [.310, .091, .056, .061],
  ], { bevel: .67, sides: 16 }),
  waist: loft([[-.016, .093, .069], [.032, .082, .060], [.096, .083, .062], [.150, .099, .072]]),
  pelvis: loft([
    [-.063, .084, .053, .059], [-.028, .121, .069, .075], [.071, .149, .077, .086], [.134, .109, .065, .069],
  ], { bevel: .66, sides: 16 }),
  upperArm: loft([[-upperArmLength + .024, .029, .031], [-.224, .036, .036], [-.086, .048, .046], [-.030, .047, .044]]),
  forearm: loft([[-forearmLength + .018, .023, .022], [-.165, .031, .029], [-.084, .040, .035], [-.023, .033, .031]]),
  hand: loft([[-.163, .012, .007], [-.139, .026, .013], [-.068, .035, .019], [-.005, .025, .020]], { sides: 8, bevel: .37 }),
  thigh: loft([[-legLength + .027, .040, .040], [-.350, .052, .050], [-.111, .069, .065], [-.035, .063, .058]]),
  calf: loft([[-legLength + .015, .028, .028], [-.320, .037, .034], [-.155, .054, .049, .051, -.008], [-.039, .046, .043]]),
  foot: loft([
    [-ankleHeight, .053, .187, .060], [-.051, .057, .195, .067],
    [-.026, .053, .180, .064], [.015, .040, .083, .052], [.034, .033, .042, .043],
  ], { bevel: .43, sides: 12 }),
  shoulder: sphere(.052, 'joint'), elbow: sphere(.038, 'joint'), wrist: sphere(.024, 'joint'),
  hip: sphere(.057, 'joint'), knee: sphere(.044, 'joint'), ankle: sphere(.033, 'joint'),
};

function hintDirection(hints, start, end) {
  return [hints[end].x - hints[start].x, hints[start].y - hints[end].y, hints[end].z - hints[start].z];
}

export function poseMannequin(person, action, hints, supportHints = hints) {
  const parts = [];
  const supportParts = [];
  const worldBasis = euler({ x: person.rotX, y: person.rotY ?? person.rotate, z: person.rotZ });
  const base = { pos: origin, basis: identity, restPos: origin, rest: identity };
  function attach(id, parent, offset, rest = parent.rest) {
    const local = relative(parent.rest, rest);
    return {
      pos: add(parent.pos, apply(parent.basis, offset)),
      basis: compose(compose(parent.basis, local), euler(person.joints?.[id])),
      restPos: add(parent.restPos, apply(parent.rest, offset)),
      rest,
    };
  }
  function part(id, name, frame, offset = origin) {
    parts.push({ id, mesh: meshes[name], frame, offset });
  }

  const bodyRest = euler(action.leg === 'lie' ? { x: -76 } : undefined);
  const pelvis = attach('pelvis', base, [0, hipHeight, 0], bodyRest);
  const waist = attach('waist', pelvis, [0, .110, 0]);
  const chest = attach('chest', waist, [0, .125, 0]);
  const neck = attach('neck', chest, [0, neckHeight - hipHeight - .235, 0]);
  const tilt = action.head === 'tilt' ? { z: -11 } : { x: action.head === 'down' ? 16 : action.head === 'up' ? -13 : 0 };
  const head = attach('head', neck, [0, chinHeight - neckHeight, 0], compose(bodyRest, euler(tilt)));
  part('pelvis', 'pelvis', pelvis);
  part('waist', 'waist', waist);
  part('chest', 'chest', chest);
  part('neck', 'neck', neck);
  part('head', 'head', head);
  part('forehead', 'mark', head, [0, headLength * .71, headRadius * .86]);

  for (const { suffix, sign } of sides) {
    const hint = (from, to) => compose(bodyRest, aimedDown(hintDirection(hints, from + suffix, to + suffix)));
    const shoulder = attach('shoulder' + suffix, chest, [sign * .213, .265, .005], hint('s', 'e'));
    const elbow = attach('elbow' + suffix, shoulder, [0, -upperArmLength, 0], hint('e', 'w'));
    const wrist = attach('wrist' + suffix, elbow, [0, -forearmLength, 0]);
    part('shoulder' + suffix, 'shoulder', shoulder);
    part('upperArm' + suffix, 'upperArm', shoulder);
    part('elbow' + suffix, 'elbow', elbow);
    part('forearm' + suffix, 'forearm', elbow);
    part('wrist' + suffix, 'wrist', wrist);
    part('hand' + suffix, 'hand', wrist);

    function legBases(source) {
      const upright = action.leg === 'stand' && source === supportHints;
      const thigh = upright ? [0, -1, 0]
        : action.leg === 'sit' ? [sign * .13, -.10, 1]
        : hintDirection(source, 'h' + suffix, 'k' + suffix);
      const calf = upright ? [0, -1, 0]
        : action.leg === 'sit' ? [-sign * .07, -1, -.08]
        : hintDirection(source, 'k' + suffix, 'a' + suffix);
      return [compose(bodyRest, aimedDown(thigh)), compose(bodyRest, aimedDown(calf))];
    }
    const hipOffset = [sign * .099, 0, 0];
    const kneeOffset = [0, -legLength, 0];
    const [upper, lower] = legBases(hints);
    const hip = attach('hip' + suffix, pelvis, hipOffset, upper);
    const knee = attach('knee' + suffix, hip, kneeOffset, lower);
    const ankle = attach('ankle' + suffix, knee, kneeOffset, bodyRest);
    const [supportUpper, supportLower] = legBases(supportHints);
    const supportAnkle = add(add(add(pelvis.restPos, apply(bodyRest, hipOffset)), apply(supportUpper, kneeOffset)), apply(supportLower, kneeOffset));
    supportParts.push({ pos: supportAnkle, basis: bodyRest, mesh: meshes.foot });
    part('hip' + suffix, 'hip', hip);
    part('thigh' + suffix, 'thigh', hip);
    part('knee' + suffix, 'knee', knee);
    part('calf' + suffix, 'calf', knee);
    part('ankle' + suffix, 'ankle', ankle);
    part('foot' + suffix, 'foot', ankle);
  }

  if (action.leg === 'lie') {
    for (const { mesh, frame } of parts) supportParts.push({ pos: frame.restPos, basis: frame.rest, mesh });
  }
  const sole = Math.min(...supportParts.flatMap(({ mesh, pos, basis }) => mesh.vertices.map(vertex => pos[1] + apply(basis, vertex)[1])));
  const lift = action.leg === 'jump' ? .27 - sole : -sole;
  const toWorld = local => {
    const point = apply(worldBasis, [local[0], local[1] + lift, local[2]]);
    return [person.wx, person.wy, person.wz].map((value, index) => value + point[index] * cameraUnitsPerMeter);
  };
  const [x, y, z] = toWorld(add(head.pos, apply(head.basis, [0, headLength / 2, 0])));
  return { parts, toWorld, head: { x, y, z } };
}

export function projectMannequin({ parts, toWorld }, project, cameraView) {
  const faces = [];
  const bounds = { left: Infinity, top: Infinity, right: -Infinity, bottom: -Infinity };
  for (const { id, mesh, frame, offset } of parts) {
    const origin = add(frame.pos, apply(frame.basis, offset));
    const points = mesh.vertices.map(vertex => {
      const point = project(...toWorld(add(origin, apply(frame.basis, vertex))));
      bounds.left = Math.min(bounds.left, point.x);
      bounds.top = Math.min(bounds.top, point.y);
      bounds.right = Math.max(bounds.right, point.x);
      bounds.bottom = Math.max(bounds.bottom, point.y);
      return point;
    });
    for (const [index, { indices, fill }] of mesh.faces.entries()) {
      let area = 0;
      let depth = 0;
      for (const [order, vertex] of indices.entries()) {
        const point = points[vertex];
        const next = points[indices[(order + 1) % indices.length]];
        area += point.x * next.y - next.x * point.y;
        depth += point.depth;
      }
      if (area >= -1e-6) continue;
      faces.push({ id, key: `${id}-${index}`, fill, depth: depth / indices.length,
        points: indices.map(vertex => `${points[vertex].x.toFixed(2)},${points[vertex].y.toFixed(2)}`).join(' ') });
    }
    if (mesh.jointRadius) {
      for (const side of [-1, 1]) {
        const offset = apply(frame.basis, [0, 0, side * (mesh.jointRadius + .004)]);
        const point = project(...toWorld(add(origin, offset)));
        const points = Array.from({ length: 8 }, (_, index) => {
          const angle = index * Math.PI / 4;
          return `${point.x + 1.375 * Math.cos(angle)},${point.y + 1.375 * Math.sin(angle)}`;
        }).join(' ');
        faces.push({ id: `${id}-dot`, key: `${id}-dot-${side}`, fill: '#fff', depth: point.depth, points });
      }
    }
  }
  faces.sort((first, second) => cameraView ? second.depth - first.depth : first.depth - second.depth);
  return { faces, bounds };
}
