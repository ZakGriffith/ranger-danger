import type Phaser from 'phaser';
import type { Enemy } from '../entities/Enemy';
import type { GameScene } from '../scenes/GameScene';
import { TempleHazardState, TEMPLE_HAZARDS } from '../state/TempleHazardState';
import { TEMPLE_ROTOR_LIFT, TEMPLE_ROTOR_MOUTH, templeRotorKey } from '../assets/art/desertTemple/rotor';

type Emitter = { x: number; y: number; angle: number; direction: number; state: TempleHazardState;
  image: Phaser.GameObjects.Image; graphics: Phaser.GameObjects.Graphics;
  hits: WeakMap<object, number> };
type Rect = { left: number; right: number; top: number; bottom: number };

// Keep the final heading visible before the active phase turns the beam off.
const SWEEP_FRACTION = (TEMPLE_HAZARDS.beam.active - 50) / TEMPLE_HAZARDS.beam.active;
const FULL_TURN = Math.PI * 2;
function sweepAngle(emitter: Emitter, progress: number) {
  return emitter.angle + Math.min(1, progress / SWEEP_FRACTION) * FULL_TURN * emitter.direction;
}

export function templeBeamReach(x: number, y: number, angle: number, solid: (x: number, y: number) => boolean) {
  const reach = TEMPLE_HAZARDS.beam.reach;
  for (let distance = 24; distance <= reach; distance += 3) {
    if (solid(x + Math.cos(angle) * distance, y + Math.sin(angle) * distance)) return distance - 3;
  }
  return reach;
}

export function templeBeamRectHit(x: number, y: number, angle: number, length: number, body: Rect) {
  const width = TEMPLE_HAZARDS.beam.width;
  let enter = 0, exit = 1;
  for (const [p, d, lo, hi] of [[x, Math.cos(angle) * length, body.left - width, body.right + width],
    [y, Math.sin(angle) * length, body.top - width, body.bottom + width]]) {
    if (Math.abs(d) < 1e-10) { if (p < lo || p > hi) return false; }
    else { const a = (lo - p) / d, b = (hi - p) / d; enter = Math.max(enter, Math.min(a, b)); exit = Math.min(exit, Math.max(a, b)); }
  }
  return enter <= exit;
}

export class TempleBeamSystem {
  private emitters: Emitter[] = [];
  constructor(private scene: GameScene) {}

  addEmitter(x: number, y: number, angle: number, direction: number, delay: number, image: Phaser.GameObjects.Image) {
    this.emitters.push({ x, y, angle, direction, image, state: new TempleHazardState('beam', delay), hits: new WeakMap(),
      graphics: this.scene.add.graphics().setDepth(3) });
  }

  update(time: number, delta: number) {
    const scene = this.scene, config = TEMPLE_HAZARDS.beam, view = scene.cameras.main.worldView;
    const enemies = [...scene.enemies.getChildren()] as Enemy[];
    const bosses = new Set([scene.bossState.boss, scene.bossState.midBoss]);
    let playerDamage = 0;
    for (const emitter of this.emitters) {
      emitter.graphics.clear();
      if (!emitter.image.active) continue;
      const visible = emitter.x >= view.left - config.reach && emitter.x <= view.right + config.reach
        && emitter.y >= view.top - config.reach && emitter.y <= view.bottom + config.reach;
      if (visible) emitter.state.reveal(time);
      const sample = emitter.state.sample(time);
      const reach = (angle: number) => templeBeamReach(emitter.x, emitter.y, angle,
        (x, y) => scene.pathing.bodyLineBlocked(x, y, x, y, 0, 0));
      if (visible) this.draw(emitter, sample, reach);
      for (const window of emitter.state.activeWindows(time - delta, time)) {
        const start = sweepAngle(emitter, window.from);
        const arc = sweepAngle(emitter, window.to) - start;
        // Sample the swept area at three-pixel tip intervals so slow frames cannot skip targets.
        const steps = Math.max(1, Math.ceil(Math.abs(arc) * config.reach / 3));
        const rays = Array.from({ length: steps + 1 }, (_, index) => ({
          angle: start + arc * index / steps,
          length: undefined as number | undefined,
        }));
        const hit = (target: object, body: Rect) => {
          if (emitter.hits.get(target) === window.cycle) return false;
          for (const ray of rays) {
            if (!templeBeamRectHit(emitter.x, emitter.y, ray.angle, config.reach, body)) continue;
            ray.length ??= reach(ray.angle);
            if (templeBeamRectHit(emitter.x, emitter.y, ray.angle, ray.length, body)) {
              emitter.hits.set(target, window.cycle); return true;
            }
          }
          return false;
        };
        if (hit(scene.player, scene.player.body as Phaser.Physics.Arcade.Body)) playerDamage = config.damage;
        for (const enemy of enemies) {
          if (!enemy.active || enemy.dying) continue;
          if (hit(enemy, enemy.body as Phaser.Physics.Arcade.Body)) scene.combat.applyDamageToEnemy(enemy,
            enemy.desertChampion ? config.bossDamage : config.enemyDamage);
        }
        for (const boss of bosses) {
          if (!boss || !boss.active || boss.dying) continue;
          if (hit(boss, boss.body as Phaser.Physics.Arcade.Body)) scene.combat.applyDamageToBoss(boss, config.bossDamage);
        }
      }
    }
    return playerDamage;
  }

  private draw(emitter: Emitter, sample: ReturnType<TempleHazardState['sample']>, reach: (angle: number) => number) {
    const g = emitter.graphics, config = TEMPLE_HAZARDS.beam;
    const angle = sweepAngle(emitter, sample.phase === 'active' ? sample.elapsed / config.active : 0);
    const key = templeRotorKey(angle);
    if (emitter.image.texture.key !== key) emitter.image.setTexture(key);
    const dx = Math.cos(angle), dy = Math.sin(angle), length = reach(angle);
    const ex = emitter.x + dx * length, ey = emitter.y + dy * length;
    if (sample.phase === 'active') {
      const beamY = emitter.image.y - TEMPLE_ROTOR_LIFT;
      const muzzleX = emitter.x + dx * TEMPLE_ROTOR_MOUTH, muzzleY = beamY + dy * TEMPLE_ROTOR_MOUTH;
      const tipY = beamY + dy * length;
      for (const [width, color, alpha] of [[18, 0xe8a74e, .15], [9, 0xe5a24e, .7], [3, 0xffe4a3, .95]]) {
        g.lineStyle(width, color, alpha).lineBetween(muzzleX, muzzleY, ex, tipY);
      }
      g.fillStyle(0xffdf8c, .9).fillCircle(ex, tipY, 4);
    } else if (sample.phase === 'warning') {
      const pulse = .5 + .5 * Math.cos(sample.elapsed * 2 * Math.PI / 460);
      const arrowAngle = angle + Math.PI / 4 * emitter.direction;
      const radius = config.reach * .8;
      g.lineStyle(2.5, 0xffcc70, .2 + pulse * .65).lineBetween(emitter.x, emitter.y, ex, ey);
      g.lineStyle(1.5, 0xbda56f, .45).beginPath();
      g.arc(emitter.x, emitter.y, radius, 0, FULL_TURN); g.strokePath();
      const ax = emitter.x + Math.cos(arrowAngle) * radius, ay = emitter.y + Math.sin(arrowAngle) * radius;
      const tangent = arrowAngle + Math.PI / 2 * emitter.direction;
      for (const side of [-1, 1]) g.lineBetween(ax, ay, ax - Math.cos(tangent) * 7 + Math.sin(tangent) * side * 4,
        ay - Math.sin(tangent) * 7 - Math.cos(tangent) * side * 4);
      g.lineStyle(3, 0xffca67, .15 + pulse * .75).beginPath();
      g.arc(emitter.x, emitter.y, 27, 0, FULL_TURN);
      g.strokePath();
    } else {
      g.lineStyle(1, 0x7e896d, .28).lineBetween(emitter.x, emitter.y, ex, ey);
    }
  }
}
