import type Phaser from 'phaser';

type Point = { x: number; y: number };
type Graphics = Phaser.GameObjects.Graphics;

export function drawCharge(g: Graphics, source: Point, target: Point, t: number) {
  g.fillStyle(0xff482e, .24).fillCircle(source.x, source.y, 9 + t * 8);
  g.fillStyle(0xfff5c0, .9).fillCircle(source.x, source.y, 1 + 4 * t);
  g.lineStyle(1.3, 0xffcf80, .8).strokeCircle(target.x, target.y, 18 - 12 * t);
  g.lineStyle(1, 0xff7142, .45).lineBetween(source.x, source.y, target.x, target.y);
}

export function drawArc(g: Graphics, source: Point, target: Point, electric: boolean) {
  const points: Point[] = [source];
  const color = electric ? 0x34bfff : 0xff422b;
  const glow = electric ? 0x1866ed : 0xff751d;
  if (electric) {
    const dx = target.x - source.x, dy = target.y - source.y;
    const n = Math.max(2, Math.ceil(Math.hypot(dx, dy) / 13));
    for (let i = 1; i < n; i++) {
      const bend = (Math.random() - .5) / n;
      points.push({ x: source.x + dx * i / n - dy * bend, y: source.y + dy * i / n + dx * bend });
    }
  }
  points.push(target);
  g.lineStyle(electric ? 6 : 12, glow, .3).strokePoints(points);
  g.lineStyle(electric ? 3 : 6, color, .98).strokePoints(points);
  g.lineStyle(electric ? 1.2 : 2.5, electric ? 0xedffff : 0xfffacb).strokePoints(points);
  g.fillStyle(color, .5).fillCircle(target.x, target.y, electric ? 5 : 10);
  g.fillStyle(0xfffcef, .95).fillCircle(target.x, target.y, electric ? 2 : 5);
}
