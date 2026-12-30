import { GROUND_ASPECT } from '../../../state/groundImpact';
import type Phaser from 'phaser';
import { paintCountdownRing } from '../impactWarning';
import { paintFrost, paintFrostWave } from './frost';
import { STRIKES, type FrontierStrikeState } from '../../../state/FrontierStrikeState';

export function paintStrike(g: Phaser.GameObjects.Graphics, ground: Phaser.GameObjects.Graphics, strike: FrontierStrikeState) {
  const { kind, progress: p, x, y } = strike;
  const { radius: r, color } = STRIKES[kind];
  g.clear().setPosition(x, y);
  ground.clear().setPosition(x, y);
  if (strike.phase === 'rest' || strike.phase === 'cracking') return;
  if (kind === 'wave') return paintFrostWave(g, strike);
  paintFrost(ground, strike);
  if (strike.phase === 'warning') {
    ground.fillStyle(0x371832, .18).fillEllipse(0, 0, r * 2, r * 2 * GROUND_ASPECT);
    g.lineStyle(6, 0x2b142a, .9).strokeEllipse(0, 0, 2 * r, 2 * r * GROUND_ASPECT);
    g.lineStyle(2, color).strokeEllipse(0, 0, 2 * r, 2 * r * GROUND_ASPECT);
    paintCountdownRing(g, 0, 0, r, p);
    for (let i = 0; i < 4; i++) {
      const dx = Math.cos(i * Math.PI / 2), dy = Math.sin(i * Math.PI / 2);
      const edge = i % 2 ? r * GROUND_ASPECT : r;
      g.lineStyle(6, 0x2b142a).lineBetween(dx * (edge - 7), dy * (edge - 7), dx * (edge + 7), dy * (edge + 7));
      g.lineStyle(3, color).lineBetween(dx * (edge - 7), dy * (edge - 7), dx * (edge + 7), dy * (edge + 7));
    }
    return;
  }
  const width = 2 * r * (.65 + .35 * p);
  g.lineStyle(3, color, 1 - p).strokeEllipse(0, 0, width, width * GROUND_ASPECT);
  const frost = kind !== 'fire' && kind !== 'spores';
  for (let i = 0; i < 16; i++) {
    const a = i * 2.4, u = Math.cos(a) * r * p, v = Math.sin(a) * r * p * .54;
    const lift = (20 + i % 5 * 9) * Math.sin(p * Math.PI);
    g.fillStyle(i % 2 ? color : frost ? 0xf1ffff : 0xffefa3, 1 - p);
    if (kind === 'spores') g.fillCircle(u, v - lift * .45, 4 + i % 7);
    else if (frost) g.fillTriangle(u - 2, v - lift, u + 3, v - lift, u + 1, v - lift - 6);
    else g.fillTriangle(u - 6, v, u + 6, v, u + u * .24, v - lift);
  }
}
