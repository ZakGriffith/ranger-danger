import type Phaser from 'phaser';
import type { GameScene } from '../scenes/GameScene';
import { TempleHazardState, TEMPLE_HAZARDS } from '../state/TempleHazardState';
import { TEMPLE_DART_KEY, templeDartLauncherKey } from '../assets/art/desertTemple/textures';

type Launcher = { x: number; y: number; direction: number; state: TempleHazardState; cycle: number; nextShot: number;
  image: Phaser.GameObjects.Image; warning: Phaser.GameObjects.Graphics };
type Dart = { x: number; y: number; angle: number; firedAt: number; travelled: number; image: Phaser.GameObjects.Image };

export function templeDartHits(x0: number, y0: number, x1: number, y1: number, px: number, py: number, radius: number) {
  const dx = x1 - x0, dy = y1 - y0, lengthSq = dx * dx + dy * dy;
  const t = lengthSq === 0 ? 0 : Math.max(0, Math.min(1, ((px - x0) * dx + (py - y0) * dy) / lengthSq));
  return Math.hypot(px - x0 - dx * t, py - y0 - dy * t) <= radius + 2.5;
}

export function templeDartAdvance(x: number, y: number, angle: number, from: number, to: number, solid: (x: number, y: number) => boolean) {
  const steps = Math.max(1, Math.ceil((to - from) / 3));
  let distance = from;
  for (let step = 1; step <= steps; step++) {
    const next = from + (to - from) * step / steps;
    if (solid(x + Math.cos(angle) * next, y + Math.sin(angle) * next)) return { distance, blocked: true };
    distance = next;
  }
  return { distance, blocked: false };
}

export class TempleDartSystem {
  private launchers: Launcher[] = [];
  private darts: Dart[] = [];
  constructor(private scene: GameScene) {}

  addLauncher(x: number, y: number, direction: number, delay: number, image: Phaser.GameObjects.Image) {
    this.launchers.push({ x, y, direction, image, state: new TempleHazardState('dart', delay), cycle: -1, nextShot: 0,
      warning: this.scene.add.graphics().setDepth(3) });
  }

  update(time: number, delta: number) {
    const scene = this.scene, config = TEMPLE_HAZARDS.dart, view = scene.cameras.main.worldView;
    const solid = (x: number, y: number) => scene.pathing.bodyLineBlocked(x, y, x, y, 2.5, 2.5);
    for (const launcher of this.launchers) {
      const g = launcher.warning.clear();
      if (!launcher.image.active) continue;
      const visible = launcher.x >= view.left - config.reach && launcher.x <= view.right + config.reach
        && launcher.y >= view.top - config.reach && launcher.y <= view.bottom + config.reach;
      if (visible) launcher.state.reveal(time);
      const sample = launcher.state.sample(time), angle = launcher.direction * Math.PI / 2;
      const key = templeDartLauncherKey(launcher.direction, sample.phase);
      if (launcher.image.texture.key !== key) launcher.image.setTexture(key);
      const x = launcher.x + Math.cos(angle) * 24, y = launcher.y + Math.sin(angle) * 24;
      if (visible && sample.phase === 'warning') {
        const end = templeDartAdvance(x, y, angle, 0, config.reach, solid).distance;
        const pulse = .65 + Math.sin(time * .009) * .12;
        g.lineStyle(2, 0x925238, pulse);
        for (let distance = 0; distance < end; distance += 16) {
          const stop = Math.min(distance + 8, end);
          g.lineBetween(x + Math.cos(angle) * distance, y + Math.sin(angle) * distance,
            x + Math.cos(angle) * stop, y + Math.sin(angle) * stop);
          if (distance % 48 === 0) {
            const tx = x + Math.cos(angle) * stop, ty = y + Math.sin(angle) * stop;
            for (const side of [-1, 1]) g.lineBetween(tx - Math.cos(angle) * 5 + Math.sin(angle) * side * 3,
              ty - Math.sin(angle) * 5 - Math.cos(angle) * side * 3, tx, ty);
          }
        }
      }
      if (sample.phase !== 'active') continue;
      if (sample.cycle !== launcher.cycle) { launcher.cycle = sample.cycle; launcher.nextShot = 0; }
      while (launcher.nextShot < config.count && sample.elapsed >= launcher.nextShot * config.shotInterval) {
        const firedAt = time - sample.elapsed + launcher.nextShot * config.shotInterval;
        launcher.nextShot++;
        // Consume off-screen or missed shots rather than firing an accumulated burst on arrival.
        if (!visible || firedAt < time - delta - .01) continue;
        const image = scene.add.image(x, y, TEMPLE_DART_KEY).setDisplaySize(26, 10).setOrigin(33 / 40, .5).setRotation(angle);
        this.darts.push({ x, y, angle, firedAt, travelled: 0, image });
      }
    }
    let damage = 0;
    const body = scene.player.body as Phaser.Physics.Arcade.Body;
    for (let i = this.darts.length - 1; i >= 0; i--) {
      const dart = this.darts[i], distance = Math.min(config.reach, (time - dart.firedAt) * config.speed / 1000);
      const next = templeDartAdvance(dart.x, dart.y, dart.angle, dart.travelled, distance, solid);
      const x0 = dart.x + Math.cos(dart.angle) * dart.travelled, y0 = dart.y + Math.sin(dart.angle) * dart.travelled;
      const x1 = dart.x + Math.cos(dart.angle) * next.distance, y1 = dart.y + Math.sin(dart.angle) * next.distance;
      const hit = templeDartHits(x0, y0, x1, y1, body.center.x, body.center.y, body.width / 2);
      if (hit) damage = config.damage;
      if (hit || next.blocked || distance >= config.reach) { dart.image.destroy(); this.darts.splice(i, 1); }
      else { dart.travelled = next.distance; dart.image.setPosition(x1, y1).setDepth(100 + y1 * .1 + 4); }
    }
    return damage;
  }
}
