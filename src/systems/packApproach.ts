type Point = { x: number; y: number };
type View = { left: number; top: number; right: number; bottom: number };

// Search outward inside the announced 15° sector. Snapping each enemy to
// its nearest open tile independently can push it on screen or out of the pack.
export function packApproach(origin: Point, view: View, angle: number, count: number,
  blocked: (x: number, y: number, toX: number, toY: number) => boolean): Point[] {
  const points: Point[] = [];
  const margin = 18;
  const spread = 15 * Math.PI / 180;
  const lanes = Array.from({ length: 13 }, (_, i) => {
    const offset = Math.ceil(i / 2) * (i % 2 ? -1 : 1);
    const bearing = angle + spread * offset / 12;
    const dx = Math.cos(bearing), dy = Math.sin(bearing);
    const edgeX = dx > 0 ? view.right - origin.x : origin.x - view.left;
    const edgeY = dy > 0 ? view.bottom - origin.y : origin.y - view.top;
    const distance = Math.min((edgeX + margin) / Math.abs(dx), (edgeY + margin) / Math.abs(dy));
    return { dx, dy, distance };
  });

  for (let row = 0; points.length < count; row++) {
    for (const { dx, dy, distance } of lanes) {
      const depth = distance + row * 30 + Math.random() * 13;
      const x = origin.x + dx * depth, y = origin.y + dy * depth;
      if (points.some(p => Math.hypot(p.x - x, p.y - y) < 24)) continue;
      if (blocked(x, y, x - dx * 22, y - dy * 22)) continue;
      points.push({ x, y });
      if (points.length === count) break;
    }
  }
  return points;
}
