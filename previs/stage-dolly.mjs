const minZoom = .5;
const maxZoom = 2;
const stageVerticalFov = 40;
const stageHalfHeight = 280;
const focalLength = stageHalfHeight / Math.tan(stageVerticalFov * Math.PI / 360);
const restingMagnification = .98;
const baseDistance = focalLength / restingMagnification;
const axisHeight = 135;
const principalY = 118 - axisHeight * restingMagnification;
const nearDistance = 12.5;

export function createStageDolly(yaw, pitch, heightOffset, zoom) {
  const yawRadians = yaw * Math.PI / 180;
  const pitchRadians = (18 + pitch) * Math.PI / 180;
  const yawCos = Math.cos(yawRadians);
  const yawSin = Math.sin(yawRadians);
  const pitchCos = Math.cos(pitchRadians);
  const pitchSin = Math.sin(pitchRadians);
  const cameraDistance = baseDistance / zoom;

  function projectFrom(distance, horizontal, vertical, groundDepth) {
    const side = horizontal * yawCos + groundDepth * yawSin;
    const forward = -horizontal * yawSin + groundDepth * yawCos;
    const up = vertical * pitchCos - forward * pitchSin;
    const depth = vertical * pitchSin + forward * pitchCos;
    const magnification = focalLength / Math.max(nearDistance, distance - depth);
    return {
      x: side * magnification,
      y: principalY - (up - axisHeight) * magnification - heightOffset,
      depth,
      magnification,
    };
  }

  const project = (...point) => projectFrom(cameraDistance, ...point);
  const projectAtRest = (...point) => projectFrom(baseDistance, ...point);

  function mannequinView({ wx, wy, wz }) {
    const anchor = project(wx, wy, wz);
    if (zoom === 1) return { project, depth: anchor.depth };
    const rest = projectAtRest(wx, wy, wz);
    const magnification = anchor.magnification / rest.magnification;
    return {
      project: projectAtRest,
      depth: anchor.depth,
      transform: `translate(${anchor.x} ${anchor.y}) scale(${magnification}) translate(${-rest.x} ${-rest.y})`,
    };
  }

  return { project, mannequinView };
}

export function useStageZoom({ useState, useRef, useEffect }, initialZoom = 1) {
  const [target, setTarget] = useState(initialZoom);
  const [zoom, setZoom] = useState(initialZoom);
  const current = useRef(initialZoom);

  useEffect(() => {
    if (current.current === target) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      current.current = target;
      setZoom(target);
      return;
    }
    let lastTime = performance.now();
    let frame = requestAnimationFrame(function step(now) {
      const next = target + (current.current - target) * Math.exp(-(now - lastTime) / 65);
      lastTime = now;
      current.current = Math.abs(target - next) < .001 ? target : next;
      setZoom(current.current);
      if (current.current !== target) frame = requestAnimationFrame(step);
    });
    return () => cancelAnimationFrame(frame);
  }, [target]);

  const changeZoom = update => setTarget(previous => Math.max(minZoom, Math.min(maxZoom, update(previous))));
  return [zoom, changeZoom, target];
}
