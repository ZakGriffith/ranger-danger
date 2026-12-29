import Phaser from 'phaser';
import { Projectile } from '../entities/Projectile';
import type { Enemy } from '../entities/Enemy';
import { Tower } from '../entities/Tower';
import type { Boss } from '../entities/Boss';
import type { Wall } from '../entities/Wall';
import type { GameScene } from '../scenes/GameScene';

/**
 * Per-frame depth sorting for the player, enemies, and projectiles.
 * Walls, towers, and coins get their depth when placed or spawned.
 */
export class DepthSortSystem {
  /**
   * y-based depth formula. Coin.ts has its own hardcoded copy of this — if
   * the formula ever changes, update it there too.
   */
  private static yDepth(y: number) { return 100 + y * 0.1; }
  /**
   * Flyers sort above everything on the ground, including the River's
   * woods overlays (one per chunk, at that chunk's bottom edge depth), so
   * they never vanish under a canopy they are flying over.
   */
  private static readonly FLYING_LIFT = 1000;

  private readonly healthBars: Phaser.GameObjects.Graphics;

  constructor(private scene: GameScene) {
    this.healthBars = scene.add.graphics().setDepth(1999);
  }

  applyTowerDepth(t: Tower) {
    const d = DepthSortSystem.yDepth(t.y);
    t.setDepth(d);
    t.top.setDepth(d + 0.2);
  }

  applyWallDepth(wall: Wall) {
    wall.setDepth(DepthSortSystem.yDepth(wall.y));
  }

  applyAirborneBossDepth(boss: Boss): void {
    boss.setDepth(DepthSortSystem.yDepth(boss.y + 80) + DepthSortSystem.FLYING_LIFT);
  }

  update() {
    const scene = this.scene;
    const yD = DepthSortSystem.yDepth;

    scene.player.setDepth(yD(scene.player.y));
    const boss = scene.bossState.boss;
    if (scene.frontier && boss?.active) {
      boss.setDepth(yD(boss.y));
      boss.hpBar.setDepth(1999);
    }

    const bars = this.healthBars.clear();
    const enemies = scene.enemies.getChildren() as Enemy[];
    for (let i = 0; i < enemies.length; i++) {
      const e = enemies[i];
      if (!e.active) continue;
      e.setDepth(yD(e.y) + (e.flying ? DepthSortSystem.FLYING_LIFT : 0));
      if (!e.targetable || e.alpha === 0 || e.desertChampion || e.hp <= 0 || e.hp >= e.maxHp) continue;

      const x = Math.round(e.x) - 8;
      const y = Math.round(e.y + e.healthBarOffsetY);
      const width = Phaser.Math.Clamp(Math.round(16 * e.hp / e.maxHp), 1, 15);
      bars.fillStyle(0x142016, 0.88 * e.alpha).fillRect(x - 1, y - 1, 18, 4);
      bars.fillStyle(0x62db68, e.alpha).fillRect(x, y, width, 2);
    }

    // Both arrows and cannonballs y-sort. Using the cannonball's CURRENT
    // sprite y (which already includes the arc offset, so it tracks the
    // visual position) keeps it in front of the firing tower as soon as
    // the muzzle clears the base — without this it sat at fixed depth 14
    // while towers render at yDepth(y) ≈ 120+, so a cannon firing south
    // had its shot obscured by its own tower for the first several frames.
    const projs = scene.projectiles.getChildren() as Projectile[];
    for (let i = 0; i < projs.length; i++) {
      const p = projs[i];
      if (!p.active) continue;
      p.setDepth(yD(p.y) + 5);
    }
  }
}
