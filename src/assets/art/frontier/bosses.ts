import type Phaser from 'phaser';
import type { Biome } from '../../../levels';
import { brushes, pose, type Brush, type Motion } from '../chapterEnemies/paint';
import { drawMammoth } from '../chapterEnemies/mammoth';
import { drawKnight } from '../chapterEnemies/knight';

export const CHAMPION_SIZE = 192;
export const CHAMPION_SCALE = .88;

function matriarch(b: Brush, m: Motion) {
  const { joint, path, shade, dot, ctx } = b;
  const heave = 2 * Math.cos(2 * m.cycle) - m.wind * 3 + 3 * m.hit;
  joint(-8, -54 + heave, 0, () => {
    for (let i = -2; i <= 2; i++)joint(i * 10, 0, i * .24, () => {
      ctx.scale(1, 1 - .11 * Math.abs(i));
      path('M-12 -6 L-10 -30 L1 -54 L13 -25 L10 -3Z', shade(-54, -3, '#c6ffff', '#51c5e1', '#304685'), 2.7);
      path('M1 -52 L0 -23 L-8 -14 L-7 -30Z', '#f3ffff');
      path('M0 -23 L11 -27 L9 -10Z', '#35669d');
    });
  });
  drawMammoth(b, m, 9.6);
  joint(-18, -43 + heave, 0, () => {
    path('M-24 -14 L-12 -24 L9 -30 L23 -23 L17 5 L-2 21 L-19 10Z', shade(-30, 20, '#79e8ec', '#316293', '#273962'), 3);
    path('M-18 -11 L8 -24 L18 -19 L13 1 L-1 15 L-15 7Z', '#22466b', 2, '#dcca93');
    path('M0 -17 L10 -5 L-1 9 L-11 -4Z', '#a8ffff', 2);
    path('M0 -12 L6 -5 L-1 4Z', '#159ddb');
  });
  joint(20 + 5 * m.hit - 4 * m.wind, -47 + heave - 6 * m.wind, .1 * Math.sin(m.cycle) - .22 * m.wind - .15 * m.hit, () => {
    path('M-17 -14 L-9 -29 L9 -33 L24 -19 L18 -6 L7 -2 L-9 -7 L-21 -3Z', shade(-32, -4, '#a8f9f5', '#488abc', '#2f4062'), 3);
    path('M-14 -13 L-18 -36 L-3 -23 L6 -44 L11 -24 L24 -35 L19 -13 L7 -5Z', '#edc77d', 2.6);
    dot(5, -19, 6, 7, '#235474'); dot(6, -21, 4, 4, '#83ffff');
  });
}

function king(b: Brush, m: Motion) {
  const { path, shade, joint, ctx, dot } = b;
  joint(-8, -38 + Math.cos(m.cycle) * 3, 0, () => {
    for (const side of [-1, 1]) joint(side * 12, 0, side * .12 * Math.sin(m.cycle), () => {
      ctx.scale(side * .86, 1);
      path('M3 -4 L21 -24 L40 -60 L68 -68 L51 -50 L77 -24 L61 -19 L67 0 L55 -7 L49 12 L28 2 L20 21Z',
        shade(-61, 20, '#762033', '#e44224', '#6d2237'), 3.5);
      path('M12 3 L40 -55 L44 -50 L32 -10 L55 -27 L48 -13 L34 -4 L22 -2Z', '#ff8036');
      path('M8 -11 L37 -61 L70 -71 L47 -52 L79 -24 L43 -40 L56 -5 L39 -28 L33 -1 L30 -29 L13 -5Z', '#32263b', 2.5);
    });
  });
  ctx.save(); drawKnight(b, m); ctx.restore();
  joint(5 + 4 * m.hit - 3 * m.wind, -57 + 2 * Math.cos(2 * m.cycle), 0, () => {
    path('M-16 -12 Q-31 -25 -17 -49 L-13 -34 L2 -58 L5 -41 L18 -51 L14 -32 L23 -31 L14 -15Z', '#ff5623', 2.7);
    path('M-14 -18 L-10 -41 L-3 -31 L3 -48 L14 -20Z', '#ffdf54');
    path('M-18 -6 L-22 -32 L-10 -20 L-3 -36 L8 -18 L18 -31 L14 -8 L0 -2Z',
      shade(-34, -3, '#fff0a6', '#bd692e', '#802039'), 2.8);
    path('M-13 -8 L0 -14 L14 -10 L6 -5 L-1 5 L-6 -4Z', '#392236', 1.8);
    dot(0, -8, 3.2, 4, '#ff793b');
  });
}

export function paintChampion(ctx: CanvasRenderingContext2D, frozen: boolean, motion: Motion) {
  ctx.save();
  ctx.translate(CHAMPION_SIZE / 2, CHAMPION_SIZE / 2 + 32);
  (frozen ? matriarch : king)(brushes(ctx), motion);
  ctx.restore();
}

export function ensureFrontierBoss(scene: Phaser.Scene, biome: Biome) {
  const frozen = biome === 'tundra', prefix = frozen ? 'matriarch' : 'cinderking';
  if (scene.anims.exists(prefix + '-idle')) return;
  for (const [action, n, fps, repeat] of [
    ['idle', 1, 1, -1], ['move', 12, frozen ? 14 : 19, -1], ['dash', 12, 32, -1],
    ['windup', 6, 6, 0], ['atk', 10, 13, 0],
  ] as const) {
    const frames = Array.from({ length: n }, (_, i) => {
      const key = `${prefix}_${action}${i}`;
      const canvas = document.createElement('canvas'); canvas.width = canvas.height = CHAMPION_SIZE;
      const phase = action === 'windup' ? i * .044 : i / n;
      paintChampion(canvas.getContext('2d')!, frozen, pose(phase, action === 'atk' || action === 'windup'));
      scene.textures.addCanvas(key, canvas);
      return { key };
    });
    scene.anims.create({ key: prefix + '-' + action, frames, frameRate: fps, repeat });
  }
}
