const unitsPerMeter = 100;
const minSize = .10;
const maxSize = 5;
const sizeAxes = [
  { key: 'x', label: 'X 가로 너비' },
  { key: 'y', label: 'Y 깊이' },
  { key: 'z', label: 'Z 높이' },
];

export function boxBounds(boxes, scale = 1) {
  return {
    x0: Math.min(...boxes.map(box => box.x0)) * scale,
    x1: Math.max(...boxes.map(box => box.x1)) * scale,
    y0: Math.min(...boxes.map(box => box.y0)) * scale,
    y1: Math.max(...boxes.map(box => box.y1)) * scale,
    z0: Math.min(...boxes.map(box => box.z0)) * scale,
    z1: Math.max(...boxes.map(box => box.z1)) * scale,
  };
}

export function roundShapeBounds(radius, height, bottom = 0) {
  return { x0: -radius, x1: radius, y0: bottom, y1: bottom + height, z0: -radius, z1: radius };
}

export function shapeDimensions(bounds, overrides) {
  return {
    x: overrides?.x ?? (bounds.x1 - bounds.x0) / unitsPerMeter,
    y: overrides?.y ?? (bounds.z1 - bounds.z0) / unitsPerMeter,
    z: overrides?.z ?? (bounds.y1 - bounds.y0) / unitsPerMeter,
  };
}

export function shapeVertexMapper(bounds, dimensions) {
  if (!dimensions) return;
  const original = shapeDimensions(bounds);
  const widthRatio = (dimensions.x ?? original.x) / original.x;
  const heightRatio = (dimensions.z ?? original.z) / original.z;
  const depthRatio = (dimensions.y ?? original.y) / original.y;
  if (widthRatio === 1 && heightRatio === 1 && depthRatio === 1) return;
  function scaleAxis(value, start, end, ratio) {
    if (ratio === 1) return value;
    const center = (start + end) / 2;
    return center + (value - center) * ratio;
  }
  return (horizontal, vertical, depth) => ({
    x: scaleAxis(horizontal, bounds.x0, bounds.x1, widthRatio),
    y: scaleAxis(vertical, bounds.y0, bounds.y1, heightRatio),
    z: scaleAxis(depth, bounds.z0, bounds.z1, depthRatio),
  });
}

export function projectedSilhouette(kind, bounds, project, clipFace) {
  const radius = bounds.x1;
  const center = (bounds.y0 + bounds.y1) / 2;
  let points = [];
  const rings = kind === 'sphere' ? 10 : 1;
  const sections = 24;
  for (let ring = 0; ring <= rings; ring++) {
    const latitude = Math.PI * ring / rings;
    const width = kind === 'sphere' ? radius * Math.sin(latitude) : radius * (1 - ring);
    const height = kind === 'sphere' ? center + radius * Math.cos(latitude) : ring ? bounds.y1 : bounds.y0;
    for (let section = 0; section < sections; section++) {
      const angle = Math.PI * 2 * section / sections;
      points.push(project(width * Math.cos(angle), height, width * Math.sin(angle)));
    }
  }
  if (clipFace) {
    const clipped = clipFace(points.slice(0, sections));
    for (let ring = 0; ring < rings; ring++) {
      for (let section = 0; section < sections; section++) {
        const start = ring * sections + section;
        const next = ring * sections + (section + 1) % sections;
        clipped.push(...clipFace([points[start], points[next], points[next + sections], points[start + sections]]));
      }
    }
    points = clipped;
  }
  points.sort((first, second) => first.x - second.x || first.y - second.y);
  function outline(ordered) {
    const edge = [];
    for (const point of ordered) {
      while (edge.length > 1) {
        const start = edge[edge.length - 2];
        const end = edge[edge.length - 1];
        if ((end.x - start.x) * (point.y - start.y) > (end.y - start.y) * (point.x - start.x)) break;
        edge.pop();
      }
      edge.push(point);
    }
    return edge.slice(0, -1);
  }
  return [...outline(points), ...outline(points.reverse())].map(point => `${point.x},${point.y}`).join(' ');
}

export function createShapeSizeControls({ createElement, useState }) {
  function ShapeAxis({ axis, value, onSize, minimum = minSize, maximum = maxSize }) {
    const [draft, setDraft] = useState(null);
    const update = next => {
      const meters = Math.round(Math.max(minimum, Math.min(maximum, next)) * 100) / 100;
      if (meters !== value) onSize(axis.key, meters);
    };
    return createElement('div', { className: 'flex min-w-0 items-center gap-2' },
      createElement('span', { className: 'shrink-0 text-[11px] font-bold' }, axis.label),
      createElement('input', {
        type: 'range', min: minimum, max: maximum, step: .01,
        value: Math.max(minimum, Math.min(maximum, value)),
        'aria-label': `${axis.label} 슬라이더`, className: 'w-full min-w-0 accent-[#FF8A3D]',
        onChange: event => { setDraft(null); update(event.currentTarget.valueAsNumber); },
        onPointerUp: event => {
          if (value < minimum || value > maximum) update(event.currentTarget.valueAsNumber);
        },
        onKeyUp: event => {
          if ((event.key === 'Home' || event.key === 'End') && (value < minimum || value > maximum)) {
            update(event.currentTarget.valueAsNumber);
          }
        },
      }),
      createElement('label', { className: 'flex shrink-0 items-center gap-1 text-[11px] text-slate-300' },
        createElement('input', {
          type: 'number', min: minimum, max: maximum, step: .01, inputMode: 'decimal',
          value: draft ?? value.toFixed(2), 'aria-label': `${axis.label} (m)`,
          className: 'w-16 rounded-md border border-white/10 bg-[#0A0F1A] px-1 py-1 text-right text-white',
          onChange: event => {
            setDraft(event.currentTarget.value);
            const meters = event.currentTarget.valueAsNumber;
            if (meters >= minimum && meters <= maximum) update(meters);
          },
          onBlur: event => {
            if (draft !== null && Number.isFinite(event.currentTarget.valueAsNumber)) update(event.currentTarget.valueAsNumber);
            setDraft(null);
          },
          onKeyDown: event => { if (event.key === 'Enter') event.currentTarget.blur(); },
        }),
        'm',
      ),
    );
  }

  return function ShapeSizeControls({ dimensions, onSize, tubeThickness, onTubeThickness }) {
    return createElement('fieldset', { className: 'w-full rounded-xl border border-white/10 bg-white/5 px-2 py-1.5' },
      createElement('legend', { className: 'px-1 text-[11px] font-black text-slate-300' }, '도형 크기 (0.10–5.00m)'),
      createElement('div', { className: 'grid gap-1.5 sm:grid-cols-3' },
        ...sizeAxes.map(axis => createElement(ShapeAxis, { key: axis.key, axis, value: dimensions[axis.key], onSize })),
        tubeThickness !== undefined && createElement(ShapeAxis, {
          axis: { key: 'tube', label: '도넛 튜브 두께' }, value: tubeThickness, minimum: .1, maximum: .7,
          onSize: (_, meters) => onTubeThickness(meters),
        }),
      ),
      createElement('p', { className: 'mt-1 truncate text-[11px] text-slate-400' },
        Object.values(dimensions).some(value => value < minSize || value > maxSize)
          ? '범위 밖의 기존 치수는 해당 축을 조절할 때까지 유지됩니다.'
          : '도형 중심을 기준으로 선택한 축만 조절됩니다.',
      ),
    );
  };
}
