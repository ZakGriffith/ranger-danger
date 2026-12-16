import { CFG } from '../../config';
import {
  FORTIFIED_TOWER_TILES, STONE_ARCH, STONE_ARCH_SHADOW, STONEBRIDGE_FORD, STONEBRIDGE_LEDGE_TILES, STONEBRIDGE_ROCK_TILES,
  STONEBRIDGE_ROADS, stonebridgeArchCovers, stonebridgeArchPoint, stonebridgeWingWall, type StonebridgeRiverNet, type StonebridgeStyle,
} from '../../terrain/stonebridge';
import { polygon, seeded, stone } from './deepwood/paint';
import { drawRiverRockSurfaces, RIVER_TILE_PX } from './groundRiver';

type Point = [number, number];
type RoadSample = { x: number; y: number; nx: number; ny: number; width: number; ragged: number };
type Arch = { offset: number; radius: number; rise: number; blocks: number };
type Masonry = {
  arches: Arch[];
  deck: string[];
  face: string[];
  mortar: string;
  cap: string;
  trim: string;
};

const MASONRY: Record<StonebridgeStyle, Masonry> = {
  grand: {
    arches: [{ offset: 0, radius: 88, rise: 37, blocks: 17 }],
    deck: ['#a39c80', '#b4aa8c', '#bfb397', '#958f75', '#aea98b'],
    face: ['#887b60', '#9b8c6e', '#a19578', '#766f59', '#8a8469'],
    mortar: '#635d48', cap: '#a99d7e', trim: '#d4c39a',
  },
  triple: {
    arches: [
      { offset: -66, radius: 25, rise: 26, blocks: 9 },
      { offset: 0, radius: 34, rise: 36, blocks: 11 },
      { offset: 66, radius: 25, rise: 26, blocks: 9 },
    ],
    deck: ['#9ba59e', '#a9afa4', '#b8bcb0', '#8e9991', '#a1aaa0'],
    face: ['#77847d', '#929c90', '#9da59a', '#6d7b75', '#818b85'],
    mortar: '#555f55', cap: '#a2ab9f', trim: '#c7d6c7',
  },
  fortified: {
    arches: [{ offset: 0, radius: 82, rise: 36, blocks: 17 }],
    deck: ['#9e947b', '#aaa087', '#b6ad95', '#8d8674', '#9d987e'],
    face: ['#837a63', '#90836b', '#a0947b', '#746a56', '#857d69'],
    mortar: '#5b5547', cap: '#a09780', trim: '#c8b997',
  },
};

const { halfLen: SPAN, halfWidth: DECK } = STONE_ARCH;

function sampleRoad(points: Point[], width: number, seed: number): RoadSample[] {
  const random = seeded(seed);
  const samples: RoadSample[] = [];
  for (let i = 0; i < points.length - 1; i++) {
    const [x, y] = points[i], [nextX, nextY] = points[i + 1];
    const [prevX, prevY] = points[Math.max(0, i - 1)];
    const [afterX, afterY] = points[Math.min(i + 2, points.length - 1)];
    const ax = (nextX - prevX) * 0.5, ay = (nextY - prevY) * 0.5;
    const bx = (afterX - x) * 0.5, by = (afterY - y) * 0.5;
    const count = Math.ceil(Math.hypot(nextX - x, nextY - y) / 7);
    for (let j = 0; j <= count; j++) {
      if (i > 0 && j === 0) continue;
      const t = j / count, t2 = t * t, t3 = t2 * t;
      const h00 = 2 * t3 - 3 * t2 + 1, h10 = t3 - 2 * t2 + t;
      const h01 = -2 * t3 + 3 * t2, h11 = t3 - t2;
      const dx = (6 * t2 - 6 * t) * (x - nextX) + (3 * t2 - 4 * t + 1) * ax + (3 * t2 - 2 * t) * bx;
      const dy = (6 * t2 - 6 * t) * (y - nextY) + (3 * t2 - 4 * t + 1) * ay + (3 * t2 - 2 * t) * by;
      const length = Math.hypot(dx, dy);
      samples.push({
        x: h00 * x + h10 * ax + h01 * nextX + h11 * bx,
        y: h00 * y + h10 * ay + h01 * nextY + h11 * by,
        nx: -dy / length, ny: dx / length,
        width: width + 2.7 * Math.sin(samples.length * 0.29) + 1.7 * Math.cos(samples.length * 0.63),
        ragged: (random() - 0.5) * 5,
      });
    }
  }
  return samples;
}

const roadSamples = STONEBRIDGE_ROADS.map(({ width, points }, index) => sampleRoad(points, width, 204 + index));

function paintRoads(ctx: CanvasRenderingContext2D): void {
  const layers = [
    [8, '#97845424'], [4, '#917c5157'], [1, '#927b53b7'], [-3, '#a28a5fe8'], [-11, '#be9d6d29'],
  ] as const;
  for (const [inset, color] of layers) {
    for (const path of roadSamples) {
      const edge = ({ x, y, nx, ny, width, ragged }: RoadSample, side: number): Point => {
        const distance = (width + inset + ragged * (side > 0 ? 1 : 0.7)) * side;
        return [x + nx * distance, y + ny * distance];
      };
      polygon(ctx, [...path.map(point => edge(point, 1)), ...path.slice().reverse().map(point => edge(point, -1))], color);
    }
  }
  for (const [index, path] of roadSamples.entries()) {
    const random = seeded(85 + index);
    for (const point of path) {
      for (let i = 0; i < 5; i++) {
        const offset = (random() - 0.5) * (point.width * 2 + 18);
        const along = (random() - 0.5) * 8;
        const px = point.x + point.nx * offset + point.ny * along;
        const py = point.y + point.ny * offset - point.nx * along;
        if (Math.abs(offset) > point.width * 0.79 && random() > 0.79 && !stonebridgeArchCovers(px, py, 5)) {
          stone(ctx, px, py, 1 + random() * 2.2, random, true);
        } else {
          ctx.fillStyle = i % 2 ? '#5d513931' : '#d0b78b4e';
          ctx.fillRect(px, py, 1 + random() * 2.8, 0.5 + random() * 1.5);
        }
      }
    }
  }
}

function paintStoneCourses(
  ctx: CanvasRenderingContext2D, x: number, y: number, width: number, height: number,
  course: number, block: number, colors: string[], seed: number,
): void {
  const random = seeded(seed);
  for (let row = 0; row < Math.ceil(height / course); row++) {
    const top = y + row * course;
    for (let left = x - (row % 2) * block * 0.55; left < x + width;) {
      const w = block * (0.65 + random() * 0.62);
      const right = left + w;
      const chip = 1 + random() * 2;
      const bottom = top + course - 1.35;
      polygon(ctx, [[left + 1, top + chip], [left + chip + 1, top + 0.5],
        [right - chip, top + 0.8], [right - 0.7, top + chip + 1],
        [right - 1.2, bottom - chip * 0.55], [right - chip - 1, bottom],
        [left + 2.1, bottom + 0.4], [left + 0.4, bottom - 2.3]],
      colors[Math.floor(random() * colors.length)]);
      ctx.strokeStyle = '#e5d1a842';
      ctx.lineWidth = 0.8;
      ctx.beginPath();
      ctx.moveTo(left + chip + 1, top + 1.4);
      ctx.lineTo(right - chip - 1, top + 1.6);
      ctx.stroke();
      if (random() < 0.24) {
        ctx.fillStyle = '#635e4634';
        ctx.beginPath();
        ctx.ellipse(left + w * 0.42, top + course * 0.55, w * 0.23, course * 0.13, -0.1, 0, Math.PI * 2);
        ctx.fill();
      }
      left += w;
    }
  }
}

function paintArchFace(ctx: CanvasRenderingContext2D, masonry: Masonry): void {
  const { nx, ny } = STONE_ARCH;
  const [fx, fy] = stonebridgeArchPoint(0, DECK);
  const spring = 56;
  ctx.save();
  // The deck rotates in the map plane, while the face drops toward the bottom of the screen.
  ctx.transform(nx, ny, 0, 1, fx, fy);
  const { centerDepth, radius } = STONE_ARCH_SHADOW;
  const shadow = ctx.createRadialGradient(0, centerDepth, 14, 0, centerDepth, radius);
  shadow.addColorStop(0, '#102a2cdc');
  shadow.addColorStop(0.67, '#142d2d70');
  shadow.addColorStop(1, '#142d2d00');
  ctx.fillStyle = shadow;
  ctx.fillRect(-SPAN - 12, -4, (SPAN + 12) * 2, 148);

  ctx.beginPath();
  ctx.moveTo(-SPAN, -4);
  ctx.lineTo(SPAN, -4);
  ctx.lineTo(SPAN - 4, 18);
  ctx.lineTo(SPAN - 9, spring + 5);
  for (const opening of masonry.arches.slice().reverse()) {
    ctx.lineTo(opening.offset + opening.radius, spring + 5);
    ctx.lineTo(opening.offset + opening.radius, spring);
    ctx.ellipse(opening.offset, spring, opening.radius, opening.rise, 0, 0, Math.PI, true);
    ctx.lineTo(opening.offset - opening.radius, spring + 5);
  }
  ctx.lineTo(-SPAN + 8, spring + 6);
  ctx.lineTo(-SPAN + 4, 30);
  ctx.closePath();
  ctx.fillStyle = masonry.mortar;
  ctx.fill();
  ctx.strokeStyle = '#3f402f';
  ctx.lineWidth = 1.6;
  ctx.stroke();
  ctx.save();
  ctx.clip();
  paintStoneCourses(ctx, -SPAN, -3, SPAN * 2, spring + 15, 12, 22, masonry.face, 1192);
  const faceShade = ctx.createLinearGradient(0, 0, 0, spring + 6);
  faceShade.addColorStop(0, '#483a2520');
  faceShade.addColorStop(0.64, '#382e2121');
  faceShade.addColorStop(1, '#292d238a');
  ctx.fillStyle = faceShade;
  ctx.fillRect(-SPAN, 0, SPAN * 2, spring + 6);
  ctx.restore();

  const random = seeded(941);
  for (const { offset, radius, rise, blocks } of masonry.arches) {
    const wedge = Math.PI / blocks;
    const point = (angle: number, thickness: number): Point => [
      offset + Math.cos(angle) * (radius + thickness), spring + Math.sin(angle) * (rise + thickness),
    ];
    for (let i = 0; i < blocks; i++) {
      const a = Math.PI + i * wedge + 0.014, b = a + wedge - 0.026;
      const key = i === Math.floor(blocks / 2);
      const depth = key ? 13 : 10 + random() * 1.6;
      polygon(ctx, [point(a, 0), point(a, depth), point(b, depth), point(b, 0)],
        key ? masonry.trim : masonry.deck[Math.floor(random() * masonry.deck.length)], '#4e4b38', 0.95);
    }
  }

  for (const direction of [-1, 1]) {
    const x = direction * (SPAN - 23);
    polygon(ctx, [[x - 9, -1], [x + 9, -1], [x + 13, spring], [x - 11, spring + 2]],
      masonry.face[1], '#514a39', 1.3);
    polygon(ctx, [[x + 9, -1], [x + 16, -4], [x + 20, spring - 4], [x + 13, spring]],
      masonry.face[3], '#514a39', 0.9);
    for (let y = 10; y < spring; y += 11.5) {
      ctx.fillStyle = '#554c3985';
      ctx.fillRect(x - 9, y, 19, 1.35);
      ctx.fillStyle = '#dac8a04a';
      ctx.fillRect(x - 8, y + 1.5, 16, 1);
    }
    polygon(ctx, [[x - 12, -1], [x + 10, -1], [x + 17, -5], [x - 6, -5]], masonry.cap, '#514a39');
  }
  ctx.restore();
}

function paintWingWall(
  ctx: CanvasRenderingContext2D, direction: number, side: number, masonry: Masonry,
): void {
  const { start, end } = stonebridgeWingWall(direction, side);
  const dx = end[0] - start[0], dy = end[1] - start[1];
  const length = Math.hypot(dx, dy);
  ctx.save();
  ctx.transform(dx / length, dy / length, 0, 1, ...start);
  const toe = side > 0 ? 3 : 1;
  const face = [[0, -3], [length, 1], [length, toe], [length * 0.7, 12], [0, 31]];
  polygon(ctx, face, masonry.mortar, '#4e513b', 1.4);
  ctx.save();
  ctx.clip();
  paintStoneCourses(ctx, 0, -2, length, 36, 10, 16, masonry.face, 681 + 30 * direction + side);
  ctx.restore();
  for (let x = 0; x < length - 3; x += 10) {
    const endX = Math.min(length, x + 9);
    polygon(ctx, [[x, -5 + x / length * 4], [endX, -5 + endX / length * 4],
      [endX, 1 + endX / length * 3], [x, 0 + x / length * 3]], masonry.cap, '#6a614b', 0.8);
  }
  ctx.restore();
}

function paintRamp(ctx: CanvasRenderingContext2D, direction: number): void {
  const { x, y, nx, ny } = STONE_ARCH;
  ctx.save();
  ctx.transform(nx, ny, -ny, nx, x, y);
  ctx.scale(direction, 1);
  const fade = ctx.createLinearGradient(SPAN - 20, 0, SPAN + 67, 0);
  fade.addColorStop(0, '#ae9b7422');
  fade.addColorStop(0.23, '#a78e61e0');
  fade.addColorStop(0.62, '#a48b604f');
  fade.addColorStop(1, '#a48b6000');
  ctx.beginPath();
  ctx.moveTo(SPAN - 20, -DECK);
  ctx.bezierCurveTo(SPAN + 8, -DECK, SPAN + 43, -DECK - 4, SPAN + 67, -26);
  ctx.lineTo(SPAN + 67, 24);
  ctx.bezierCurveTo(SPAN + 43, DECK + 4, SPAN + 12, DECK, SPAN - 20, DECK);
  ctx.closePath();
  ctx.fillStyle = fade;
  ctx.fill();
  ctx.restore();
}

function paintDeck(ctx: CanvasRenderingContext2D, masonry: Masonry): void {
  const { x, y, nx, ny } = STONE_ARCH;
  ctx.save();
  ctx.transform(nx, ny, -ny, nx, x, y);
  ctx.beginPath();
  ctx.rect(-SPAN, -DECK, SPAN * 2, DECK * 2);
  ctx.clip();
  ctx.fillStyle = masonry.mortar;
  ctx.fillRect(-SPAN, -DECK, SPAN * 2, DECK * 2);
  paintStoneCourses(ctx, -SPAN, -DECK, SPAN * 2, DECK * 2, 11.5, 19, masonry.deck, 129);
  const shade = ctx.createLinearGradient(0, -DECK, 0, DECK);
  shade.addColorStop(0, '#3a3d2460');
  shade.addColorStop(0.23, '#4f4e2800');
  shade.addColorStop(0.48, '#efe4c239');
  shade.addColorStop(0.77, '#9a8a620a');
  shade.addColorStop(1, '#49493246');
  ctx.fillStyle = shade;
  ctx.fillRect(-SPAN, -DECK, SPAN * 2, DECK * 2);
  const random = seeded(473);
  for (let i = 0; i < 55; i++) {
    const u = (random() - 0.5) * SPAN * 2;
    const v = (DECK - 4 - random() * 7) * (i % 2 ? -1 : 1);
    ctx.fillStyle = i % 3 ? '#5862448b' : '#74784986';
    ctx.beginPath();
    ctx.ellipse(u, v, 2 + random() * 6, 1.4 + random() * 2.1, 0.1, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

function paintParapets(ctx: CanvasRenderingContext2D, masonry: Masonry): void {
  const { nx, ny } = STONE_ARCH;
  for (const edge of [-DECK, DECK]) {
    ctx.save();
    ctx.transform(nx, ny, 0, 1, ...stonebridgeArchPoint(0, edge));
    const random = seeded(edge + 972);
    for (let x = -SPAN + 1; x < SPAN - 3;) {
      const end = Math.min(SPAN, x + 11 + random() * 9);
      const height = 5 + random() * 5;
      polygon(ctx, [[x, -height], [end - 1, -height - 1], [end + 0.5, -1], [x - 1, 1]],
        masonry.face[Math.floor(random() * masonry.face.length)], '#494b36', 0.8);
      polygon(ctx, [[x, -height], [x + 3, -height - 4], [end + 2, -height - 5], [end - 1, -height - 1]],
        masonry.cap, '#615d45', 0.75);
      ctx.fillStyle = '#e0cda44f';
      ctx.fillRect(x + 3, -height - 3.8, Math.max(0, end - x - 4), 0.9);
      x = end;
    }
    ctx.restore();
  }
}
function paintBridgeTower(ctx: CanvasRenderingContext2D, x: number, y: number): void {
  ctx.fillStyle = '#29291f66';
  ctx.beginPath();
  ctx.ellipse(x + 5, y + 8, 22, 12, 0, 0, Math.PI * 2);
  ctx.fill();
  const base = [[x - 16, y + 9], [x - 19, y - 4], [x - 17, y - 31], [x + 16, y - 31],
    [x + 18, y - 6], [x + 13, y + 10]];
  polygon(ctx, base, '#8c8271', '#454039', 2);
  polygon(ctx, [[x + 3, y - 32], [x + 16, y - 31], [x + 18, y - 6], [x + 13, y + 10], [x + 5, y + 8]], '#6a6258');
  for (let row = 0; row < 4; row++) {
    const yy = y - 23 + row * 8;
    ctx.fillStyle = '#514b433d';
    ctx.fillRect(x - 16, yy, 32, 1.2);
    ctx.fillRect(x + (row % 2 ? -7 : 1), yy, 1.2, 8);
  }
  ctx.fillStyle = '#373432';
  ctx.fillRect(x - 3, y - 18, 4, 12);
  ctx.fillStyle = '#d4b878';
  ctx.fillRect(x - 1, y - 15, 1.4, 6);
  polygon(ctx, [[x - 20, y - 32], [x - 12, y - 44], [x - 3, y - 57], [x + 12, y - 44],
    [x + 20, y - 32], [x + 6, y - 27], [x - 13, y - 29]], '#4e6263', '#313a3c', 2);
  polygon(ctx, [[x - 20, y - 32], [x - 3, y - 57], [x + 6, y - 28], [x - 13, y - 29]], '#758783');
  for (let i = 0; i < 3; i++) {
    const yy = y - 36 - i * 5;
    ctx.strokeStyle = '#283c3c7a';
    ctx.lineWidth = 0.8;
    ctx.beginPath();
    ctx.moveTo(x - 15 + i * 3.2, yy);
    ctx.lineTo(x + 2 - i, yy + 3);
    ctx.lineTo(x + 15 - i * 2.8, yy);
    ctx.stroke();
  }
  ctx.fillStyle = '#d0b174';
  ctx.fillRect(x - 3.6, y - 59, 1.5, 6);
}

const fordStones = (() => {
  const { halfLen, halfWidth } = STONEBRIDGE_FORD;
  const random = seeded(717);
  const stones: { x: number; y: number; alpha: number; size: number; seed: number; exposed: boolean }[] = [];
  for (let i = 0; i < 165; i++) {
    const x = (random() * 2 - 1) * (halfLen - 4), y = (random() * 2 - 1) * halfWidth;
    const distance = Math.hypot(x / halfLen, y / halfWidth);
    if (distance > 0.94 || random() < distance * 0.34) continue;
    const exposed = i % 9 === 0 && distance < 0.85;
    const size = exposed ? 7 + random() * 7 : 1.1 + random() * 4.6;
    stones.push({ x, y, alpha: 0.25 + (1 - distance) * 0.48, size, seed: random() * 2 ** 32, exposed });
  }
  return stones;
})();

function paintFordStones(ctx: CanvasRenderingContext2D, exposed: boolean): void {
  const { x, y } = STONEBRIDGE_FORD;
  ctx.save();
  ctx.translate(x, y);
  for (const site of fordStones) {
    if (site.exposed !== exposed) continue;
    ctx.globalAlpha = exposed ? 1 : site.alpha;
    stone(ctx, site.x, site.y, site.size, seeded(site.seed), true);
  }
  ctx.restore();
}

function paintFord(ctx: CanvasRenderingContext2D): void {
  const { x, y, halfLen, halfWidth } = STONEBRIDGE_FORD;
  const random = seeded(1297);
  ctx.save();
  ctx.translate(x, y);
  ctx.scale((halfLen - 12) / halfWidth, 1);
  const water = ctx.createRadialGradient(0, 0, 7, 0, 0, halfWidth);
  water.addColorStop(0, '#b5c0a0a5');
  water.addColorStop(0.58, '#a7bd9f92');
  water.addColorStop(0.81, '#8daa9363');
  water.addColorStop(1, '#8daa9300');
  ctx.fillStyle = water;
  ctx.fillRect(-halfWidth, -halfWidth, 2 * halfWidth, 2 * halfWidth);
  ctx.restore();

  paintFordStones(ctx, false);
  ctx.save();
  ctx.translate(x, y);
  ctx.strokeStyle = '#d1e3c8a5';
  ctx.lineCap = 'round';
  for (let i = 0; i < 22; i++) {
    const px = (random() - 0.5) * 196, py = (random() - 0.5) * 64;
    const length = 4 + random() * 11;
    ctx.lineWidth = 0.65 + random() * 0.75;
    ctx.beginPath();
    ctx.moveTo(px - 3, py - length * 0.4);
    ctx.quadraticCurveTo(px + length * 0.2, py, px + 2, py + length * 0.72);
    ctx.stroke();
  }
  ctx.restore();
}

const BANK_STONE_PROFILES: readonly Point[][] = [
  [[-1, -0.08], [-0.77, -0.68], [-0.16, -1], [0.65, -0.82], [1, -0.15], [0.61, 0.43], [-0.46, 0.39]],
  [[-1, 0.04], [-0.54, -0.75], [0.38, -0.68], [0.98, -0.37], [0.89, 0.24], [0.22, 0.39], [-0.57, 0.28]],
  [[-0.85, 0.15], [-0.75, -0.53], [-0.19, -1], [0.24, -0.89], [0.94, -0.36], [0.59, 0.46], [-0.43, 0.31]],
  [[-0.95, -0.21], [-0.68, -0.72], [0.02, -0.99], [0.75, -0.69], [0.95, -0.1], [0.52, 0.44], [-0.57, 0.41]],
];

const BANK_STONE_PALETTES = [
  { top: '#b2ab8a', mid: '#8d8a70', edge: '#605e4b', shade: '#494937', seam: '#c9bf975d' },
  { top: '#9ca58d', mid: '#838b78', edge: '#606c5d', shade: '#46564a', seam: '#c2c7a179' },
  { top: '#beb095', mid: '#988872', edge: '#6f6353', shade: '#53493d', seam: '#d3c39e70' },
  { top: '#9da095', mid: '#767f74', edge: '#566057', shade: '#414d45', seam: '#c4c9ad50' },
];

function paintBankStone(
  ctx: CanvasRenderingContext2D, x: number, y: number, size: number, random: () => number, ledge: boolean,
): void {
  const profile = BANK_STONE_PROFILES[Math.floor(random() * BANK_STONE_PROFILES.length)];
  const tone = BANK_STONE_PALETTES[Math.floor(random() * BANK_STONE_PALETTES.length)];
  const breadth = size * (0.72 + random() * 0.57);
  const height = size * (0.43 + random() * 0.64);
  const depth = size * (ledge ? 0.41 + random() * 0.32 : 0.22 + random() * 0.38);
  const outline = profile.map(([px, py]): Point => [
    (px + (random() - 0.5) * 0.2) * breadth, (py + (random() - 0.5) * 0.18) * height,
  ]);
  const foreground = [...outline.slice(4), outline[0]];
  const lower = foreground.map(([px, py]): Point => [px * 0.94 + 1, py + depth]);
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate((random() - 0.5) * 1.3);
  ctx.fillStyle = '#26351f4c';
  ctx.beginPath();
  ctx.ellipse(3, depth * 0.8, breadth * 1.05, height * 0.52 + 3, 0.06, 0, Math.PI * 2);
  ctx.fill();

  polygon(ctx, [...foreground, ...lower.slice().reverse()], tone.edge, tone.shade, 0.9);
  polygon(ctx, [foreground[0], foreground[1], lower[1], lower[0]], tone.shade);
  const light = ctx.createLinearGradient(-breadth, -height, breadth * 0.62, height * 0.53);
  light.addColorStop(0, tone.top);
  light.addColorStop(0.72, tone.mid);
  light.addColorStop(1, tone.edge);
  polygon(ctx, outline, tone.mid, tone.shade, 0.9);
  ctx.fillStyle = light;
  ctx.fill();
  ctx.strokeStyle = tone.seam;
  ctx.lineWidth = 1.1;
  ctx.beginPath();
  ctx.moveTo(...outline[0]);
  ctx.lineTo(...outline[1]);
  ctx.lineTo(...outline[2]);
  ctx.stroke();

  if (size > 10) {
    const [leftX, leftY] = foreground[2], [rightX, rightY] = foreground[0];
    ctx.strokeStyle = tone.seam;
    ctx.lineWidth = 0.9;
    ctx.beginPath();
    ctx.moveTo(leftX * 0.91, leftY + depth * 0.52);
    ctx.lineTo(-breadth * 0.16, depth * 0.61);
    ctx.lineTo(rightX * 0.78, rightY + depth * 0.34);
    ctx.stroke();
    if (random() < 0.46) {
      polygon(ctx, [[-breadth * 0.65, -height * 0.21], [-breadth * 0.53, -height * 0.53],
        [-breadth * 0.2, -height * 0.62], [breadth * 0.11, -height * 0.36],
        [-breadth * 0.23, -height * 0.19]], '#64784f93');
    }
  }
  ctx.restore();
}

function paintBankRock(ctx: CanvasRenderingContext2D, tx: number, ty: number, ledge: boolean): void {
  const random = seeded(tx * 7811 + ty * 3053);
  const x = (tx + 0.5) * CFG.tile + (random() - 0.5) * 8;
  const y = (ty + 0.5) * CFG.tile + (random() - 0.5) * 7;
  const size = ledge ? 18 + random() * 8 : 10 + random() * 12;
  paintBankStone(ctx, x, y, size, random, ledge);

  const fragments = Math.floor(random() * 3);
  const heading = random() * Math.PI * 2;
  for (let i = 0; i < fragments; i++) {
    const angle = heading + i * 0.87, distance = size + 2 + i * 5;
    const px = x + Math.cos(angle) * distance, py = y + Math.sin(angle) * distance * 0.65;
    if (!stonebridgeArchCovers(px, py, 9)) paintBankStone(ctx, px, py, 3 + random() * 5.5, random, false);
  }
}

export function paintStonebridgeChunk(ctx: CanvasRenderingContext2D, x0: number, y0: number, extent: number, density: number): void {
  const visible = (x: number, y: number, rx: number, ry: number) =>
    x + rx > x0 && y + ry > y0 && x - rx < x0 + extent && y - ry < y0 + extent;
  ctx.save();
  ctx.scale(density, density);
  ctx.translate(-x0, -y0);
  if (visible(92, -106, 1090, 367)) paintRoads(ctx);
  if (visible(STONEBRIDGE_FORD.x, STONEBRIDGE_FORD.y, STONEBRIDGE_FORD.halfLen + 5, 55)) paintFord(ctx);
  ctx.restore();
}

export function createStonebridgeRockChunk(net: StonebridgeRiverNet, cx: number, cy: number, chunkTiles: number): HTMLCanvasElement | null {
  const extent = chunkTiles * CFG.tile, size = chunkTiles * RIVER_TILE_PX;
  const x0 = cx * extent, y0 = cy * extent;
  const visible = (x: number, y: number, rx: number, ry: number) =>
    x + rx > x0 && y + ry > y0 && x - rx < x0 + extent && y - ry < y0 + extent;
  const bankTiles = STONEBRIDGE_ROCK_TILES.filter(([tx, ty]) =>
    visible((tx + 0.5) * CFG.tile, (ty + 0.5) * CFG.tile, 49, 45));
  const hasFord = visible(STONEBRIDGE_FORD.x, STONEBRIDGE_FORD.y, STONEBRIDGE_FORD.halfLen + 5, 55);
  const riverRocks = drawRiverRockSurfaces(net, cx * size, cy * size, size);
  if (!riverRocks && !hasFord && bankTiles.length === 0) return null;
  const canvas = riverRocks ?? document.createElement('canvas');
  if (!riverRocks) canvas.width = canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  ctx.scale(size / extent, size / extent);
  ctx.translate(-x0, -y0);
  if (hasFord) paintFordStones(ctx, true);
  for (const [tx, ty] of bankTiles) {
    paintBankRock(ctx, tx, ty, STONEBRIDGE_LEDGE_TILES.some(([x, y]) => x === tx && y === ty));
  }
  return canvas;
}

export const STONEBRIDGE_STRUCTURE_BOUNDS = {
  x: STONE_ARCH.x - 224, y: STONE_ARCH.y - 192, width: 448, height: 416,
};

export function createStonebridgeStructureCanvas(style: StonebridgeStyle): HTMLCanvasElement {
  const { x, y, width, height } = STONEBRIDGE_STRUCTURE_BOUNDS;
  const canvas = document.createElement('canvas');
  canvas.width = width * 2;
  canvas.height = height * 2;
  const ctx = canvas.getContext('2d')!;
  ctx.scale(2, 2);
  ctx.translate(-x, -y);
  const masonry = MASONRY[style];
  for (const direction of [-1, 1]) paintWingWall(ctx, direction, -1, masonry);
  paintArchFace(ctx, masonry);
  paintDeck(ctx, masonry);
  for (const direction of [-1, 1]) {
    paintRamp(ctx, direction);
    paintWingWall(ctx, direction, 1, masonry);
  }
  paintParapets(ctx, masonry);
  if (style === 'fortified') {
    for (const [tx, ty] of FORTIFIED_TOWER_TILES) {
      paintBridgeTower(ctx, (tx + 0.5) * CFG.tile, (ty + 0.5) * CFG.tile);
    }
  }
  return canvas;
}
