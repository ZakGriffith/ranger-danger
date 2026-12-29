import { CFG } from '../../config';
import { desertHash as hash } from '../../assets/art/desertNoise';

export const FOOTPRINT = {
  palm: [2, 1], cap: [2, 2], roots: [3, 1], hive: [3, 2], willow: [2, 2],
  ice: [2, 2], fir: [2, 1], cairn: [2, 2], shrine: [3, 2], ridge: [3, 2],
  char: [2, 1], basalt: [2, 2], skull: [3, 2], spire: [2, 2], keep: [3, 2],
} as const;
export type Landmark = keyof typeof FOOTPRINT;
export type Rift = 'lake' | 'lava' | 'abyss' | 'mire';
export type Site = { x: number; y: number; w: number; h: number; variant: number } &
  ({ prop: Landmark; rift?: never } | { rift: Rift; prop?: never });

// Each corner of the starting clearing has its own approach. Outside the plaza,
// mirror whole blocks to vary the street pattern without breaking its exits.
export function frontierBlock(id: number, cx: number, cy: number): Site[] {
  const sites: Site[] = [];
  const cs = CFG.chunkSize;
  const home = (cx === 0 || cx === -1) && (cy === 0 || cy === -1);
  const west = home ? cx < 0 : hash(cx, cy, id) < .5;
  const north = home ? cy < 0 : hash(cx, cy, id + 34) < .5;
  const corner = (+north * 2) + +west;
  const position = (x: number, y: number, w: number, h: number) => ({
    x: cx * cs + (west ? cs - x - w : x), y: cy * cs + (north ? cs - y - h : y), w, h,
    variant: Math.floor(hash(cx, cy, id * 31 + sites.length) * 4),
  });
  const put = (prop: Landmark, x: number, y: number) => {
    const [w, h] = FOOTPRINT[prop]; sites.push({ ...position(x, y, w, h), prop });
  };
  const cut = (rift: Rift, x: number, y: number, w: number, h: number) => {
    sites.push({ ...position(x, y, w, h), rift });
  };
  const varied = <T extends Landmark | number>(props: T[]) => props[corner];
  switch (id) {
    case 9:
      put(varied(['cap', 'palm', 'roots', 'palm']), 6 + corner, 3 + corner % 2);
      put(north ? 'cap' : 'roots', 12, varied([6, 7, 1, 6]));
      put('palm', 3, 11); put('cap', 11, 13);
      break;
    case 23:
      put(varied(['roots', 'cap', 'hive', 'cap']), 4 + corner, varied([4, 6, 3, 4]));
      put(west ? 'willow' : 'cap', 12, varied([3, 1, 2, 5]));
      put('roots', 10, 8); put('cap', 3, 10);
      put(west ? 'hive' : 'willow', 9, 12);
      break;
    case 24:
      put(north === west ? 'hive' : 'willow', varied([4, 6, 5, 3]), varied([5, 3, 4, 6]));
      cut('mire', varied([9, 10, 8, 11]), varied([2, 6, 4, 1]), varied([5, 4, 6, 3]), varied([3, 3, 4, 4]));
      put('roots', 2, 9); put('cap', 7, 10); put('hive', 12, 12);
      break;
    case 10:
      put(north ? 'ice' : 'ridge', varied([6, 4, 7, 8]), varied([4, 6, 3, 5]));
      put(varied(['ice', 'ice', 'ridge', 'ice']), 12, varied([6, 3, 6, 2])); put('ridge', 2, 10);
      put('ice', 10, 12);
      break;
    case 11:
      cut('lake', varied([7, 5, 6, 4]), varied([2, 1, 1, 3]), varied([4, 5, 4, 3]), varied([3, 5, 5, 4]));
      cut('lake', varied([5, 7, 4, 6]), varied([7, 9, 8, 9]), varied([6, 4, 5, 5]), 6);
      put(west ? 'fir' : 'ice', 12, varied([3, 5, 6, 1])); put('fir', 2, 10);
      put('ridge', 12, 12);
      break;
    case 12:
      put('ridge', 2, 5 + corner % 3); put('fir', 5, 6 + corner % 3);
      put(west ? 'cairn' : 'fir', varied([7, 9, 10, 6]), 2); put('ridge', 12, 4 + corner);
      put('ice', 8, 10); put('fir', 3, 12); put('fir', 12, 13);
      break;
    case 13:
      cut('abyss', varied([7, 6, 8, 7]), varied([2, 1, 3, 2]), varied([3, 4, 3, 3]), varied([6, 4, 5, 5]));
      put(west ? 'shrine' : 'ice', 2, 5 + corner); put('cairn', 12, 3 + corner);
      cut('abyss', 2, 11, 6, 3);
      put(north ? 'ice' : 'shrine', 11, 10);
      break;
    case 14:
      put(north === west ? 'char' : 'basalt', varied([4, 8, 5, 7]), varied([5, 3, 4, 6]));
      put(west ? 'char' : 'spire', 12, 2 + corner);
      put('basalt', 3, 10); put('char', 9, 8); put('char', 12, 13);
      break;
    case 15:
      cut('lava', varied([5, 7, 6, 4]), varied([2, 1, 1, 2]), varied([4, 3, 4, 3]), varied([5, 4, 5, 3]));
      cut('lava', varied([7, 5, 8, 5]), varied([9, 7, 8, 8]), 3, 6);
      put(varied(['char', 'spire', 'char', 'basalt']), 12, 2 + corner); put('basalt', 2, 8); put('spire', 12, 11);
      break;
    case 16:
      put(north === west ? 'skull' : 'spire', varied([4, 3, 5, 4]), varied([5, 4, 6, 3]));
      cut('lava', varied([9, 8, 10, 8]), varied([2, 1, 2, 3]), varied([5, 6, 4, 5]), varied([4, 3, 3, 3]));
      put('basalt', 10, 7); put('spire', 2, 11);
      cut('lava', 6, 11, 4, 4); put('skull', 12, 12);
      break;
    case 17:
      put(north ? 'keep' : 'spire', 4, 4); cut('lava', 8, 3, 6, 3);
      put('keep', 11, 6);
      cut('lava', 2, 9, 3, 6); put('basalt', 7, 11); put('keep', 11, 12);
      break;
  }
  return sites;
}

// Both the ground painter and combat use the same walkable vents.
export function frostVents(cx: number, cy: number, sites: Site[]) {
  const vents: { x: number; y: number }[] = [];
  for (let i = 0; i < 9; i++) {
    const tx = cx * CFG.chunkSize + i % 3 * 5 + 1 + Math.floor(hash(cx, cy, i + 21) * 3);
    const ty = cy * CFG.chunkSize + Math.floor(i / 3) * 5 + 1 + Math.floor(hash(cx, cy, i + 46) * 3);
    if (sites.some(s => tx >= s.x && tx < s.x + s.w && ty >= s.y && ty <= s.y + s.h)) continue;
    vents.push({ x: (tx + .5) * CFG.tile, y: (ty + .5) * CFG.tile });
  }
  return vents;
}
