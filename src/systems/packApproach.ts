import type { IncomingPack } from '../state/CampaignPackState';
import type { EnemyKind } from '../entities/Enemy';

type Point = { x: number; y: number };
type View = { left: number; top: number; right: number; bottom: number };
const SPREAD = 30 * Math.PI / 180;

export function packApproach(origin: Point, view: View, pack: IncomingPack,
  blocked: (x: number, y: number, toX: number, toY: number, kind: EnemyKind) => boolean,
  tileSize?: (kind: EnemyKind) => number) {
  const points: (Point & { kind: EnemyKind })[] = [];
  const ax = Math.cos(pack.angle), ay = Math.sin(pack.angle);
  const slope = Math.tan(SPREAD / 2);

  // Give each species the whole arc. Randomize inside its slices so the
  // heavier animals don't always end up on the flanks of the lighter ones.
  function place(kind: EnemyKind, index: number, count: number) {
    const tile = tileSize?.(kind) ?? 0;
    const margin = 18 + tile / 2;
    for (let attempt = 0; ; attempt++) {
      const fraction = tile && attempt >= 20 ? Math.random() : (index + Math.random()) / count;
      const bearing = pack.angle + (fraction - .5) * SPREAD;
      const dx = Math.cos(bearing), dy = Math.sin(bearing);
      const edgeX = dx > 0 ? view.right - origin.x : origin.x - view.left;
      const edgeY = dy > 0 ? view.bottom - origin.y : origin.y - view.top;
      const distance = Math.min((edgeX + margin) / Math.abs(dx), (edgeY + margin) / Math.abs(dy));
      // Search farther out when trees or other pack members block this approach.
      const depth = distance + Math.floor(attempt / 5) * 30 + Math.random() * 36;
      let x = origin.x + dx * depth, y = origin.y + dy * depth;
      if (tile) {
        // Walkers snap to tile centers during navigation setup. Reserve that center
        // now, with room for the sprite's offset from its collision body.
        x = (Math.floor(x / tile) + .5) * tile;
        y = (Math.floor(y / tile) + .5) * tile;
        const rx = x - origin.x, ry = y - origin.y;
        if (Math.abs(rx * ay - ry * ax) + 8 > (rx * ax + ry * ay) * slope) continue;
      }
      if (points.some(p => Math.hypot(p.x - x, p.y - y) < 24)) continue;
      if (blocked(x, y, x - dx * 22, y - dy * 22, kind)) continue;
      points.push({ x, y, kind });
      return;
    }
  }

  for (const { kind, count } of pack.groups) {
    for (let i = 0; i < count; i++) place(kind, i, count);
  }
  return points;
}
