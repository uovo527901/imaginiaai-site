import * as THREE from "https://cdn.jsdelivr.net/npm/three@0.180.0/build/three.module.min.js";

const snapDistance = .24;
const releaseDistance = .4;
const tolerance = 1e-8;

function collider(shape) {
  const bounds = new THREE.Box3().setFromObject(shape);
  const { width, height, depth } = shape.geometry.parameters;
  const halfAxes = [width, height, depth].map((size, index) =>
    new THREE.Vector3().setFromMatrixColumn(shape.matrixWorld, index).multiplyScalar(size / 2));
  return { bounds, halfAxes, center: bounds.getCenter(new THREE.Vector3()) };
}

function clip(polygon, horizontal, depth, limit) {
  const result = [];
  for (const [index, start] of polygon.entries()) {
    const end = polygon[(index + 1) % polygon.length];
    const startGap = horizontal * start.x + depth * start.y - limit;
    const endGap = horizontal * end.x + depth * end.y - limit;
    if (startGap <= tolerance) result.push(start);
    if ((startGap < -tolerance && endGap > tolerance) || (startGap > tolerance && endGap < -tolerance)) {
      result.push(start.clone().lerp(end, startGap / (startGap - endGap)));
    }
  }
  return result;
}

function contactRegion(moving, target) {
  const halfSize = moving.bounds.getSize(new THREE.Vector3()).multiplyScalar(.5);
  const { min, max } = target.bounds.clone().expandByVector(halfSize);
  let polygon = [new THREE.Vector2(min.x, min.z), new THREE.Vector2(max.x, min.z),
    new THREE.Vector2(max.x, max.z), new THREE.Vector2(min.x, max.z)];
  const movingAxes = moving.halfAxes.map(axis => axis.clone().normalize());
  const targetAxes = target.halfAxes.map(axis => axis.clone().normalize());
  const axes = [...movingAxes, ...targetAxes,
    ...movingAxes.flatMap(axis => targetAxes.map(other => new THREE.Vector3().crossVectors(axis, other)))];
  const halfAxes = [...moving.halfAxes, ...target.halfAxes];
  for (const axis of axes) {
    if (axis.lengthSq() < tolerance * tolerance) continue;
    axis.normalize();
    const reach = halfAxes.reduce((sum, halfAxis) => sum + Math.abs(halfAxis.dot(axis)), 0);
    const center = target.center.dot(axis) - moving.center.y * axis.y;
    polygon = clip(polygon, axis.x, axis.z, center + reach);
    polygon = clip(polygon, -axis.x, -axis.z, reach - center);
    if (!polygon.length) break;
  }
  return polygon;
}

function axisLimits(position, min, max, center, halfSize) {
  const lower = center - halfSize + position - min;
  const upper = center + halfSize + position - max;
  return lower <= upper ? [lower, upper] : [(lower + upper) / 2, (lower + upper) / 2];
}

function fitContactEdge(start, end, limitsX, limitsZ) {
  const direction = end.clone().sub(start);
  let first = 0;
  let last = 1;
  for (const [origin, delta, [min, max]] of [[start.x, direction.x, limitsX], [start.y, direction.y, limitsZ]]) {
    if (Math.abs(delta) < tolerance) {
      if (origin < min - tolerance || origin > max + tolerance) return;
      continue;
    }
    const lower = (min - origin) / delta;
    const upper = (max - origin) / delta;
    first = Math.max(first, Math.min(lower, upper));
    last = Math.min(last, Math.max(lower, upper));
    if (last < first) return;
  }
  return { start: start.clone().addScaledVector(direction, first), direction: direction.multiplyScalar(last - first) };
}

export function createShapeDrag(shape, targets, gridCenter, gridSize) {
  const moving = collider(shape);
  const limitsX = axisLimits(shape.position.x, moving.bounds.min.x, moving.bounds.max.x, gridCenter.x, gridSize / 2);
  const limitsZ = axisLimits(shape.position.z, moving.bounds.min.z, moving.bounds.max.z, gridCenter.z, gridSize / 2);
  const regions = targets.map(target => {
    const polygon = contactRegion(moving, collider(target));
    return polygon.map((start, index) => fitContactEdge(start, polygon[(index + 1) % polygon.length], limitsX, limitsZ)).filter(Boolean);
  });
  const cursor = new THREE.Vector2();
  const difference = new THREE.Vector2();
  const contact = new THREE.Vector2();
  let snapped;
  let released;

  function nearest(edges, distance) {
    let nearestDistance = distance * distance;
    let nearestEdge;
    for (const edge of edges) {
      const { start, direction } = edge;
      const lengthSquared = direction.lengthSq();
      const fraction = lengthSquared ? difference.subVectors(cursor, start).dot(direction) / lengthSquared : 0;
      contact.copy(start).addScaledVector(direction, THREE.MathUtils.clamp(fraction, 0, 1));
      const distanceSquared = contact.distanceToSquared(cursor);
      if (distanceSquared > nearestDistance) continue;
      nearestDistance = distanceSquared;
      nearestEdge = { edge, horizontal: contact.x, depth: contact.y, distance: Math.sqrt(distanceSquared) };
    }
    return nearestEdge;
  }

  return (horizontal, depth) => {
    cursor.set(horizontal, depth);
    let candidate = snapped && nearest([snapped.edge], releaseDistance);
    if (!candidate && snapped) {
      released = snapped.region;
      snapped = undefined;
    }
    if (released && !nearest(released, releaseDistance)) released = undefined;
    if (!candidate) {
      for (const region of regions) {
        if (region === released) continue;
        const nearby = nearest(region, candidate?.distance ?? snapDistance);
        if (nearby) candidate = { ...nearby, region };
      }
      snapped = candidate;
    }
    shape.position.x = THREE.MathUtils.clamp(candidate?.horizontal ?? horizontal, ...limitsX);
    shape.position.z = THREE.MathUtils.clamp(candidate?.depth ?? depth, ...limitsZ);
    return !!candidate;
  };
}
