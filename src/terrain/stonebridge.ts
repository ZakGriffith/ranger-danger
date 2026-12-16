import { CFG } from '../config';
import { STONEBRIDGE_ID } from '../levels';
import {
  Bridge, RiverNet, RIVER_TILE_BRIDGE, RIVER_TILE_LAND, RIVER_TILE_ROCK, RIVER_TILE_WATER, RIVER_TILE_WOODS,
} from '../assets/art/riverGeometry';

const STONEBRIDGE_STYLES = ['grand', 'triple', 'fortified'] as const;
export type StonebridgeStyle = typeof STONEBRIDGE_STYLES[number];

export function isStonebridgeStyle(value: string | null): value is StonebridgeStyle {
  return STONEBRIDGE_STYLES.some(style => style === value);
}

const BRIDGE_ANGLE = -Math.PI / 7.5;

export const STONE_ARCH: Bridge = {
  x: 144, y: -64, nx: Math.cos(BRIDGE_ANGLE), ny: Math.sin(BRIDGE_ANGLE),
  halfLen: 134, halfWidth: 42, river: 0, along: 0, material: 'stone',
};

export const STONE_ARCH_SHADOW = { centerDepth: 41, radius: 113 };

export const STONEBRIDGE_FORD = { x: 204, y: 208, nx: 1, ny: 0, halfLen: 149, halfWidth: 46 };

type Point = [number, number];

export function stonebridgeArchPoint(along: number, across = 0): Point {
  const { x, y, nx, ny } = STONE_ARCH;
  return [x + along * nx - across * ny, y + along * ny + across * nx];
}

const westFork: Point = [-156, 67];
const eastFork: Point = [489, -107];
const westEntrance: Point = [-848, -112];
const eastEntrance: Point = [1040, -336];
const westApproach: Point[] = [westEntrance, [-744, -80], [-565, -44], [-382, 11]];
const eastApproach: Point[] = [[726, -219], [880, -265], eastEntrance];
const span = STONE_ARCH.halfLen;
export const STONEBRIDGE_LANDINGS = [
  { arch: [-1, 0], ford: [1, 6] },
  { arch: [8, -4], ford: [11, 6] },
] as const;

export const STONEBRIDGE_ARCH_ENTRANCES = STONEBRIDGE_LANDINGS.map(({ arch: [x, y] }): Point =>
  [(x + .5) * CFG.tile, (y + .5) * CFG.tile]);

const westArchRoad: Point[] = [westFork, [-72, 31], stonebridgeArchPoint(-span - 28), stonebridgeArchPoint(-span + 18)];
const eastArchRoad: Point[] = [stonebridgeArchPoint(span - 18), stonebridgeArchPoint(span + 39), [387, -123], eastFork];
const westFordRoad: Point[] = [westFork, [-140, 137], [-69, 191], [13, 208], [102, STONEBRIDGE_FORD.y]];
const eastFordRoad: Point[] = [[STONEBRIDGE_FORD.x + 109, STONEBRIDGE_FORD.y], [401, 184], [438, 125],
  [453, 45], [454, -44], eastFork];

export const STONEBRIDGE_WALKER_ENTRANCES = [westEntrance, eastEntrance] as const;
export const STONEBRIDGE_WALKER_EXITS = [westApproach[1], eastApproach[1]] as const;

export const STONEBRIDGE_RANGER_BOUNDARIES = [
  { column: -26, firstRow: -6, lastRow: -2 },
  { column: 31, firstRow: -13, lastRow: -8 },
] as const;

export const STONEBRIDGE_ROADS: readonly { width: number; points: Point[] }[] = [
  { width: 24, points: [[-956, -184], ...westApproach, [-261, 44], ...westArchRoad] },
  { width: 24, points: [...eastArchRoad, [602, -148], ...eastApproach, [1140, -421]] },
  { width: 21, points: westFordRoad },
  { width: 20, points: eastFordRoad },
];

export const FORTIFIED_TOWER_TILES = [[0, -3], [8, -6]] as const;

export const STONEBRIDGE_LEDGE_TILES = [
  [-2, -5], [-1, -5], [-1, -4], [0, -4],
  [0, 3], [1, 3],
  [9, -1], [9, 0], [10, -2],
] as const;

export const STONEBRIDGE_ROCK_TILES = [
  ...STONEBRIDGE_LEDGE_TILES,
  [-9, -12], [-8, -11], [-8, -10], [-5, -7], [-5, -6], [-4, -7],
  [-10, 2], [-10, 3], [-7, 5], [-5, 5], [-4, 5],
  [-11, 10], [-10, 11], [-3, 8], [-2, 8], [1, 10],
  [9, -8], [10, -8], [12, -8], [13, -7], [18, -9], [18, -8], [20, -5],
  [10, 1], [9, 2], [10, 2], [14, 5], [15, 5], [20, 6], [21, 7],
  [11, 8], [12, 8], [13, 9], [15, 10], [16, 11], [17, 11],
] as const;

type Crossing = Pick<Bridge, 'x' | 'y' | 'nx' | 'ny' | 'halfLen' | 'halfWidth'>;

function onCrossing(wx: number, wy: number, crossing: Crossing, margin = 0): boolean {
  const dx = wx - crossing.x;
  const dy = wy - crossing.y;
  const along = dx * crossing.nx + dy * crossing.ny;
  const across = -dx * crossing.ny + dy * crossing.nx;
  return Math.abs(along) < crossing.halfLen + margin && Math.abs(across) < crossing.halfWidth + margin;
}

export function stonebridgeWingWall(direction: number, side: number) {
  return {
    start: stonebridgeArchPoint(direction * (span - 10), side * (STONE_ARCH.halfWidth - 1)),
    end: stonebridgeArchPoint(direction * (span + (side === 1 ? 57 : 43)), side * (STONE_ARCH.halfWidth + 15)),
  };
}

type MasonryBlock = { left: number; top: number; right: number; bottom: number };

const archRamp = { ...STONE_ARCH, halfLen: span + 40, halfWidth: 21 };
const wingWalls = [-1, 1].flatMap(direction => [-1, 1].map(side => {
  const { start: [x, y], end: [ex, ey] } = stonebridgeWingWall(direction, side);
  return { x, y, dx: ex - x, dy: ey - y, side };
}));

function isBridgeMasonry(x: number, y: number): boolean {
  const { nx, ny, halfWidth } = STONE_ARCH;
  // The arch face and parapets drop straight down the screen from the deck edge.
  for (const side of [-1, 1]) {
    const [edgeX, edgeY] = stonebridgeArchPoint(0, side * halfWidth);
    const along = (x - edgeX) / nx;
    const depth = y - edgeY - along * ny;
    if (Math.abs(along) < span && depth >= -12 && depth <= (side > 0 ? 61 : 2)) return true;
  }
  for (const wall of wingWalls) {
    const t = (x - wall.x) / wall.dx;
    if (t < 0 || t > 1 || (wall.side < 0 && (onCrossing(x, y, STONE_ARCH) || onCrossing(x, y, archRamp)))) continue;
    const depth = y - wall.y - wall.dy * t;
    if (depth >= -6 && depth <= 31 * (1 - t) + 3) return true;
  }
  return false;
}

// Short, horizontal runs keep the Arcade bodies aligned to the angled masonry.
const bridgeMasonry: readonly MasonryBlock[] = (() => {
  const blocks: MasonryBlock[] = [];
  const step = CFG.tile / 4;
  const { x, y } = STONE_ARCH;
  for (let top = y - 160; top < y + 216; top += step) {
    let start: number | undefined;
    for (let left = x - 240; left <= x + 240; left += step) {
      if (isBridgeMasonry(left + step / 2, top + step / 2)) {
        start ??= left;
      } else if (start !== undefined) {
        blocks.push({ left: start, top, right: left, bottom: top + step });
        start = undefined;
      }
    }
  }
  return blocks;
})();

const masonryTiles = (() => {
  const tiles = new Set<string>();
  for (const { left, top, right, bottom } of bridgeMasonry) {
    for (let ty = Math.floor(top / CFG.tile); ty < Math.ceil(bottom / CFG.tile); ty++) {
      for (let tx = Math.floor(left / CFG.tile); tx < Math.ceil(right / CFG.tile); tx++) tiles.add(`${tx},${ty}`);
    }
  }
  return tiles;
})();

// The south-facing arch is drawn below the walkable deck in screen space.
const ARCH_STONE_CLEARANCE = {
  ...STONE_ARCH, y: STONE_ARCH.y + 28, halfLen: STONE_ARCH.halfLen + 54, halfWidth: STONE_ARCH.halfWidth + 31,
};

export function stonebridgeArchCovers(wx: number, wy: number, margin: number): boolean {
  return onCrossing(wx, wy, ARCH_STONE_CLEARANCE, margin);
}

export function stonebridgeArchShadesWater(wx: number, wy: number, margin: number): boolean {
  const { x, y, nx, ny, halfWidth } = STONE_ARCH;
  // Invert the face projection, where the depth axis points straight down the screen.
  const along = (wx - (x - ny * halfWidth)) / nx;
  const depth = wy - (y + nx * halfWidth) - ny * along;
  return Math.hypot(along, depth - STONE_ARCH_SHADOW.centerDepth) < STONE_ARCH_SHADOW.radius + margin;
}

export class StonebridgeRiverNet extends RiverNet {
  readonly bridgeMasonry = bridgeMasonry;

  protectsCrossingTile(tx: number, ty: number): boolean {
    // The diagonal deck clips the dry tile just inside the west landing.
    if ((tx === 0 && ty === 0) || masonryTiles.has(`${tx},${ty}`)) return true;
    return STONEBRIDGE_LANDINGS.some(({ arch, ford }) =>
      (tx === arch[0] && ty === arch[1]) || (tx === ford[0] && ty === ford[1]));
  }

  isBankTile(tx: number, ty: number): boolean {
    return this.tileKind(tx, ty) === RIVER_TILE_LAND && !masonryTiles.has(`${tx},${ty}`);
  }

  override get terrainKey(): string {
    return `${super.terrainKey}_${this.bridgeStyle}`;
  }

  constructor(readonly bridgeStyle: StonebridgeStyle = 'grand') {
    // Procedural river runs use positive seeds in the chunk texture cache.
    super(-STONEBRIDGE_ID);
    this.addRiver([
      { x: 195, y: -1600 }, { x: 235, y: -830 }, { x: 165, y: -522 },
      { x: 54, y: -300 }, { x: 75, y: -226 }, { x: 106, y: -153 },
      { x: 144, y: -64 }, { x: 177, y: 8 }, { x: 208, y: 114 }, { x: 204, y: 208 },
      { x: 222, y: 314 }, { x: 265, y: 412 }, { x: 222, y: 637 },
      { x: 284, y: 966 }, { x: 242, y: 1600 },
    ], k => 92 + 8 * Math.sin(k * 1.3), () => 0);
    this.clearings.push(
      { x: -217, y: 47, r: 558, p1: 0.3, p2: 1.9 },
      { x: 505, y: 70, r: 540, p1: 0.6, p2: 2.7 },
    );
    // Leave room for tree crowns to overhang the verges without covering the road.
    for (const [bank, points] of [westApproach, eastApproach].entries()) {
      this.corridors.push({ a: bank, b: bank, pts: points.map(([x, y]) => ({ x, y })), halfW: 2 * CFG.tile });
    }
    this.bridges.push({ ...STONE_ARCH, along: this.query(STONE_ARCH.x, STONE_ARCH.y).along });

    this.tiles.fill(RIVER_TILE_WOODS);
    const size = CFG.tile;
    for (let ty = -52; ty <= 52; ty++) {
      for (let tx = -37; tx <= 40; tx++) {
        const x = (tx + 0.5) * size;
        const y = (ty + 0.5) * size;
        if (onCrossing(x, y, STONE_ARCH) || onCrossing(x, y, STONEBRIDGE_FORD)) {
          // Both crossings reserve the same walkable, unbuildable terrain as a river bridge.
          this.setTile(tx, ty, RIVER_TILE_BRIDGE);
        } else if (this.waterTile(tx, ty)) {
          this.setTile(tx, ty, RIVER_TILE_WATER);
        } else if (this.openAt(x, y) > 0) {
          this.setTile(tx, ty, RIVER_TILE_LAND);
        }
      }
    }
    for (const [x, y] of STONEBRIDGE_ROCK_TILES) this.setTile(x, y, RIVER_TILE_ROCK);
    if (bridgeStyle === 'fortified') {
      for (const [x, y] of FORTIFIED_TOWER_TILES) this.setTile(x, y, RIVER_TILE_ROCK);
    }
  }
}
