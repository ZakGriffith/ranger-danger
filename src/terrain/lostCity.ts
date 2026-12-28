import { desertHash } from '../assets/art/desertNoise';
import { CFG } from '../config';

export const CITY_FOOTPRINTS = {
  bazaar: [4, 2], shrine: [3, 2], watch: [3, 2], arcade: [4, 2], ruin: [3, 1], palm: [1, 1],
  parapet: [1, 3], breach: [3, 1], rubble: [3, 1],
} as const;
export type CityProp = keyof typeof CITY_FOOTPRINTS;
export type CitySite = { kind: CityProp; x: number; y: number; variant: number; opensAt?: number };

// Leave a continuous boulevard around each block and a three-tile lane between shops.
// A closed lane always has another exit, even before the first collapse.
export function cityBlock(cx: number, cy: number) {
  const hash = (salt: number) => desertHash(cx, cy, salt);
  const west = cx === -1, north = cy === -1;
  const central = (west || cx === 0) && (north || cy === 0);
  const row = central ? (north ? 10 : 4) : (hash(42) < .5 ? 3 : 10);
  const lane = central ? 7 : (hash(70) < .5 ? 6 : 7);
  const sites: CitySite[] = [];
  const place = (kind: CityProp, x: number, y: number, opensAt?: number) => {
    sites.push({ kind, x: cx * CFG.chunkSize + x, y: cy * CFG.chunkSize + y,
      variant: Math.floor(hash(33 + sites.length) * 3), opensAt });
  };
  const sealed = central ? west === north : hash(6) < .62;
  const left = central ? (north ? (west ? 'bazaar' : 'watch') : (west ? 'ruin' : 'arcade'))
    : hash(1) < .37 ? 'arcade' : hash(2) < .45 ? 'bazaar' : 'ruin';
  const right = central ? (north ? (west ? 'shrine' : 'ruin') : (west ? 'bazaar' : 'ruin'))
    : hash(3) < .35 ? (hash(22)<.5 ? 'shrine' : 'watch') : hash(4) < .5 ? 'ruin' : 'arcade';
  place(left, lane - CITY_FOOTPRINTS[left][0], row - (!sealed && left === 'watch' ? 1 : 0));
  place(right, lane + 3, row + (right === 'ruin' ? 1 : 0));
  if (sealed) place('breach', lane, row + (left === 'ruin' ? 0 : 1),
    central ? (north ? 2 : 4) : (hash(7) < .5 ? 2 : 4));
  if (right === 'ruin') place('palm', lane + 5, row - 1);
  if (left === 'ruin') place('palm', lane - 3, row + 1);

  if (central || hash(55) < .6) {
    const side = central ? (west === north ? -1 : 3) : -1;
    const start = row >= 9 ? row - 3 : row + 2;
    place('parapet', lane + side, start);
  }
  if (central && north && west) place('palm', 2, row - 1);
  const back = row >= 9 ? 3 : 10;
  const offset = Math.floor(hash(10) * (lane - 5));
  if (hash(11) < .66) {
    place(hash(8) < .55 ? 'ruin' : 'arcade', 2 + offset, back);
    if (hash(5) < .62) place('palm', 11, back + 2);
  } else {
    place(hash(9) < .5 ? 'shrine' : 'bazaar', Math.max(lane + 3, 9 + offset), back + 1);
    place('ruin', 3, back);
  }
  return { sites, lane: cx * CFG.chunkSize + lane + 1 };
}
