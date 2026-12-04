import type Phaser from 'phaser';
import type { Enemy } from '../entities/Enemy';
import type { GameScene } from '../scenes/GameScene';
import { TempleHazardState, TEMPLE_HAZARDS } from '../state/TempleHazardState';
import { templeRotorKey } from '../assets/art/desertTemple/rotor';

type Emitter = { x: number; y: number; angle: number; direction: number; state: TempleHazardState;
  image: Phaser.GameObjects.Image; graphics: Phaser.GameObjects.Graphics; label: Phaser.GameObjects.Text;
  hits: WeakMap<object, number> };
type Rect = { left: number; right: number; top: number; bottom: number };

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
      graphics: this.scene.add.graphics().setDepth(3), label: this.scene.add.text(x, y - 32, '', {
        fontFamily: 'Arial', fontSize: '9px', color: '#ffe4a0', stroke: '#4e3c26', strokeThickness: 3,
      }).setOrigin(.5, 1).setDepth(2000).setVisible(false) });
  }

  update(time: number, delta: number) {
    const scene = this.scene, config = TEMPLE_HAZARDS.beam, view = scene.cameras.main.worldView;
    const enemies = [...scene.enemies.getChildren()] as Enemy[];
    const bosses = new Set([scene.bossState.boss, scene.bossState.midBoss]);
    let playerDamage = 0;
    for (const emitter of this.emitters) {
      emitter.graphics.clear(); emitter.label.setVisible(false);
      if (!emitter.image.active) continue;
      const visible = emitter.x >= view.left - config.reach && emitter.x <= view.right + config.reach
        && emitter.y >= view.top - config.reach && emitter.y <= view.bottom + config.reach;
      if (visible) emitter.state.reveal(time);
      const sample = emitter.state.sample(time);
      const reach = (angle: number) => templeBeamReach(emitter.x, emitter.y, angle,
        (x, y) => scene.pathing.bodyLineBlocked(x, y, x, y, 0, 0));
      if (visible) this.draw(emitter, sample, time, reach);
      for (const window of emitter.state.activeWindows(time - delta, time)) {
        const base = emitter.angle + window.cycle * Math.PI * emitter.direction;
        // Sample the swept area at three-pixel tip intervals so slow frames cannot skip targets.
        const steps = Math.max(1, Math.ceil((window.to - window.from) * Math.PI * config.reach / 3));
        const rays = Array.from({ length: steps + 1 }, (_, index) => ({
          angle: base + (window.from + (window.to - window.from) * index / steps) * Math.PI * emitter.direction,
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

  private draw(emitter: Emitter, sample: ReturnType<TempleHazardState['sample']>, time: number, reach: (angle: number) => number) {
    const g = emitter.graphics, config = TEMPLE_HAZARDS.beam;
    const base = emitter.angle + sample.cycle * Math.PI * emitter.direction;
    const angle = base + (sample.phase === 'active' ? sample.elapsed / config.active
      : sample.phase === 'dormant' && emitter.state.hasStarted(time) ? 1 : 0) * Math.PI * emitter.direction;
    const key = templeRotorKey(angle);
    if (emitter.image.texture.key !== key) emitter.image.setTexture(key);
    const length = reach(angle), ex = emitter.x + Math.cos(angle) * length, ey = emitter.y + Math.sin(angle) * length;
    const muzzleX = emitter.x + Math.cos(angle) * 21, muzzleY = emitter.y - 12 + Math.sin(angle) * 12;
    if (sample.phase === 'active') {
      // Join the raised muzzle to the floor ray before it reaches walkable space.
      const join = Math.min(24, length);
      const joinX = emitter.x + Math.cos(angle) * join, joinY = emitter.y + Math.sin(angle) * join;
      for (const [width, color, alpha] of [[18, 0xe8a74e, .15], [9, 0xe5a24e, .7], [3, 0xffe4a3, .95]]) {
        g.lineStyle(width, color, alpha).beginPath();
        g.moveTo(muzzleX, muzzleY).lineTo(joinX, joinY).lineTo(ex, ey);
        g.strokePath();
      }
      g.fillStyle(0xffdf8c, .9).fillCircle(ex, ey, 4);
    } else if (sample.phase === 'warning') {
      const charge = sample.elapsed / config.warning, end = base + Math.PI * emitter.direction;
      g.lineStyle(2.5, 0xc28d46, .7 + Math.sin(time * .015) * .15).lineBetween(emitter.x, emitter.y, ex, ey);
      g.lineStyle(1.5, 0xbda56f, .45).beginPath();
      g.arc(emitter.x, emitter.y, config.reach * .8, base, end, emitter.direction < 0); g.strokePath();
      const ax = emitter.x + Math.cos(end) * config.reach * .8, ay = emitter.y + Math.sin(end) * config.reach * .8;
      const tangent = end + Math.PI / 2 * emitter.direction;
      for (const side of [-1, 1]) g.lineBetween(ax, ay, ax - Math.cos(tangent) * 7 + Math.sin(tangent) * side * 4,
        ay - Math.sin(tangent) * 7 - Math.cos(tangent) * side * 4);
      g.lineStyle(3, 0xf5cc77, .9).beginPath(); g.arc(emitter.x, emitter.y, 12, -Math.PI / 2, -Math.PI / 2 + charge * Math.PI * 2); g.strokePath();
      g.fillStyle(0xffdc8a, .25 + charge * .4).fillCircle(emitter.x, emitter.y, 7 + charge * 3);
      emitter.label.setText(`BEAM IN ${Math.max(.1, (config.warning - sample.elapsed) / 1000).toFixed(1)}s`).setVisible(true);
    } else {
      g.lineStyle(1, 0x7e896d, .28).lineBetween(emitter.x, emitter.y, ex, ey);
    }
  }
}
