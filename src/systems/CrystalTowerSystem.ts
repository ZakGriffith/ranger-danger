import { Boss } from '../entities/Boss';
import type { Enemy } from '../entities/Enemy';
import type { Tower } from '../entities/Tower';
import type { GameScene } from '../scenes/GameScene';
import { drawArc, drawCharge } from '../assets/art/crystalEffects';

const CHARGE_MS = 380;
type Target = Enemy | Boss;

export class CrystalTowerSystem {
  private readonly effects: Phaser.GameObjects.Graphics;
  private readonly targets: Target[] = [];

  constructor(private scene: GameScene) {
    this.effects = scene.add.graphics().setDepth(1600);
  }

  beginFrame() {
    this.effects.clear();
    this.targets.length = 0;
  }

  private inRange(tower: Tower, target: Target) {
    return target.active && target.visible && !target.dying &&
      (tower.x - target.x) ** 2 + (tower.y - target.y) ** 2 <= tower.stats().range ** 2;
  }

  private collect(tower: Tower) {
    this.targets.length = 0;
    for (const enemy of this.scene.enemies.getChildren() as Enemy[]) {
      if (this.inRange(tower, enemy)) this.targets.push(enemy);
    }
    const { boss, midBoss } = this.scene.bossState;
    if (boss && this.inRange(tower, boss)) this.targets.push(boss);
    if (midBoss && midBoss !== boss && this.inRange(tower, midBoss)) this.targets.push(midBoss);
    return this.targets;
  }

  private strike(tower: Tower, target: Target) {
    const { damage } = tower.stats();
    if (target instanceof Boss) this.scene.combat.applyDamageToBoss(target, damage, tower.kind);
    else this.scene.combat.applyDamageToEnemy(target, damage, tower.kind);
  }

  update(tower: Tower, time: number) {
    const { fireRate } = tower.stats();
    const crystal = tower.top;
    crystal.y = tower.y - 24 + Math.sin(time * .003 + tower.x) * 1.25;
    const elapsed = time - tower.lastShot;
    if (tower.kind === 'lightning') {
      if (elapsed < fireRate) return;
      // A hit can remove a child from the live enemy group. Snapshot before applying a pulse.
      const targets = this.collect(tower);
      if (!targets.length) return;
      tower.lastShot = time;
      const arcs = this.scene.add.graphics().setDepth(1600);
      for (const target of targets) {
        drawArc(arcs, crystal, target, true);
        this.strike(tower, target);
      }
      this.fade(arcs, 205);
      return;
    }

    if (elapsed < fireRate - CHARGE_MS) return;
    if (tower.charge && !this.inRange(tower, tower.charge.target)) tower.charge = null;
    if (!tower.charge) {
      const targets = this.collect(tower);
      if (!targets.length) return;
      const target = targets.reduce((strongest, other) => other.hp > strongest.hp ? other : strongest);
      tower.charge = { target, started: time };
    }
    const { target, started } = tower.charge;
    if (time - started < CHARGE_MS) {
      drawCharge(this.effects, crystal, target, (time - started) / CHARGE_MS);
      return;
    }

    tower.lastShot = time;
    tower.charge = null;
    const beam = this.scene.add.graphics().setDepth(1600);
    drawArc(beam, crystal, target, false);
    this.strike(tower, target);
    this.fade(beam, 175);
  }

  private fade(effect: Phaser.GameObjects.Graphics, duration: number) {
    this.scene.tweens.add({ targets: effect, alpha: 0, duration, ease: 'Quad.easeIn',
      onComplete: () => effect.destroy() });
  }
}
