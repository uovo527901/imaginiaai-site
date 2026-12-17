import { cameraFaceDepth } from './camera-props.mjs';

const unitsPerMeter = 100;
const minSize = .10;
const maxSize = 5;
const defaultThickness = .30;
const defaultRadius = .46;
const radialSteps = 40;
const tubeSteps = 16;
const round = value => Math.round(value * 100) / 100;
const angles = steps => Array.from({ length: steps }, (_, index) => {
  const angle = 2 * Math.PI * index / steps;
  return [Math.cos(angle), Math.sin(angle)];
});
const around = angles(radialSteps);
const tube = angles(tubeSteps);

export function torusSize(prop) {
  const scale = prop.scale > 0 ? prop.scale : 1;
  const requested = prop.tubeThickness > 0 ? prop.tubeThickness : defaultThickness * scale;
  const outer = 2 * defaultRadius * scale + requested;
  const dimensions = {
    x: prop.dimensions?.x ?? outer,
    y: prop.dimensions?.y ?? outer,
    z: prop.dimensions?.z ?? requested,
  };
  const thickness = Math.min(requested, Math.floor(Math.min(dimensions.x, dimensions.y) * 48) / 100);
  const shortest = Math.min(dimensions.x, dimensions.y);
  const longest = Math.max(dimensions.x, dimensions.y);
  const minThickness = Math.min(thickness, Math.max(.02, round(minSize - shortest + thickness), round(minSize - dimensions.z + thickness)));
  const maxThickness = Math.max(thickness, Math.floor(Math.min(1.2, maxSize - longest + thickness, maxSize - dimensions.z + thickness, (shortest - thickness) * .90) * 100) / 100);
  return { dimensions, thickness, center: defaultThickness * scale / 2, minThickness, maxThickness };
}

export function torusBounds(prop) {
  const { dimensions, center } = torusSize(prop);
  return {
    x0: -dimensions.x * unitsPerMeter / 2, x1: dimensions.x * unitsPerMeter / 2,
    y0: (center - dimensions.z / 2) * unitsPerMeter, y1: (center + dimensions.z / 2) * unitsPerMeter,
    z0: -dimensions.y * unitsPerMeter / 2, z1: dimensions.y * unitsPerMeter / 2,
  };
}

export function resizeTorusTube(prop, value) {
  const { thickness, dimensions, minThickness, maxThickness } = torusSize(prop);
  const next = round(Math.max(minThickness, Math.min(maxThickness, value)));
  if (next === thickness) return prop;
  const delta = next - thickness;
  return { ...prop, tubeThickness: next, dimensions: Object.fromEntries(Object.entries(dimensions).map(([axis, size]) => [axis, round(size + delta)])) };
}

export function createTorusRenderer(createElement) {
  return function Torus({ prop, project, clipFace, selected }) {
    const { dimensions, thickness, center } = torusSize(prop);
    const radiusX = (dimensions.x - thickness) / 2;
    const radiusZ = (dimensions.y - thickness) / 2;
    const vertices = around.map(([across, depth]) => tube.map(([out, up]) => project(
      (radiusX + thickness * out / 2) * across * unitsPerMeter,
      (center + dimensions.z * up / 2) * unitsPerMeter,
      (radiusZ + thickness * out / 2) * depth * unitsPerMeter,
    )));
    const faces = [];
    for (const [ring, [across, depth]] of around.entries()) {
      const nextRing = (ring + 1) % radialSteps;
      for (const [section, [out, up]] of tube.entries()) {
        const nextSection = (section + 1) % tubeSteps;
        const points = [vertices[ring][section], vertices[ring][nextSection], vertices[nextRing][nextSection], vertices[nextRing][section]];
        const visible = clipFace ? clipFace(points) : points;
        if (visible.length < 3) continue;
        const area = visible.reduce((sum, point, index) => {
          const next = visible[(index + 1) % visible.length];
          return sum + point.x * next.y - next.x * point.y;
        }, 0);
        if (area >= -1e-6) continue;
        const light = Math.round(26 * (.82 * up + .28 * out * depth - .36 * out * across));
        faces.push({ key: ring * tubeSteps + section, depth: cameraFaceDepth(visible),
          fill: `rgb(${131 + light},${141 + light},${157 + light})`,
          points: visible.map(point => `${point.x.toFixed(2)},${point.y.toFixed(2)}`).join(' ') });
      }
    }
    faces.sort((first, second) => clipFace ? second.depth - first.depth : first.depth - second.depth);
    const outline = `torus-outline-${encodeURIComponent(prop.id)}`;
    return createElement('g', { 'data-torus': true },
      selected && createElement('defs', null, createElement('filter', { id: outline, x: '-30%', y: '-30%', width: '160%', height: '160%' },
        createElement('feMorphology', { in: 'SourceAlpha', operator: 'dilate', radius: 2, result: 'rim' }),
        createElement('feFlood', { floodColor: '#FF8A3D' }),
        createElement('feComposite', { in2: 'rim', operator: 'in' }),
        createElement('feMerge', null, createElement('feMergeNode'), createElement('feMergeNode', { in: 'SourceGraphic' })),
      )),
      createElement('g', { filter: selected ? `url(#${outline})` : undefined },
        faces.map(({ key, points, fill }) => createElement('polygon', { key, points, fill, stroke: fill, strokeWidth: .9, strokeLinejoin: 'round' }))),
    );
  };
}
