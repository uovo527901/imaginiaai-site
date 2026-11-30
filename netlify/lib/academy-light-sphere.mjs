import { PNG } from 'pngjs';

const presets = new Map([
  ['golden-hour', { ambient: 0.12, lights: [[-0.80, 0.25, 0.54, 1.35, 0.9, [255, 160, 73]]] }],
  ['soft-studio', { ambient: 0.32, lights: [[-0.40, 0.54, 0.74, 0.95, 0.65, [255, 244, 232]]] }],
  ['neon', { ambient: 0.06, lights: [[-0.85, 0.21, 0.49, 1.05, 0.9, [39, 218, 255]], [0.88, 0.22, 0.42, 1.0, 0.9, [255, 48, 193]]] }],
  ['noir', { ambient: 0.02, lights: [[-0.60, 0.72, 0.35, 1.5, 1.5, [246, 246, 246]]] }],
  ['daylight', { ambient: 0.28, lights: [[0.02, 0.68, 0.73, 1.08, 0.8, [225, 238, 255]]] }],
]);

export function lightingReference(style) {
  const { ambient, lights } = presets.get(style);
  const size = 192;
  const image = new PNG({ width: size, height: size });
  for (let row = 0; row < size; row += 1) {
    for (let column = 0; column < size; column += 1) {
      const normalX = (column + 0.5 - size / 2) / 78;
      const normalY = (size / 2 - row - 0.5) / 78;
      const radius = Math.hypot(normalX, normalY);
      const normalZ = Math.sqrt(Math.max(0, 1 - radius ** 2));
      const coverage = Math.max(0, Math.min(1, (1 - radius) * 78 + 0.5));
      const offset = 4 * (size * row + column);
      for (let channel = 0; channel < 3; channel += 1) {
        const radiance = lights.reduce((level, [lightX, lightY, lightZ, intensity, falloff, color]) => {
          const facing = Math.max(0, normalX * lightX + normalY * lightY + normalZ * lightZ);
          return level + color[channel] / 255 * intensity * facing ** falloff;
        }, ambient);
        image.data[offset + channel] = Math.round(coverage * Math.min(255, 215 * radiance) + (1 - coverage) * 27);
      }
      image.data[offset + 3] = 255;
    }
  }
  return `data:image/png;base64,${PNG.sync.write(image).toString('base64')}`;
}
