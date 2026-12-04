import { line, oval, shape, wash } from './pose';
import { drawHeavy, polygon, type HeavyArt, type Point } from '../infectedEnemies/heavyMotion';

const c = { light: '#f1cf8c', upper: '#d3a462', middle: '#a46f52', deep: '#513746', armor: '#efc782', shade: '#916152', accent: '#43baa7', glow: '#baffdf', toe: '#b3a18c' };

function carvedPlate(ctx: CanvasRenderingContext2D, x: number, y: number, angle: number, scale = 1) {
  ctx.save(); ctx.translate(x, y); ctx.rotate(angle); ctx.scale(scale, scale);
  polygon(ctx, wash(ctx, -17, 16, [[0, '#f6d69a'], [.4, '#d3a469'], [1, '#895c5c']]), 2.7,
    [[-19, -8], [-13, -17], [5, -18], [17, -9], [19, 5], [7, 17], [-12, 13], [-20, 3]]);
  polygon(ctx, '#d8c29b', 0, [[-17, -6], [-11, -14], [4, -15], [13, -8], [1, -10], [-13, -3], [-13, 5]]);
  line(ctx, '#7d6a69', 1.5, p => { p.moveTo(11, -3); p.lineTo(5, 2); p.lineTo(8, 7); p.moveTo(-9, -6); p.lineTo(-6, -9); });
  line(ctx, '#e9d7b0', 1, p => { p.moveTo(-12, -12); p.lineTo(-3, -15); });
  ctx.restore();
}

function torso(ctx: CanvasRenderingContext2D, x: number, y: number, lean: number) {
  ctx.save(); ctx.translate(x, y); ctx.rotate(lean);
  polygon(ctx, wash(ctx, -30, 42, [[0, '#edc281'], [.35, '#c5935f'], [.7, '#a16d59'], [1, '#583c50']]), 3.2,
    [[-35, -25], [-19, -32], [7, -30], [27, -19], [31, -2], [24, 23], [18, 40], [-11, 44], [-28, 25], [-34, 4]]);
  polygon(ctx, '#f2c782', 0, [[-31, -23], [-18, -28], [6, -26], [24, -16], [21, -5], [9, -14], [-6, -15], [-20, -9], [-29, -12]]);
  polygon(ctx, '#7b686b', 0, [[-29, -5], [-17, 1], [-6, -6], [-3, 10], [-15, 22], [-25, 17]]);
  carvedPlate(ctx, -32, -18, -.42, .95); carvedPlate(ctx, 27, -17, .32, .9);
  polygon(ctx, wash(ctx, -7, 25, [[0, '#d2b88b'], [1, '#7b6c70']]), 2,
    [[-16, -6], [8, -9], [17, 3], [10, 23], [-5, 29], [-20, 15]]);
  oval(ctx, -2, 6, 9, 10, '#625b64'); oval(ctx, -3, 4, 6, 6.6, '#51cdb4'); oval(ctx, -4, 3, 2.5, 3.5, '#c4ffe5');
  for (let i = 0; i < 8; i++) {
    const a = i * Math.PI / 4;
    line(ctx, '#c9ad7d', 1.7, p => { p.moveTo(-2 + Math.cos(a) * 11, 6 + Math.sin(a) * 11); p.lineTo(-2 + Math.cos(a) * 16, 6 + Math.sin(a) * 16); });
  }
  for (const [px, py] of [[-19, -17], [15, -11], [16, 25], [-13, 30]]) {
    line(ctx, '#625866', 1.5, p => { p.moveTo(px, py); p.lineTo(px - 3, py + 5); p.lineTo(px + 1, py + 8); p.lineTo(px - 2, py + 13); });
    line(ctx, '#d7bc95', .8, p => { p.moveTo(px - 1, py); p.lineTo(px - 4, py + 5); });
  }
  carvedPlate(ctx, -13, 35, -.14, .65); carvedPlate(ctx, 9, 33, .22, .65);
  line(ctx, '#8e987d', 1.5, p => { p.moveTo(-29, 13); p.lineTo(-24, 8); p.lineTo(-21, 11); p.moveTo(19, -22); p.lineTo(23, -18); });
  ctx.restore();
}

function head(ctx: CanvasRenderingContext2D, x: number, y: number, tilt: number, strain: number) {
  ctx.save(); ctx.translate(x, y); ctx.rotate(tilt);
  polygon(ctx, wash(ctx, -52, 17, [[0, '#ffdb97'], [.3, '#dbab6c'], [.7, '#ad785c'], [1, '#70495c']]), 2.9,
    [[-22, -8], [-27, -46], [-19, -39], [-11, -21], [1, -25], [13, -47], [22, -52], [21, -14], [28, -2], [17, 20], [-6, 23], [-22, 7]]);
  polygon(ctx, '#dfc79d', 0, [[-23, -39], [-19, -34], [-13, -17], [-20, -7], [-20, 4], [-25, -7]]);
  polygon(ctx, '#d6bf98', 0, [[16, -41], [19, -46], [18, -16], [12, -8], [6, -16]]);
  polygon(ctx, '#756373', 0, [[-17, -5], [-5, -10], [-1, 2], [-8, 13], [-12, 19], [-19, 9]]);
  polygon(ctx, wash(ctx, -5, 18, [[0, '#e2cda6'], [1, '#8d7a7a']]), 1.9,
    [[-4, -5], [10, -7], [27, 1], [30, 8 + strain * 2], [20, 15], [8, 18], [-1, 12]]);
  line(ctx, '#665967', 1.5, p => { p.moveTo(3, 11); p.lineTo(23, 9); p.moveTo(18, 2); p.lineTo(26, 3); });
  for (const [px, py] of [[-10, -3], [12, -7]]) {
    polygon(ctx, '#514655', 1.2, [[px - 6, py - 3], [px + 5, py - 5], [px + 4, py + 2], [px - 3, py + 3]]);
    line(ctx, '#8dffe0', 2.1, p => { p.moveTo(px - 2, py); p.lineTo(px + 3, py - 1); });
  }
  carvedPlate(ctx, -5, -17, -.08, .38);
  line(ctx, '#7b686d', 1.2, p => { p.moveTo(20, -33); p.lineTo(16, -28); p.lineTo(19, -23); });
  line(ctx, '#e8d3aa', 1, p => { p.moveTo(-17, -11); p.lineTo(-9, -14); });
  ctx.restore();
}

function fist(ctx: CanvasRenderingContext2D, at: Point, angle: number, far: boolean) {
  ctx.save(); ctx.translate(...at); ctx.rotate(angle); if (far) ctx.scale(.78, .78);
  polygon(ctx, wash(ctx, -21, 17, [[0, '#edc580'], [.35, '#cb985e'], [1, '#7b5260']]), 3,
    [[-20, -7], [-15, -19], [-2, -22], [14, -16], [21, -5], [19, 10], [7, 18], [-10, 14], [-19, 6]]);
  for (let i = 0; i < 4; i++) {
    const x = -12 + i * 7;
    polygon(ctx, wash(ctx, -5, 15, [[0, '#d8c09b'], [1, '#80717b']]), 1.2, [[x - 2, -3], [x + 3, -5], [x + 5, 8], [x + 1, 14], [x - 3, 11]]);
  }
  carvedPlate(ctx, -3, -10, .2, .58);
  ctx.restore();
}

const art: HeavyArt = {
  palette: c, height: -60, headRise: 13, stride: 8, kneeBend: 2.3, forearmWidth: 13, upperArmWidth: 14,
  handRestY: -29, windupElbow: [-43, -74], windupHand: [-37, -96], torso, head, fist,
  armDetail(ctx, shoulder, elbow, hand, turn) {
    const x = (elbow[0] + hand[0]) / 2, y = (elbow[1] + hand[1]) / 2;
    carvedPlate(ctx, x, y, turn + .1, .63);
    line(ctx, '#b1b59a', 1.1, p => { p.moveTo(shoulder[0] - 3, shoulder[1] + 3); p.lineTo(shoulder[0] + 3, shoulder[1] + 5); });
  },
};

export function drawGuardian(ctx: CanvasRenderingContext2D, action: 'move' | 'attack', phase: number) {
  drawHeavy(ctx, art, action, phase);
}
