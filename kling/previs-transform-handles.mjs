import * as THREE from "https://cdn.jsdelivr.net/npm/three@0.180.0/build/three.module.min.js";

const axes = ["x", "y", "z"];
const scaleAxes = [
  ["x", "X", "#ff636b"],
  ["z", "Y", "#65db8a"],
  ["y", "Z", "#69aaff"],
];
const radius = 12;

function svgElement(name, attributes) {
  const node = document.createElementNS("http://www.w3.org/2000/svg", name);
  for (const [key, value] of Object.entries(attributes)) node.setAttribute(key, value);
  return node;
}

export function createTransformHandles(canvas, camera) {
  const overlay = svgElement("svg", { "aria-hidden": "true", "pointer-events": "none", width: "100%" });
  Object.assign(overlay.style, { position: "absolute", left: "0", bottom: "0", display: "none" });
  canvas.parentElement.style.position = "relative";
  canvas.after(overlay);

  const arms = svgElement("g", { "stroke-width": "1.5" });
  overlay.append(arms);

  function addHandle(kind, axis, label, color) {
    const group = svgElement("g", { "data-transform-handle": `${kind}-${label.toLowerCase()}` });
    const arm = kind === "scale" ? svgElement("line", { stroke: color }) : null;
    if (arm) arms.append(arm);
    group.append(svgElement("circle", { r: radius, fill: "#111720", stroke: color, "stroke-width": "1.5" }));
    if (!arm) group.append(svgElement("path", {
      d: "M 4 -5 A 6.5 6.5 0 1 0 5 4 M 0 -5 L 4 -5 L 4 -9",
      fill: "none", stroke: color, "stroke-width": "1.25", "stroke-linecap": "round", "stroke-linejoin": "round",
    }));
    const text = svgElement("text", {
      y: ".35em", fill: color, "text-anchor": "middle", "font-family": "system-ui, sans-serif",
      "font-size": arm ? "12" : "8", "font-weight": "700",
    });
    text.textContent = label;
    group.append(text);
    overlay.append(group);
    return { kind, axis, group, arm };
  }

  const handles = [
    ...scaleAxes.map(([axis, label, color]) => addHandle("scale", axis, label, color)),
    ...axes.map(axis => addHandle("rotate", axis, axis.toUpperCase(), "#ecf0f6")),
  ];
  const projected = new THREE.Vector3();
  const origin = new THREE.Vector2();
  let layout = [];

  function render(shape) {
    const width = canvas.clientWidth;
    const height = canvas.clientHeight;
    layout = [];
    overlay.style.display = shape && width && height ? "" : "none";
    if (!shape || !width || !height) return;

    overlay.setAttribute("height", height);
    overlay.setAttribute("viewBox", `0 0 ${width} ${height}`);
    shape.updateMatrixWorld();
    projected.copy(shape.position).project(camera);
    origin.set((projected.x + 1) * width / 2, (1 - projected.y) * height / 2);

    const { width: sizeX, height: sizeY, depth: sizeZ } = shape.geometry.parameters;
    const halfSizes = [sizeX / 2, sizeY / 2, sizeZ / 2];
    for (const [index, handle] of handles.entries()) {
      const { axis, arm, group } = handle;
      const component = axes.indexOf(axis);
      projected.set(0, 0, 0).setComponent(component, halfSizes[component] * (arm ? 1 : -1));
      projected.applyMatrix4(shape.matrixWorld).project(camera);
      const dx = (projected.x + 1) * width / 2 - origin.x;
      const dy = (1 - projected.y) * height / 2 - origin.y;
      const length = Math.hypot(dx, dy);
      const angle = length > 1 ? Math.atan2(dy, dx) : index * Math.PI / 3 - Math.PI / 2;
      const reach = Math.max(26, length + radius + 2);
      const item = placeHandle(angle, reach, width, height);
      group.style.display = item ? "" : "none";
      if (arm) arm.style.display = group.style.display;
      if (!item) continue;

      group.setAttribute("transform", `translate(${item.x} ${item.y})`);
      if (arm) {
        arm.setAttribute("x1", origin.x);
        arm.setAttribute("y1", origin.y);
        arm.setAttribute("x2", item.x);
        arm.setAttribute("y2", item.y);
      }
      layout.push({ ...handle, ...item, pixelsPerUnit: Math.max(30, length / shape.scale[axis]) });
    }
  }

  function placeHandle(angle, reach, width, height) {
    const inset = radius + 2;
    for (const turn of [0, Math.PI, -.42, .42, -.85, .85, -1.4, 1.4, -2.1, 2.1]) {
      for (const padding of [0, 15, 30]) {
        const directionX = Math.cos(angle + turn);
        const directionY = Math.sin(angle + turn);
        const edgeX = ((directionX > 0 ? width - inset : inset) - origin.x) / directionX;
        const edgeY = ((directionY > 0 ? height - inset : inset) - origin.y) / directionY;
        const distance = Math.min(reach + padding, edgeX, edgeY);
        if (distance < 22) continue;
        const x = origin.x + directionX * distance;
        const y = origin.y + directionY * distance;
        if (layout.every(item => Math.hypot(x - item.x, y - item.y) >= radius * 2 + 3)) {
          return { x, y, directionX, directionY };
        }
      }
    }
  }

  function start(event) {
    const { left, top } = canvas.getBoundingClientRect();
    const startX = event.clientX - left;
    const startY = event.clientY - top;
    const handle = layout.find(({ x, y }) => Math.hypot(x - startX, y - startY) <= radius + 1);
    if (!handle) return;

    const { kind, axis, directionX, directionY, pixelsPerUnit } = handle;
    const centerX = origin.x + left;
    const centerY = origin.y + top;
    let angle = Math.atan2(event.clientY - centerY, event.clientX - centerX);
    let degrees = 0;
    return {
      kind, axis,
      delta(next) {
        if (kind === "scale") {
          return ((next.clientX - event.clientX) * directionX + (next.clientY - event.clientY) * directionY) * 100 / pixelsPerUnit;
        }
        const dx = next.clientX - centerX;
        const dy = next.clientY - centerY;
        if (Math.hypot(dx, dy) < 8) return degrees;
        const nextAngle = Math.atan2(dy, dx);
        const change = nextAngle - angle;
        angle = nextAngle;
        degrees += THREE.MathUtils.radToDeg(Math.atan2(Math.sin(change), Math.cos(change)));
        return degrees;
      },
    };
  }

  return { render, start };
}
