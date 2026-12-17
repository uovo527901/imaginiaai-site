export const torusBounds = { x0: -80, x1: 80, y0: 0, y1: 40, z0: -80, z1: 80 };
export const defaultTubeThickness = .4;

export function torusFaces(thickness, project) {
  const sections = 32;
  const sides = 12;
  const tubeFraction = thickness / (torusBounds.y1 / 100);
  const rings = Array.from({ length: sections }, (_, section) => {
    const angle = section * Math.PI * 2 / sections;
    return Array.from({ length: sides }, (_, side) => {
      const crossSection = side * Math.PI * 2 / sides;
      const radius = torusBounds.x1 - 20 * tubeFraction * (1 - Math.cos(crossSection));
      return project(Math.cos(angle) * radius, 20 * (1 + Math.sin(crossSection)), Math.sin(angle) * radius);
    });
  });
  return rings.flatMap((ring, section) => {
    const next = rings[(section + 1) % sections];
    return ring.map((point, side) => {
      const edge = (side + 1) % sides;
      const angle = (side + .5) * Math.PI * 2 / sides;
      const light = Math.round(22 * Math.sin(angle) + 12 * Math.cos(angle) * Math.cos(section * Math.PI * 2 / sections));
      return { points: [point, ring[edge], next[edge], next[side]], light };
    });
  });
}
