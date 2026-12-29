import { ink, type Brush, type Motion } from './paint';

export function drawOwl({ path, dot, joint, shade, ctx }: Brush, m: Motion) {
  ctx.scale(1, .88);
  const flap = Math.sin(m.cycle), dive = m.hit * 14 - m.wind * 9;
  joint(dive * .42, flap * 4 + dive, .18 * m.hit, () => {
    for (const side of [1, -1]) joint(0, -6, side * flap * .75, () => {
      ctx.scale(side * .87, 1);
      path('M2 6 Q13 -29 36 -24 L61 -29 L55 -15 L63 -18 Q59 -6 47 -3 L54 0 L34 8 L32 15 L17 13 L8 22Z',
        shade(-29, 18, '#ffffed', '#9fcee3', '#485482'), 3);
      path('M8 0 Q25 -27 44 -20 L30 -10 L34 -8 L21 -5 L18 2Z', '#fffef3');
      path('M27 6 L48 -12 L37 -7 L31 1 L46 -3 L35 4 M42 -15 L55 -23 L52 -16Z', '#48517a');
    });
    path('M-18 -3 L-23 13 L-13 12 L-8 29 L0 23 L6 30 L22 16 L17 2Z', shade(-9, 22, '#385578', '#7186a6', '#ffeec5'), 2.6);
    for (const side of [-1, 1]) joint(7 + side * 8, 20, -m.hit, () => {
      path('M-4 -2 L3 -5 L7 3 L5 9 L1 4 L-3 7Z', '#ef9b36', 2);
    });
    joint(6, -9, .12 * flap, () => {
      path('M-25 -24 L-10 -15 Q2 -19 14 -14 L26 -24 L23 -3 Q28 11 14 18 L5 24 L-9 17 L-21 14 L-18 6 L-26 1Z',
        shade(-20, 20, '#fffff5', '#b7d4e2', '#5f81a6'), 3);
      for (const side of [-1, 1]) joint(side * 10, 0, 0, () => {
        ctx.scale(side, 1);
        path('M-11 -4 L10 -12 L7 -6 L13 -5 Q9 14 -3 10 L-8 5Z', ink);
        dot(1, 1, 5.5, 5, '#ffbb48'); dot(-1, 1, 2.5, 4, ink);
        path('M-10 0 L-4 7 L5 12 L-1 14 L-12 9Z', '#fffceb');
      });
      path('M-3 5 L1 1 L7 4 L3 14Z', '#e09727', 2);
    });
  });
}

export function drawImp({ path, shade, joint, ctx }: Brush, m: Motion) {
  ctx.scale(1, .93);
  const step = m.attacking ? 0 : Math.sin(m.cycle), bob = -Math.abs(step) * 5;
  joint(-18, -22, .16 * step, () => {
    path('M8 1 Q-35 8 -31 -18 L-40 -18 L-33 -36 L-20 -16 L-26 -17 Q-23 -3 8 -7Z', '#ad323c', 2.6);
  });
  for (const side of [-1, 1]) joint(-5 + side * 7, -19, -side * step * .78, () => {
    path('M-10 -8 L8 -5 L3 12 L16 16 L16 20 H-7Z', shade(-8, 20, '#b8503e', '#623243', '#30263b'), 3);
  });
  joint(m.hit * 9 - m.wind * 6, bob - 33, .15 * step, () => {
    path('M-24 -17 L7 -23 L20 10 L3 18 L-20 14Z', shade(-23, 17, '#ef7343', '#ab3238', '#39243c'), 3);
    for (const side of [1, -1]) joint(side * 15, -1, side * step * .52 - m.hit * 1.4, () => {
      path('M-9 -5 L-4 18 L11 18 L9 -6Z', '#843744', 3);
      path('M-9 7 L8 5 L17 14 L9 24 L-7 23 L-12 18Z', '#483147', 3);
      path('M-7 10 L1 14 L5 9 L11 17 L4 14 L0 19Z', '#ff8731');
    });
    joint(9, -15, .08 * step, () => {
      path('M-17 -12 Q-27 -22 -11 -36 L-12 -25 L3 -39 L0 -28 Q15 -34 21 -22 L18 -10Z', '#ff6924', 2);
      path('M-7 -11 L-11 -25 L-3 -20 L1 -30 L7 -21 L12 -25 L14 -10Z', '#ffde57');
      path('M-24 -9 Q-6 -21 20 -12 L26 5 L14 19 L-8 18 L-24 9 L-17 1Z', shade(-13, 18, '#fe7639', '#c93935', '#672738'), 3);
      for (const side of [-1, 1]) joint(side * 15, -6, 0, () => {
        ctx.scale(side, 1);
        path('M-2 1 Q11 -7 11 -20 Q25 -5 7 8Z', '#443147', 2.6);
        path('M10 -12 L11 -20 L16 -10Z', '#ffd678');
      });
      path('M-15 -4 L7 2 L21 -5 L19 7 L7 10 L-8 7Z', ink);
      path('M-8 1 L4 4 L-1 7Z M11 5 L19 0 L16 6Z M-4 11 L1 12 L-1 18Z M12 12 L16 11 L14 17Z', '#fff188');
    });
  });
}
