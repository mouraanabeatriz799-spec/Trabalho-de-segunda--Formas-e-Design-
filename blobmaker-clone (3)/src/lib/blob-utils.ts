
export interface BlobConfig {
  seed: number;
  complexity: number;
  contrast: number;
  size: number;
}

export function generateBlobPath(config: BlobConfig): string {
  const { seed, complexity, contrast, size } = config;
  const center = size / 2;
  const radius = size * 0.35;
  const points: { x: number; y: number }[] = [];
  
  // Simple pseudo-random generator based on seed
  const random = (i: number) => {
    const x = Math.sin(seed + i) * 10000;
    return x - Math.floor(x);
  };

  const angleStep = (Math.PI * 2) / complexity;

  for (let i = 0; i < complexity; i++) {
    const angle = i * angleStep;
    const offset = (random(i) - 0.5) * contrast * radius;
    const r = radius + offset;
    points.push({
      x: center + r * Math.cos(angle),
      y: center + r * Math.sin(angle),
    });
  }

  return createSmoothPath(points);
}

function createSmoothPath(points: { x: number; y: number }[]): string {
  if (points.length < 3) return "";

  const n = points.length;
  let path = `M ${points[0].x} ${points[0].y}`;

  for (let i = 0; i < n; i++) {
    const p0 = points[i === 0 ? n - 1 : i - 1];
    const p1 = points[i];
    const p2 = points[(i + 1) % n];
    const p3 = points[(i + 2) % n];

    // Catmull-Rom to Cubic Bezier conversion
    // cp1 = p1 + (p2 - p0) / 6
    // cp2 = p2 - (p3 - p1) / 6
    
    const cp1x = p1.x + (p2.x - p0.x) / 6;
    const cp1y = p1.y + (p2.y - p0.y) / 6;
    
    const cp2x = p2.x - (p3.x - p1.x) / 6;
    const cp2y = p2.y - (p3.y - p1.y) / 6;

    path += ` C ${cp1x} ${cp1y}, ${cp2x} ${cp2y}, ${p2.x} ${p2.y}`;
  }

  return path + " Z";
}
