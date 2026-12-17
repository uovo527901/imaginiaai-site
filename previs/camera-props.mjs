const nearPlane = 12.5;

export function createCameraFaceClipper(perspective) {
  return points => {
    const clipped = [];
    let previous = points[points.length - 1];
    for (const point of points) {
      const previousVisible = previous.depth >= nearPlane;
      const visible = point.depth >= nearPlane;
      if (previousVisible !== visible) {
        const ratio = (nearPlane - previous.depth) / (point.depth - previous.depth);
        const startScale = perspective ? Math.max(nearPlane, previous.depth) / nearPlane : 1;
        const endScale = perspective ? Math.max(nearPlane, point.depth) / nearPlane : 1;
        clipped.push({
          x: previous.x * startScale * (1 - ratio) + point.x * endScale * ratio,
          y: previous.y * startScale * (1 - ratio) + point.y * endScale * ratio,
          depth: nearPlane,
        });
      }
      if (visible) clipped.push(point);
      previous = point;
    }
    return clipped;
  };
}

export function cameraFaceDepth(points) {
  return points.reduce((sum, point) => sum + point.depth, 0) / points.length;
}
