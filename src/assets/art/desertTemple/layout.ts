import { CFG } from '../../../config';

type RoomKind = 'quiet' | 'burial' | 'shrine' | 'gallery' | 'star';
const DISTRICT: readonly (readonly RoomKind[])[] = [
  ['star', 'quiet', 'gallery', 'burial'],
  ['quiet', 'burial', 'quiet', 'shrine'],
  ['gallery', 'quiet', 'star', 'quiet'],
  ['gallery', 'shrine', 'quiet', 'star'],
];

const wrap = (n: number) => (n % 4 + 4) % 4;

export function templeMosaicTile(cx: number, cy: number) {
  const middle = Math.floor(CFG.chunkSize / 2);
  return { x: cx * CFG.chunkSize + middle, y: cy * CFG.chunkSize + middle };
}

export function templeRoom(cx: number, cy: number) {
  const kind = DISTRICT[wrap(cy)][wrap(cx)];
  const mosaic = kind === 'star' || kind === 'shrine';
  const beam = kind === 'star' && (wrap(cx) !== 3 || wrap(cy) !== 3);
  const walls: { x: number; y: number; column?: boolean; dart?: 1 }[] = [];
  for (let i = 3; i <= 12; i++) {
    if (i >= 6 && i <= 9) continue;
    walls.push({ x: i, y: 3, column: i === 5 || i === 10 }, { x: i, y: 12, column: i === 5 || i === 10 });
    if (i !== 3 && i !== 12) walls.push({ x: 3, y: i }, { x: 12, y: i });
  }
  if (kind === 'gallery') {
    for (const x of [1, 2, 13, 14]) {
      walls.push({ x, y: 5, dart: x === 2 ? 1 : undefined }, { x, y: 10 });
    }
  }
  // Recess the grates into the jambs and leave the middle of the doorway clear.
  const vents = kind === 'burial' ? [{ x: 6, y: 12 }, { x: 9, y: 12 }]
    : kind === 'shrine' ? [{ x: 3, y: 6 }, { x: 3, y: 9 }] : [];
  return { kind, walls, vents, mosaic, beam };
}
