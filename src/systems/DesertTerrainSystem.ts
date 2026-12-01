import Phaser from 'phaser';
import { CFG } from '../config';
import { gridGet } from './Pathfinding';
import type { Enemy } from '../entities/Enemy';
import type { Boss } from '../entities/Boss';
import type { GameScene } from '../scenes/GameScene';

type Walker = Enemy | Boss;

export class DesertTerrainSystem {
  readonly playerBlockers: Phaser.Physics.Arcade.StaticGroup;

  constructor(private scene: GameScene) { this.playerBlockers = scene.physics.add.staticGroup(); }

  blockPlayer(tx: number, ty: number) {
    const t = CFG.tile;
    const zone = this.scene.add.zone((tx + .5) * t, (ty + .5) * t, t, t);
    this.scene.physics.add.existing(zone, true);
    this.playerBlockers.add(zone);
  }

  clear(x0: number, y0: number, x1: number, y1: number, halfW = 1, halfH = halfW): boolean {
    const dx = x1 - x0, dy = y1 - y0, t = CFG.tile;
    for (let y = Math.floor((Math.min(y0, y1) - halfH) / t); y <= Math.floor((Math.max(y0, y1) + halfH) / t); y++) {
      for (let x = Math.floor((Math.min(x0, x1) - halfW) / t); x <= Math.floor((Math.max(x0, x1) + halfW) / t); x++) {
        const value = gridGet(this.scene.grid, x, y);
        if (value === 0 || value === 5 || value === 8) continue;
        // Tower footprints reserve build tiles, but their smaller collision bodies leave walkable corners.
        let minX = x * t - halfW, maxX = (x + 1) * t + halfW;
        let minY = y * t - halfH, maxY = (y + 1) * t + halfH;
        if (value === 2) {
          const tower = this.scene.towers.find(tower => x >= tower.tileX && x < tower.tileX + tower.size
            && y >= tower.tileY && y < tower.tileY + tower.size)!;
          const towerBody = tower.body as Phaser.Physics.Arcade.StaticBody;
          minX = towerBody.left - halfW; maxX = towerBody.right + halfW;
          minY = towerBody.top - halfH; maxY = towerBody.bottom + halfH;
        }
        let enter = 0, exit = 1;
        for (const [p, d, lo, hi] of [[x0, dx, minX, maxX], [y0, dy, minY, maxY]]) {
          if (d === 0) { if (p < lo || p > hi) { enter = 2; break; } }
          else {
            const a = (lo - p) / d, b = (hi - p) / d;
            enter = Math.max(enter, Math.min(a, b)); exit = Math.min(exit, Math.max(a, b));
          }
        }
        if (enter > exit) continue;
        // Crowd pressure can press a body inside its navigation clearance margin.
        if (exit < 1 && x0 >= minX && x0 <= maxX && y0 >= minY && y0 <= maxY) {
          const nearest = Math.min(x0 - minX, maxX - x0, y0 - minY, maxY - y0);
          if ((x0 - minX === nearest && dx < 0) || (maxX - x0 === nearest && dx > 0)
            || (y0 - minY === nearest && dy < 0) || (maxY - y0 === nearest && dy > 0)) continue;
        }
        return false;
      }
    }
    return true;
  }

  safePoint(x: number, y: number, halfW = 14, halfH = halfW): { x: number; y: number } {
    const t = CFG.tile, tx = Math.floor(x / t), ty = Math.floor(y / t);
    for (let radius = 0; ; radius++) {
      for (let dy = -radius; dy <= radius; dy++) for (let dx = -radius; dx <= radius; dx++) {
        if (Math.max(Math.abs(dx), Math.abs(dy)) !== radius) continue;
        const wx = (tx + dx + .5) * t, wy = (ty + dy + .5) * t;
        if (this.clear(wx, wy, wx, wy, halfW, halfH)) return { x: wx, y: wy };
      }
    }
  }

  alignSpawn(actor: Walker) {
    const body = actor.body as Phaser.Physics.Arcade.Body;
    body.updateFromGameObject();
    const point = this.safePoint(body.center.x, body.center.y, body.width / 2 + .5, body.height / 2 + .5);
    actor.setPosition(actor.x + point.x - body.center.x, actor.y + point.y - body.center.y);
    body.updateFromGameObject();
  }

  velocity(actor: Walker, time: number, delta: number): { x: number; y: number } {
    return this.scene.groundNavigation.velocity(actor, time, delta);
  }
}
