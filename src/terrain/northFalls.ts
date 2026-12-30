import { CFG } from '../config';
import { NORTH_FALLS_ID } from '../levels';
import {
  RiverNet, RIVER_TILE_BRIDGE, RIVER_TILE_LAND, RIVER_TILE_ROCK, RIVER_TILE_WATER, RIVER_TILE_WOODS,
} from '../assets/art/riverGeometry';

export const NORTH_FALLS_START = { x: 330, y: 466 };
export const NORTH_FALLS_OUTLET_Y = 435;
const FORD_ROW = 22;
export const NORTH_FALLS_FORD = [[14, FORD_ROW], [21, FORD_ROW]] as const;
export const NORTH_FALLS_FORD_Y = (FORD_ROW + .5) * CFG.tile;
const FORD_TOP = (FORD_ROW - 1) * CFG.tile;
export const NORTH_FALLS_SHORES = [[10, 12], [20, 12]] as const;

// Top-left grid cells of the two tower footprints, one above each bank.
export const NORTH_FALLS_FOUNDATIONS = [{ x: 9, y: 6 }, { x: 20, y: 5 }] as const;

export function northFallsFoundationAt(wx: number, wy: number) {
  const half = CFG.tile * CFG.tower.tiles / 2;
  return NORTH_FALLS_FOUNDATIONS.find(({ x, y }) =>
    Math.abs(wx - (x * CFG.tile + half)) <= half + 5 &&
    Math.abs(wy - (y * CFG.tile + half)) <= half + 5);
}

export function riverCenter(y: number): number {
  return 565 + 63 * Math.sin((y - 460) / 91);
}

// The shoreline in the painting is the smooth union of the plunge pool and the outlet.
function waterDepth(x: number, y: number): number {
  const pool = 123 - Math.hypot((x - 502) * .565, (y - 313) * 1.04)
    + Math.sin(x / 30 + y / 55) * 5 + Math.cos(y / 16 - x / 47) * 3;
  const outlet = Math.min(y - 312, 71 - Math.abs(x - riverCenter(y)) + Math.sin(y / 24) * 9 + Math.cos(x / 20) * 5);
  return Math.max(pool, outlet) + Math.max(0, 23 - Math.abs(pool - outlet)) ** 2 / 92;
}

export function inNorthFallsCurrent(x: number, y: number): boolean {
  // The grass at the foot of each cliff extends above the first walkable row.
  // Only the waterfall itself feeds the pool from above.
  if (y < 320) {
    const flare = Math.max(0, (y - 150) / 6);
    return x >= 400 - flare && x <= 600 + flare;
  }
  return y < FORD_TOP && waterDepth(x, y) > 5;
}

// North Falls has a painted canopy rather than trees generated from the grid.
// Each band follows the visible edge, including the pines below the ford.
const clearingBands: readonly [number, number, number, number][] = [
  // first row, last row, west edge, east edge (inclusive)
  [10, 10, 5, 27],
  [11, 15, 3, 28],
  [16, 18, 3, 27],
  [19, 20, 4, 27],
  [21, 22, 5, 27],
  [23, 23, 5, 26],
  [24, 24, 4, 26],
  [25, 25, 5, 20],
  [26, 26, 12, 18],
];

const boulders = [
  [4, 15], [27, 16], [7, 19], [22, 18], [13, 18], [14, 18],
  [9, 23], [10, 23], [23, 22], [26, 24], [21, 26], [11, 26],
];

export class NorthFallsNet extends RiverNet {
  constructor() {
    super(-NORTH_FALLS_ID);
    this.tiles.fill(RIVER_TILE_WOODS);
    for (const [first, last, left, right] of clearingBands) {
      for (let row = first; row <= last; row++) {
        const y = (row + .5) * CFG.tile;
        for (let col = left; col <= right; col++) {
          if (row >= 24 && (col === 6 || col === 7)) continue;
          const x = (col + .5) * CFG.tile;
          this.setTile(col, row, waterDepth(x, y) > -5 ? RIVER_TILE_WATER : RIVER_TILE_LAND);
        }
      }
    }
    for (let row = FORD_ROW - 1; row <= FORD_ROW + 1; row++) {
      for (let col = 15; col <= 20; col++) {
        if (row === FORD_ROW || this.tileKind(col, row) === RIVER_TILE_WATER) this.setTile(col, row, RIVER_TILE_BRIDGE);
      }
    }
    for (const site of NORTH_FALLS_FOUNDATIONS) {
      for (let j = 0; j < CFG.tower.tiles; j++) for (let i = 0; i < CFG.tower.tiles; i++) {
        this.setTile(site.x + i, site.y + j, RIVER_TILE_ROCK);
      }
    }
    for (const [x, y] of boulders) this.setTile(x, y, RIVER_TILE_ROCK);
  }

  coinLanding(x: number, y: number) {
    if (inNorthFallsCurrent(x, y) || this.isBankTile(Math.floor(x / CFG.tile), Math.floor(y / CFG.tile))) return { x, y };

    // Fliers can die beyond pickup range in the woods or above the cliffs.
    // Leave collectible shoreline drops alone, including the edge of the ford.
    let distance = Infinity;
    let landing = { x, y };
    for (const [first, last, left, right] of clearingBands) {
      for (let row = first; row <= last; row++) for (let col = left; col <= right; col++) {
        const kind = this.tileKind(col, row);
        if (kind !== RIVER_TILE_LAND && kind !== RIVER_TILE_BRIDGE) continue;
        const px = (col + .5) * CFG.tile, py = (row + .5) * CFG.tile;
        const d = Math.hypot(px - x, py - y);
        if (d < CFG.coin.magnetRange - 8) return { x, y };
        if (d < distance) {
          distance = d;
          landing = { x: px, y: py };
        }
      }
    }
    return landing;
  }

  isFoundation(tx: number, ty: number): boolean {
    return NORTH_FALLS_FOUNDATIONS.some(site => site.x === tx && site.y === ty);
  }

  isBankTile(x: number, y: number): boolean {
    return this.tileKind(x, y) === RIVER_TILE_LAND;
  }

  protectsCrossingTile(x: number, y: number): boolean {
    return this.tileKind(x, y) === RIVER_TILE_BRIDGE
      || NORTH_FALLS_FORD.some(([tx, ty]) => x === tx && y === ty);
  }
}
