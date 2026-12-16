import { line, oval, shape } from './forestEnemies/paint';

export type WallDamage = 0 | 1 | 2 | 3;
type Cut = [x: number, y: number, radius: number];
type Split = {
  main: Cut[];
  spur: Cut[];
  branches: Cut[][];
  tips: Cut[][];
  chips: [x: number, y: number, size: number, angle: number][];
};

const splits: Split[] = [
  {
    main: [
      [3,-3,0], [7.6,1.1,.52], [7.1,3.2,.32], [12,6.3,.85], [11,8,.58], [17,11.5,1.17],
      [20,11.05,.6], [22.8,16.6,.76], [25.3,17.6,.39], [24.5,20.6,.5], [29.7,24.7,0],
    ],
    spur: [[16.8,11,.71], [14,14.1,.38], [10.4,14.4,.45], [8.6,17.4,0]],
    branches: [
      [[19.5,11.5,.54], [22,7.7,.47], [21.6,5.7,.29], [26,2.1,0]],
      [[12,7,.52], [7.5,8.8,.23], [4.4,7.5,0]],
    ],
    tips: [
      [[7.2,2,.4], [13,1,.47], [15,-1,.27], [18,-1,0]],
      [[10.4,14.4,.38], [10.1,18.5,.62], [5.9,21,.22], [5.1,24,0]],
      [[24.6,17.5,.52], [28,15,.46], [31.3,16,0]],
    ],
    chips: [[13,9.8,.96,.52], [22,13,.77,1.1], [18.7,8.4,.59,-.4]],
  },
  {
    main: [
      [1,14.8,0], [4.8,11.2,.46], [7.3,12,.38], [11.4,9.3,.86], [14.7,10.6,1.05], [19,6.3,.76],
      [21.5,7.3,.6], [25.6,5,.52], [28,5.4,.49], [28.3,3.2,.3], [31,1,0],
    ],
    spur: [[14.7,10.4,.62], [17.5,13.9,.49], [17.3,16.3,.24], [20.7,18.8,0]],
    branches: [
      [[11.1,9.2,.62], [10.7,5.4,.5], [13,3,.35], [11.1,-2.7,0]],
      [[21.6,7.3,.61], [23.6,11.2,.47], [27.7,12.7,0]],
    ],
    tips: [
      [[10.8,5.4,.36], [7.3,3.8,.36], [5,4.1,0]],
      [[17.4,14.3,.51], [12.7,16.1,.57], [11.9,19.6,.36], [7.2,22,0]],
      [[5.4,11.6,.41], [6.6,15.3,.23], [5,20,0]],
    ],
    chips: [[13,7.5,1.12,.15], [18.8,11.3,.72,-.95], [10,12.6,.66,.38]],
  },
  {
    main: [
      [14,-5.8,0], [16,-2.6,.5], [15.3,1.3,.38], [18.5,5.3,.81], [16.8,8,.68], [18.2,10.4,1.18],
      [13.6,14.4,.84], [14.4,18.5,.53], [11.3,20,.49], [10.6,22,.33], [7.2,24.3,0],
    ],
    spur: [[17.8,10.6,.8], [21.6,9.9,.39], [22.6,7.9,.33], [26.4,7.6,0]],
    branches: [
      [[17,8.2,.59], [12.7,7.3,.54], [10.6,4.2,.37], [6.6,3.4,0]],
      [[14.2,15,.66], [17,16.5,.47], [22.3,16.1,.27], [25.6,19,0]],
    ],
    tips: [
      [[15.5,1.1,.4], [19,-.5,.52], [20.4,-3.5,0]],
      [[12.9,7.5,.41], [9.5,10.2,.51], [7.3,9.5,.27], [2.7,13,0]],
      [[21.3,10,.52], [24.4,12.3,.41], [29.3,11.7,0]],
    ],
    chips: [[15.2,10.2,.97,-.18], [18.8,13.5,.87,.85], [20.2,6,.61,-1]],
  },
];

export const WALL_CRACK_PATTERNS = splits.flatMap(split =>
  [0, 1, 2, 3].map(mirror => ({ split, mirror })));

type Point = [number, number];

function cutStone(ctx: CanvasRenderingContext2D, points: Cut[], width: number) {
  const left: Point[] = [], right: Point[] = [];
  points.forEach(([x, y, radius], i) => {
    const a = points[Math.max(i - 1, 0)], b = points[Math.min(i + 1, points.length - 1)];
    const dx = b[0] - a[0], dy = b[1] - a[1];
    const k = width * radius / Math.hypot(dx, dy);
    left.push([x - dy * k, y + dx * k]);
    right.push([x + dy * k, y - dx * k]);
  });
  const contour = left.concat(right.reverse());
  const facet = (color: string, dx: number, dy: number) => shape(ctx, color, 0, p => {
    for (const [x, y] of contour) p.lineTo(x + dx, y + dy);
  });
  facet('rgba(76,56,45,.69)', -.36, -.43);
  facet('#d8c494', .42, .67);
  facet('#262128', 0, 0);
}

function chip(ctx: CanvasRenderingContext2D, x: number, y: number, size: number, angle: number) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  ctx.scale(size, size);
  oval(ctx, .25, .45, 1.28, .52, '#30272a62');
  shape(ctx, '#726453', .33, p => {
    p.moveTo(-1, -.1); p.lineTo(-.3, -.8); p.lineTo(.56, -.64); p.lineTo(1, .03);
    p.lineTo(.74, .61); p.lineTo(-.26, .67); p.lineTo(-.91, .47);
  });
  shape(ctx, '#b3a183', 0, p => {
    p.moveTo(-1, -.1); p.lineTo(-.3, -.8); p.lineTo(.56, -.64); p.lineTo(1, .03);
    p.lineTo(.36, .22); p.lineTo(-.35, .21);
  });
  line(ctx, '#e7d5a9', .21, p => {
    p.moveTo(-.87, -.12); p.lineTo(-.27, -.68); p.lineTo(.31, -.56);
  });
  ctx.restore();
}

export function drawWallCracks(ctx: CanvasRenderingContext2D, stage: 1 | 2 | 3, pattern: number) {
  const { split, mirror } = WALL_CRACK_PATTERNS[pattern];
  // Mirror the fracture geometry before shading so the lit edge always faces the same light.
  const px = (x: number) => mirror & 1 ? 32 - x : x;
  const py = (y: number) => mirror & 2 ? 19 - y : y;
  const width = [0, .79, 1.12, 1.72][stage];
  const cut = (path: Cut[], w = width) => cutStone(ctx, path.map(([x, y, r]) => [px(x), py(y), r]), w);
  const shade = ctx.createRadialGradient(16, 10, 0, 16, 10, 17);
  shade.addColorStop(0, `rgba(55,39,34,${.14 * stage})`);
  shade.addColorStop(1, 'rgba(62,46,37,0)');
  ctx.fillStyle = shade;
  ctx.fillRect(-1, -7, 34, 34);

  if (stage === 3) for (const tip of split.tips) cut(tip, 1.15);
  if (stage >= 2) for (const branch of split.branches) cut(branch);
  cut(split.spur);
  if (stage === 1) {
    const short = split.main.slice(2, 8);
    cut(short.map(([x, y, r], i) => [x, y, i === 0 || i === short.length - 1 ? 0 : r]));
  } else {
    cut(split.main);
  }
  if (stage === 3) for (const [x, y, size, angle] of split.chips) chip(ctx, px(x), py(y), size, angle);
}
