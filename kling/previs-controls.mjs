import { cameraKeyframes, cameraPresets } from "./previs-camera.mjs";

const pathDuration = cameraKeyframes.at(-1);
const subject = [90, 48];

function diagramPoint([worldX, worldY, worldZ]) {
  return [subject[0] + 9.1 * worldX - 4.3 * worldZ, subject[1] + 2.2 * worldX + 4.6 * worldZ - 9 * worldY];
}

function svgElement(tag, attributes) {
  const element = document.createElementNS("http://www.w3.org/2000/svg", tag);
  for (const [name, value] of Object.entries(attributes)) element.setAttribute(name, value);
  return element;
}

function dot([cx, cy], radius, className) {
  return svgElement("circle", { cx, cy, r: radius, class: className });
}

function drawPath(diagram, preset, selectedIndex) {
  const guide = svgElement("ellipse", { cx: subject[0], cy: subject[1], rx: 60, ry: 29, class: "orbit-guide" });
  const center = dot(subject, 3, "camera-subject");
  diagram.replaceChildren(guide, center);
  if (!preset) return;

  const at = progress => diagramPoint(preset.position(progress));
  const points = Array.from({ length: 41 }, (_, index) => at(index / 40).join(","));
  const waypoints = cameraKeyframes.map(seconds => at(seconds / pathDuration));
  const [cameraX, cameraY] = waypoints[selectedIndex];
  diagram.append(
    svgElement("line", { x1: subject[0], y1: subject[1], x2: cameraX, y2: cameraY, class: "camera-heading" }),
    svgElement("polyline", { points: points.join(" "), class: "camera-trajectory" }),
    ...waypoints.map(point => dot(point, 2.7, "camera-waypoint")),
    dot(waypoints[selectedIndex], 4.5, "camera-waypoint-active"),
  );
}

export function setupPrevisControls(panel, prompt, onBlenderChange) {
  const presets = panel.querySelector(".previs-presets");
  const timeline = panel.querySelector(".previs-keyframes");
  const diagram = panel.querySelector(".previs-map");
  const position = panel.querySelector(".previs-position");
  let selected = cameraPresets.find(preset => prompt.value.split("\n").includes(preset.instruction));
  let blender;
  let useBlender = false;
  let keyframe = 0;

  const makeButton = (text, activate) => {
    const button = document.createElement("button");
    button.type = "button";
    button.textContent = text;
    button.addEventListener("click", activate);
    return button;
  };

  const presetButtons = cameraPresets.map(preset => makeButton(preset.label, () => {
    const wasBlender = useBlender;
    useBlender = false;
    if (selected === preset) {
      if (wasBlender) {
        keyframe = 0;
        render();
        onBlenderChange();
      }
      return;
    }
    const lines = prompt.value.split("\n");
    const previous = selected ? lines.lastIndexOf(selected.instruction) : -1;
    if (previous !== -1) lines.splice(previous, 1);
    if (!lines.includes(preset.instruction)) {
      if (lines.length === 1 && !lines[0]) lines.pop();
      lines.push(preset.instruction);
    }
    selected = preset;
    keyframe = 0;
    prompt.value = lines.join("\n");
    prompt.dispatchEvent(new Event("input", { bubbles: true }));
    render();
    if (wasBlender) onBlenderChange();
  }));
  const blenderButton = makeButton("Blender Camera", () => {
    if (useBlender) return;
    useBlender = true;
    keyframe = 0;
    render();
    onBlenderChange();
  });
  blenderButton.className = "blender-camera-preset";
  const timeButtons = cameraKeyframes.map((seconds, index) => {
    const button = makeButton(`${seconds}s`, () => {
      keyframe = index;
      render();
    });
    button.style.setProperty("--offset", `${100 * seconds / pathDuration}%`);
    return button;
  });

  function render() {
    const preset = useBlender ? blender : selected;
    for (const [index, button] of presetButtons.entries()) {
      button.setAttribute("aria-pressed", String(preset === cameraPresets[index]));
    }
    blenderButton.hidden = !blender;
    blenderButton.setAttribute("aria-pressed", String(useBlender));
    for (const [index, button] of timeButtons.entries()) {
      const time = `${cameraKeyframes[index]}s`;
      button.disabled = !preset;
      button.setAttribute("aria-pressed", String(!!preset && keyframe === index));
      button.setAttribute("aria-label", preset ? `${time}: ${preset.positions[index]}` : time);
    }
    position.textContent = preset ? `${cameraKeyframes[keyframe]}s · ${preset.positions[keyframe]}` : "Choose a preset to plot the camera path.";
    drawPath(diagram, preset, keyframe);
  }

  prompt.addEventListener("input", () => {
    if (!selected || prompt.value.split("\n").includes(selected.instruction)) return;
    selected = undefined;
    if (!useBlender) keyframe = 0;
    render();
  });
  presets.append(...presetButtons, blenderButton);
  timeline.append(...timeButtons);
  render();
  panel.hidden = false;
  return {
    selected: () => useBlender ? blender : selected,
    blenderGuide: () => useBlender ? blender.guide : undefined,
    setBlenderCamera(preset) {
      blender = preset;
      if (useBlender || preset) keyframe = 0;
      useBlender = !!preset;
      render();
    },
  };
}
