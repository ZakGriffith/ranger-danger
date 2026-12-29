import type Phaser from 'phaser';
import { STRIKES, type FrontierStrikeState } from '../../../state/FrontierStrikeState';

export function paintStrike(g: Phaser.GameObjects.Graphics, strike: FrontierStrikeState) {
  const { kind, progress: p, x, y } = strike;
  const { radius: r, color } = STRIKES[kind];
  g.clear().setPosition(x, y);
  if (strike.phase === 'rest') return;
  if (strike.phase === 'warning') {
    g.fillStyle(0x371832, .22).fillCircle(0, 0, r);
    g.lineStyle(6, 0x2b142a, .9).strokeCircle(0, 0, r);
    g.lineStyle(2, color).strokeCircle(0, 0, r);
    g.lineStyle(3, 0xfff5da).strokeCircle(0, 0, r * (1 - p));
    for (let i = 0; i < 4; i++) {
      const dx = Math.cos(i * Math.PI / 2), dy = Math.sin(i * Math.PI / 2);
      g.lineStyle(6, 0x2b142a).lineBetween(dx * (r - 7), dy * (r - 7), dx * (r + 7), dy * (r + 7));
      g.lineStyle(3, color).lineBetween(dx * (r - 7), dy * (r - 7), dx * (r + 7), dy * (r + 7));
    }
    if (kind === 'ice') {
      const tip = -100 * (1 - p);
      g.fillStyle(0x23538f, .95).fillTriangle(-9, tip - 35, 9, tip - 35, 0, tip);
      g.fillStyle(0xe4ffff).fillTriangle(-6, tip - 33, 2, tip - 33, 0, tip - 7);
    }
    return;
  }
  g.lineStyle(4, color, 1 - p).strokeCircle(0, 0, r * (.65 + .35 * p));
  for (let i = 0; i < 16; i++) {
    const a = i * 2.4, u = Math.cos(a) * r * p, v = Math.sin(a) * r * p * .54;
    const lift = (20 + i % 5 * 9) * Math.sin(p * Math.PI);
    g.fillStyle(i % 2 ? color : 0xffefa3, 1 - p);
    if (kind === 'spores') g.fillCircle(u, v - lift * .45, 4 + i % 7);
    else g.fillTriangle(u - 6, v, u + 6, v, u + u * .24, v - lift);
  }
}
