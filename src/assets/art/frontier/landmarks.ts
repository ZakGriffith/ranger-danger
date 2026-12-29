import { brushes, type Brush, ink } from '../chapterEnemies/paint';
import { type Landmark, FOOTPRINT } from '../../../terrain/frontier/layout';
import { mushrooms, gnarled, nest, tree } from './grove';

function shards(b: Brush, ice: boolean, v: number, large: boolean) {
  const { ctx, path, joint, shade } = b;
  for (const i of [-1, 1, 0]) joint(i * 17, -11 + Math.abs(i) * 7, .32 * i + (v - 1.5) * .08, () => {
    const height = large ? (i === 0 ? 1.32 : .83) : i === 0 ? .92 + v * .05 : .5 + v * .07;
    ctx.scale(i === 0 ? 1 : .77, height);
    path('M-15 -4 L-18 -51 L-7 -76 L9 -63 L18 -48 L13 -1 L-1 5Z',
      ice ? shade(-75, 0, '#e8ffff', '#54d6ed', '#4470ad') : shade(-73, 0, '#836273', '#453349', '#211c2d'), 3);
    path('M-7 -75 L-3 -55 L-8 -5 L-16 -51Z', ice ? '#baffff' : '#a27673');
    path('M-2 -55 L10 -64 L17 -47 L12 -3 L5 -2Z', ice ? '#2d86b3' : '#322439');
    path('M-3 -55 L-7 -75 L9 -63Z', ice ? '#fff' : '#d38a66');
    path('M-11 -26 L-3 -50 L9 -55 L-4 -31Z', ice ? '#ffffff88' : '#704456');
    if (!ice) {
      path('M-15 -4 L-6 -24 L-8 -33 L7 -45 L-1 -29 L4 -17 L-4 -9 L-2 1Z', '#ed4a2e');
      path('M-9 -2 L-2 -23 L1 -17 L-6 -5Z', '#ffca4e');
    }
  });
}

function ridge(b: Brush, ice: boolean, v: number, wide: boolean) {
  const { joint, ctx, path, shade } = b;
  for (const i of [0, -1, 1]) joint(i * (wide ? 25 : 16), i === 0 ? -12 : -4, .14 * i, () => {
    ctx.scale(wide ? 1 : .78, i === 0 ? 1.1 + v * .1 : .6);
    path('M-23 -5 L-20 -30 L-9 -44 L7 -46 L20 -37 L24 -9 L17 1 L-9 4Z',
      ice ? shade(-44, 3, '#a4d2e1', '#6084a4', '#344263') : shade(-46, 0, '#957067', '#533f50', '#251f30'), 2.8);
    path('M7 -43 L19 -35 L23 -11 L12 -3 L1 -10 L8 -14 L2 -28Z', ice ? '#435b80' : '#342639');
    path('M-23 -8 L-16 -27 L-2 -37 L-11 -14Z', ice ? '#aed4db' : '#a26755');
    if (ice) {
      path('M-24 -25 Q-22 -41 -12 -45 Q-4 -57 13 -44 L22 -38 L20 -23 L13 -29 L7 -14 L3 -28 L-11 -23 L-15 -16 L-18 -24Z', '#d6f1f5', 1.8);
      path('M-19 -32 Q-12 -49 3 -46 L17 -39 L4 -38 L-7 -31Z', '#fffefa');
    } else path('M-20 -29 L-9 -44 L7 -46 L20 -37 L8 -39 L-4 -32Z', '#ad7662', 1.6);
  });
}

function fir(b: Brush, v: number) {
  const { path, shade, joint, ctx } = b;
  path('M-9 0 L-6 -41 L6 -41 L10 1Z', '#654357', 2.6);
  for (let i = 0; i < 3; i++)joint((v - 1.5) * i, -11 - i * 23, 0, () => {
    ctx.scale(1 - .18 * i, 1 - .10 * i);
    path('M-36 0 L-20 -21 L-22 -28 L0 -56 L21 -25 L18 -20 L36 -4 L23 -5 L26 4 L5 0 L-5 7 L-21 1Z',
      shade(-40, 4, '#72aca3', '#31656a', '#1e3956'), 2.7);
    path('M-33 -6 L-20 -22 L-21 -28 L-1 -57 Q10 -45 13 -33 L28 -14 L17 -19 L19 -10 L4 -17 L-6 -7 L-8 -15 L-21 -8 L-20 -14Z', '#b0dbe9', 1.8);
    path('M-24 -16 L-13 -35 L-2 -54 L9 -32 L-1 -35 L-5 -21 L-10 -27Z', '#fff');
  });
}

function ruin(b: Brush, kind: Landmark, v: number) {
  const { path, ctx, joint, dot, shade } = b;
  const frost = kind !== 'keep', light = frost ? '#bcf8ff' : '#f2a654', main = frost ? '#61819a' : '#54425a';
  if (kind === 'cairn') {
    path('M-21 -2 L-16 -68 L-6 -89 L13 -82 L19 -56 L22 -5Z', shade(-88, 0, '#c8dce8', '#667c95', '#465277'), 3);
    path('M-17 -61 L-6 -87 L11 -81 L-7 -68 L-13 -12Z', '#edfcff');
    path('M1 -20 V-63 L-9 -49 L9 -41 L1 -33 M-8 -26 L10 -56', null, 3, light);
    ridgeSmall(b, true); return;
  }
  path('M-43 0 V-59 L-24 -68 L-13 -63 L0 -84 L14 -62 L39 -62 L45 -4 L16 0 L12 -30 Q0 -51 -13 -30 L-18 0Z',
    shade(-80, 0, frost ? '#b3dae6' : '#84617a', main, '#29263e'), 3);
  path('M-19 -2 L-15 -35 L-1 -50 L17 -32 L20 -3Z', ink, 2);
  path('M-9 -2 L-6 -29 L0 -39 L8 -27 L10 -2Z', frost ? '#3f89ab' : '#ba3829');
  path('M-5 -1 L-1 -24 L4 -11 L5 0Z', light);
  for (const side of [-1, 1]) joint(side * 32, 0, 0, () => {
    ctx.scale(side, 1);
    path('M-11 0 L-9 -71 L10 -71 L14 -2Z', main, 2.6);
    for (let j = 0; j < 4; j++)path(`M-10 ${-6 - j * 16} h21`, null, 2, ink);
    path('M-12 -61 L-15 -77 L-10 -84 L-6 -75 H5 L11 -92 L16 -66 L10 -60Z', main, 2.5);
    path('M-12 -64 H12 L10 -60 H-11Z', light);
    if (!frost) path('M-8 -56 L7 -56 L9 -18 L1 -26 L-2 -14 L-7 -23Z', '#af3642', 1.8);
    else path('M-17 -72 L-9 -85 L3 -81 L11 -93 L17 -71 L9 -75 L4 -58 L0 -71Z', '#c6faff', 1.6);
    path('M-1 -50 L5 -41 L-1 -34 L-6 -42Z', light, 1.3);
  });
  path('M-13 -57 L0 -78 L14 -57 L0 -43Z', ink, 2);
  dot(0, -59, 6, 9, light);
  if (frost || v === 0) path('M-21 -62 L-10 -71 L-1 -88 L12 -72 L1 -79 L-8 -64Z', light);
}

function ridgeSmall({ path }: Brush, ice: boolean) {
  path('M-33 0 L-31 -12 L-16 -18 L-5 -8 L11 -9 L20 -21 L30 -17 L36 0 L8 4 L-7 1Z', ice ? '#659abb' : '#483345', 2.5);
  if (ice) path('M-33 -7 L-23 -20 L-13 -17 L-3 -7 L-16 -11 L-21 -6 L-24 -9 M12 -9 L20 -22 L31 -17 L34 -8 L24 -12 L20 -6Z', '#dfedf0');
}

function jaw({ path, shade, joint, ctx }: Brush) {
  for (const side of [-1, 1]) joint(0, 0, 0, () => {
    ctx.scale(side, 1);
    path('M15 -28 Q54 -38 44 -75 Q42 -49 11 -52Z', '#d0a276', 3);
    path('M19 -39 Q36 -42 41 -54 L41 -45 L34 -39Z', '#fff4c4');
  });
  path('M-30 -17 L-34 -44 L-18 -59 L-14 -69 L-5 -61 L6 -71 L15 -61 L25 -65 L33 -42 L27 -19 L17 -17 L13 1 L5 -5 L0 1 L-10 -4 L-18 -1 L-17 -15Z',
    shade(-70, 0, '#ffe5a5', '#ce9c79', '#7d5056'), 3);
  path('M-30 -46 L-6 -35 L-16 -21 L-26 -25Z M30 -45 L5 -35 L16 -23 L26 -27Z M-9 -10 L-2 -25 L-2 -9Z M4 -23 L11 -11 L4 -10Z', ink);
  path('M-25 -38 L-14 -33 L-20 -30Z M15 -34 L25 -38 L20 -30Z', '#ff712f');
  path('M-14 -58 L-10 -45 L-3 -39 L-9 -30 M10 -59 L2 -50 L10 -45', null, 1.8, ink);
}

export const FEET = 132;
export function landmarkCanvas(kind: Landmark, v: number, scale = 2) {
  const canvas = document.createElement('canvas');
  canvas.width = 140 * scale; canvas.height = 150 * scale;
  const c = canvas.getContext('2d')!;
  c.scale(scale, scale); c.translate(70, FEET);
  const b = brushes(c);
  const w = FOOTPRINT[kind][0] * 16;
  b.dot(3, -4, w + 6, 11, '#17152970'); b.dot(0, -3, w - 1, 6, '#17152977');
  if (v % 2) c.scale(-1, 1);
  switch (kind) {
    case 'palm': case 'char': tree(b, kind === 'palm', v); break;
    case 'cap': mushrooms(b, v); break;
    case 'roots': case 'willow': gnarled(b, v, kind === 'willow'); break;
    case 'hive': nest(b, v); break;
    case 'ice': case 'spire': shards(b, kind === 'ice', v, kind === 'spire'); break;
    case 'ridge': case 'basalt': ridge(b, kind === 'ridge', v, kind === 'ridge'); break;
    case 'fir': fir(b, v); break;
    case 'skull': jaw(b); break;
    case 'shrine': case 'cairn': case 'keep': ruin(b, kind, v); break;
  }
  return canvas;
}
