export type Point = readonly [number, number];
export type QuicksandPool = { x: number; y: number; rx: number; ry: number; angle: number; seed: number };
export type PoolSlice = { x: number; y: number; width: number; height: number };

const OUTLINES: readonly (readonly Point[])[] = [
  [[-1,-.12],[-.94,-.6],[-.55,-.91],[-.08,-.72],[.3,-.96],[.8,-.75],[1.03,-.23],[.86,.22],[.41,.4],[.17,.78],[-.36,.87],[-.86,.49]],
  [[-1.06,-.34],[-.8,-.76],[-.33,-.69],[.12,-.9],[.68,-.8],[1.03,-.27],[.97,.18],[.62,.61],[.05,.76],[-.3,.42],[-.8,.55],[-1.04,.17]],
  [[-1,-.19],[-.79,-.71],[-.28,-.81],[.1,-.53],[.54,-.76],[.99,-.38],[.9,.14],[.59,.52],[.12,.71],[-.43,.81],[-.93,.49]],
];

function controlPoints(pool: QuicksandPool, scale = 1): Point[] {
  const cos = Math.cos(pool.angle), sin = Math.sin(pool.angle);
  return OUTLINES[Math.floor(pool.seed / 3) % OUTLINES.length].map(([x, y]) => {
    const xx = x * pool.rx * scale, yy = y * pool.ry * scale;
    return [pool.x + xx * cos - yy * sin, pool.y + xx * sin + yy * cos];
  });
}

export function traceQuicksand(ctx: CanvasRenderingContext2D, pool: QuicksandPool, scale = 1) {
  const points = controlPoints(pool, scale), n = points.length;
  ctx.beginPath();
  ctx.moveTo((points[n - 1][0] + points[0][0]) / 2, (points[n - 1][1] + points[0][1]) / 2);
  for (let i = 0; i < n; i++) {
    const next = points[(i + 1) % n];
    ctx.quadraticCurveTo(...points[i], (points[i][0] + next[0]) / 2, (points[i][1] + next[1]) / 2);
  }
  ctx.closePath();
}

export function quicksandContour(pool: QuicksandPool): Point[] {
  const points = controlPoints(pool), contour: Point[] = [];
  for (let i = 0; i < points.length; i++) {
    const previous = points[(i + points.length - 1) % points.length], control = points[i], next = points[(i + 1) % points.length];
    const start = [(previous[0] + control[0]) / 2, (previous[1] + control[1]) / 2];
    const end = [(control[0] + next[0]) / 2, (control[1] + next[1]) / 2];
    for (let step = 0; step < 12; step++) {
      const t = step / 12, u = 1 - t;
      contour.push([u * u * start[0] + 2 * u * t * control[0] + t * t * end[0], u * u * start[1] + 2 * u * t * control[1] + t * t * end[1]]);
    }
  }
  return contour;
}

export function pointInContour(contour: readonly Point[], x: number, y: number): boolean {
  let inside = false;
  for (let i = 0, j = contour.length - 1; i < contour.length; j = i++) {
    const [ax, ay] = contour[i], [bx, by] = contour[j];
    if ((ay > y) !== (by > y) && x < (bx - ax) * (y - ay) / (by - ay) + ax) inside = !inside;
  }
  return inside;
}

export function contourBounds(contour: readonly Point[]) {
  return { left: Math.min(...contour.map(p => p[0])), right: Math.max(...contour.map(p => p[0])),
    top: Math.min(...contour.map(p => p[1])), bottom: Math.max(...contour.map(p => p[1])) };
}

export function contourIntersectsRect(contour: readonly Point[], left: number, top: number, right: number, bottom: number): boolean {
  if ([[left, top], [right, top], [left, bottom], [right, bottom]].some(([x, y]) => pointInContour(contour, x, y))) return true;
  for (let i = 0; i < contour.length; i++) {
    const [x, y] = contour[i], [nx, ny] = contour[(i + 1) % contour.length];
    if (x >= left && x <= right && y >= top && y <= bottom) return true;
    let enter = 0, exit = 1;
    for (const [p, d, lo, hi] of [[x, nx - x, left, right], [y, ny - y, top, bottom]]) {
      if (d === 0) { if (p < lo || p > hi) { enter = 2; break; } }
      else { const a = (lo - p) / d, b = (hi - p) / d; enter = Math.max(enter, Math.min(a, b)); exit = Math.min(exit, Math.max(a, b)); }
    }
    if (enter <= exit) return true;
  }
  return false;
}

export function quicksandCollisionSlices(contour: readonly Point[]): PoolSlice[] {
  const bounds = contourBounds(contour), slices: PoolSlice[] = [];
  // Arcade Physics supports boxes, not concave polygons. Two-world-pixel strips
  // approximate the painted curve without leaving tile-sized blocked dry corners.
  for (let top = bounds.top; top < bounds.bottom; top += 2) {
    const height = Math.min(2, bounds.bottom - top), scanY = top + height / 2, intersections: number[] = [];
    for (let i = 0; i < contour.length; i++) {
      const [ax, ay] = contour[i], [bx, by] = contour[(i + 1) % contour.length];
      if ((ay > scanY) !== (by > scanY)) intersections.push(ax + (bx - ax) * (scanY - ay) / (by - ay));
    }
    intersections.sort((a, b) => a - b);
    for (let i = 0; i < intersections.length; i += 2) {
      const width = intersections[i + 1] - intersections[i];
      if (width > 0) slices.push({ x: (intersections[i] + intersections[i + 1]) / 2, y: scanY, width, height });
    }
  }
  return slices;
}
