import { ink, type Brush } from '../chapterEnemies/paint';

function cap(b: Brush, x: number, y: number, scale: number, angle: number, blue: boolean) {
  const { ctx, joint, path, shade, dot } = b;
  joint(x, y, angle, () => {
    ctx.scale(scale, scale);
    path('M-16 0 Q-1 -22 -12 -41 L10 -44 Q7 -12 18 -3 L9 -5 L6 1 L-3 -4 Z',
      shade(-43, 0, '#925988', '#d5a983', '#6d465d'), 2.6);
    path('M-1 -23 Q0 -14 -8 -5 L-1 -9 L1 -4 L4 -11 Z', '#ffdf9a');
    path('M-33 -43 Q-28 -20 1 -26 Q23 -24 31 -41 Z', '#723956', 2);
    for (let i = -3; i <= 3; i++) path(`M${i * 8} -40 l${-i * 4} 10`, null, 2, '#f7a48d');
    path('M-34 -40 Q-31 -58 -16 -67 Q-9 -77 1 -73 Q19 -76 34 -44 Q34 -35 20 -38 L13 -40 Q0 -35 -10 -38 Q-31 -30 -34 -40Z',
      blue ? shade(-73, -32, '#b59ad8', '#6659a6', '#372947') : shade(-73, -32, '#f79691', '#b14474', '#552946'), 3);
    path('M-30 -42 Q-15 -69 -5 -67 L-14 -58 L-9 -56 L-20 -51 L-20 -45Z', '#ffd3ab88');
    path('M-32 -40 Q-22 -36 -12 -42 Q-5 -38 10 -42 L20 -40 L29 -42 L23 -36 L11 -39 Q1 -34 -11 -37 Q-26 -30 -32 -40Z', '#ffc891', 1.5);
    for (const [u, v, r] of [[-12, -60, 5], [4, -67, 3], [17, -52, 4], [-4, -49, 3], [25, -46, 2]]) {
      dot(u, v, r + 1, r * .81, ink); dot(u, v - 1, r, r * .75, '#f1df9a');
    }
  });
}

export function mushrooms(b: Brush, v: number) {
  cap(b, -10, -13, .88 + v * .05, -.12, v % 2 === 0);
  cap(b, 12, -5, .61, .28, v % 2 !== 0);
  cap(b, -17, -1, .39, -.36, false);
}

export function gnarled(b: Brush, v: number, willow: boolean) {
  const { path, shade, joint, dot, ctx } = b;
  if (willow) {
    path('M-16 -9 Q-3 -34 -18 -51 L-37 -56 L-45 -73 L-33 -64 L-32 -80 L-27 -61 L-14 -62 L-22 -81 L-19 -96 L-12 -79 L1 -70 L6 -92 L16 -103 L13 -80 L6 -61 L24 -70 L35 -90 L34 -73 L43 -78 L32 -60 L11 -47 L9 -33 L22 -43 L35 -42 L19 -36 L9 -23 L16 -9Z',
      shade(-79, -5, '#67505e', '#44344b', '#302338'), 3);
    path('M-13 -47 L-3 -39 L0 -51 L-6 -73 L2 -62 L-3 -37 L-3 -26 L-10 -38 M8 -50 L21 -61 L16 -54Z', '#957065');
    path('M-10 -28 Q-6 -50 1 -43 Q8 -30 -1 -22Z', ink, 1.6);
    dot(-3, -35, 3, 6, '#d8e582', .28);
    cap(b, 11, -44, .34, .44, true);
  }
  for (let i = 0; i < 5; i++) joint(0, -4 - i % 2 * 4, -.09 * i, () => {
    ctx.scale(i % 2 ? 1 : -1, i === 1 ? 1.28 : .77);
    ctx.translate(i * 2, -i * 4);
    path('M-11 3 Q2 -32 20 -14 C39 -2 28 -25 39 -20 Q47 -13 39 -7 L34 -9 Q43 -21 35 -13 C32 8 14 -9 12 -8 L-3 3Z',
      shade(-20, 1, '#956277', '#633e55', '#302336'), 2.3);
    path('M2 -9 Q9 -23 23 -10 L10 -14Z', '#d68388');
  });
  for (let i = 0; i < 6; i++) {
    const x = (i % 3) * 10 - 18 + v;
    dot(x, -14 - i * 2, 5, 5, '#34283a'); dot(x, -15 - i * 2, 3, 3, i % 2 ? '#c9de68' : '#aa69bd');
  }
}

export function nest(b: Brush, v: number) {
  const { path, shade, joint, dot } = b;
  gnarled(b, v, false);
  joint(0, -6, 0, () => {
    path('M-37 -6 Q-40 -24 -31 -36 Q-33 -50 -17 -55 L-7 -72 L4 -65 L16 -69 L20 -53 Q38 -42 31 -31 L41 -14 L27 -3 L3 1Z',
      shade(-65, -5, '#b085ab', '#744168', '#443349'), 3);
    path('M-27 -6 Q-38 -30 -15 -52 L-10 -43 Q-25 -27 -17 -18 L-21 -13 M6 -62 Q37 -33 23 -18 L15 -25 L20 -42Z', '#da8094');
    for (const [x, y, r] of [[-7, -30, 13], [9, -48, 9], [18, -22, 8], [-21, -43, 6], [-25, -14, 6]]) {
      dot(x, y, r + 3, r * 1.2, '#c36b85'); dot(x, y, r, r, ink); dot(x + 1, y + 2, r * .68, r * .68, '#7f9a43');
      dot(x - 1, y, r * .42, r * .4, '#eeff79');
    }
    path('M-43 1 Q-29 -5 -30 -21 Q-21 -13 -22 -6 Q-10 -5 -8 -15 L2 -3 L24 -8 L35 -21 L34 -6 L43 2 L11 -2 L3 4 L-14 2 L-25 -1Z', '#633954', 2.5);
  });
}

export function tree(b: Brush, deadPalm: boolean, v: number) {
  const { path, shade, ctx, joint } = b;
  ctx.scale(1, .88 + .04 * v);
  path('M-27 1 L-9 -9 Q5 -29 -7 -54 L-27 -65 L-34 -83 L-21 -72 L-12 -72 L-19 -96 L-8 -93 L-2 -77 L4 -65 L16 -72 L27 -91 L26 -76 L39 -83 L29 -66 L11 -54 L8 -30 L19 -37 L24 -54 L27 -40 L34 -44 L23 -29 L8 -20 L16 -9 L28 -5 L8 -6 L14 3 L-4 -3 Z',
    shade(-91, 0, deadPalm ? '#a4774c' : '#62505a', '#573e40', '#302536'), 2.6);
  path('M-6 -6 Q9 -41 -4 -60 L4 -53 L2 -27 L6 -15Z M-13 -73 L-9 -67 L-25 -72Z', deadPalm ? '#e7ac63' : '#fc773c');
  if (deadPalm) {
    for (let i = 0; i < 6; i++)joint(-12, -90, i * .92, () => {
      path('M-3 3 Q14 -18 37 7 L23 2 L24 10 L12 3 L12 10Z', i % 2 ? '#a67b4b' : '#727346', 2);
    });
    cap(b, 4, -2, .46, .16, false);
  } else {
    for (let i = 0; i < 3; i++)joint(i * 12 - 12, -4, -.33 + i * .3, () => {
      path('M-5 0 L-10 -17 L-3 -10 L1 -24 L8 -5 L4 0Z', '#d14a31', 1.7);
      path('M-2 -2 L1 -12 L5 -4Z', '#ffcf51');
    });
  }
}
