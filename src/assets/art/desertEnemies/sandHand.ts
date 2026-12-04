import type Phaser from 'phaser';

type TrailPoint = { x: number; y: number; distance: number };

export function drawSandTrail(g: Phaser.GameObjects.Graphics, segments: TrailPoint[], tip: TrailPoint, angle: number) {
  const points = segments.map((point, index) => {
    const prev = segments[Math.max(0, index - 1)], next = segments[index + 1] ?? tip;
    const direction = next === prev || (next.x === prev.x && next.y === prev.y)
      ? angle : Math.atan2(next.y - prev.y, next.x - prev.x);
    const sway = Math.sin(point.distance * .43) * 3.2 + Math.sin(point.distance * .17) * 1.2;
    return { x: point.x - Math.sin(direction) * sway, y: point.y + Math.cos(direction) * sway, distance: point.distance };
  });
  points.push(tip);
  for (let i = 1; i < points.length; i++) {
    const from = points[i - 1], to = points[i];
    const opacity = Math.max(0, 1 - (tip.distance - to.distance) / 105);
    g.lineStyle(12, 0x619783, opacity * .34).lineBetween(from.x, from.y, to.x, to.y);
    if (i % 3 === 1) {
      const side = i % 2 ? 1 : -1;
      const dx = to.x - from.x, dy = to.y - from.y;
      const length = Math.hypot(dx, dy);
      if (length > .1) {
        const x = from.x - side * dy / length * 6, y = from.y + side * dx / length * 6;
        g.lineStyle(1.2, 0x73563c, opacity * .8).lineBetween(to.x, to.y, x, y)
          .lineBetween(x, y, x - dx * .6, y - dy * .6);
      }
    }
  }
  for (const [width, color] of [[4, 0x504336], [1.9, 0xa2e4c6]]) {
    for (let i = 1; i < points.length; i++) {
      const from = points[i - 1], to = points[i];
      const opacity = Math.max(0, 1 - (tip.distance - to.distance) / 105);
      g.lineStyle(width, color, opacity).lineBetween(from.x, from.y, to.x, to.y);
    }
  }
  g.fillStyle(0xb7f1d7, .95).fillEllipse(tip.x, tip.y, 7, 4.5);
}

export function drawSandHand(g: Phaser.GameObjects.Graphics, x: number, y: number, age: number) {
  const rise = Math.min(1, age * 5), fade = 1 - age;
  g.lineStyle(2, 0x84d5b9, fade).strokeEllipse(x, y, 25 + age * 23, 14 + age * 11);
  g.fillStyle(0x5f4634, fade * .9).fillEllipse(x, y, 28, 14);
  g.fillStyle(0xc89557, fade).fillEllipse(x - 2, y - 2, 23, 10);
  for (const [offset, height, hook] of [[-13, 19, -3], [-6, 34, 3], [1, 40, 5], [8, 33, 5], [14, 23, 3]]) {
    const tipX = x + offset, tipY = y - height * rise;
    for (const [width, color] of [[6, 0x344d48], [3.5, 0x83c5a8], [1.15, 0xe7e9b3]]) {
      g.lineStyle(width, color, fade);
      g.lineBetween(x + offset * .38, y - 12 * rise, tipX, tipY);
      g.lineBetween(tipX, tipY, tipX + hook, tipY + 7 * rise);
    }
  }
  g.fillStyle(0x405e52, fade).fillEllipse(x, y - 11 * rise, 18, 17 * rise);
  g.fillStyle(0xa8d4ab, fade).fillEllipse(x - 2, y - 13 * rise, 12, 12 * rise);
  for (let i = 0; i < 9; i++) {
    const angle = i * 2.4, radius = 8 + age * 25;
    g.fillStyle(i % 2 ? 0xffd391 : 0xca9861, fade)
      .fillCircle(x + Math.cos(angle) * radius, y + Math.sin(angle) * radius * .55 - 14 * Math.sin(age * Math.PI), 1.5 + i % 3 * .4);
  }
}
