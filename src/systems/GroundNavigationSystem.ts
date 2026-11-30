import type Phaser from 'phaser';
import { CFG } from '../config';
import type { Enemy } from '../entities/Enemy';
import type { Boss } from '../entities/Boss';
import type { GameScene } from '../scenes/GameScene';
import { findPath } from './Pathfinding';

type Walker = Enemy | Boss;
type Route = { goalX: number; goalY: number; version: number; width: number; height: number };

export class GroundNavigationSystem {
  private routes = new WeakMap<Walker, Route>();

  constructor(private scene: GameScene) {}

  velocity(actor: Walker, time: number, delta: number): { x: number; y: number } {
    const body = actor.body as Phaser.Physics.Arcade.Body;
    const player = this.scene.player.body as Phaser.Physics.Arcade.Body;
    const x = body.center.x, y = body.center.y;
    const halfW = body.width / 2 + .5, halfH = body.height / 2 + .5;
    const clear = (x0: number, y0: number, x1: number, y1: number) =>
      !this.scene.pathing.bodyLineBlocked(x0, y0, x1, y1, halfW, halfH);
    let targetX = player.center.x, targetY = player.center.y;
    if (!actor.flying && !clear(x, y, targetX, targetY)) {
      const goal = this.scene.pathing.worldToTile(targetX, targetY);
      const cached = this.routes.get(actor);
      if (!cached || cached.goalX !== goal.x || cached.goalY !== goal.y || cached.version !== this.scene.gridVersion
        || cached.width !== body.width || cached.height !== body.height || time >= actor.lastPath + 400) {
        actor.lastPath = time;
        const start = this.scene.pathing.worldToTile(x, y);
        const standable = new Map<string, boolean>();
        const canStand = (tx: number, ty: number) => {
          const key = `${tx},${ty}`;
          if (!standable.has(key)) standable.set(key, clear((tx + .5) * CFG.tile, (ty + .5) * CFG.tile, (tx + .5) * CFG.tile, (ty + .5) * CFG.tile));
          return standable.get(key)!;
        };
        let approach = goal;
        if (!canStand(goal.x, goal.y)) {
          let found = false;
          for (let radius = 1; radius <= 8 && !found; radius++) {
            let closest = Infinity;
            for (let oy = -radius; oy <= radius; oy++) for (let ox = -radius; ox <= radius; ox++) {
              if (Math.max(Math.abs(ox), Math.abs(oy)) !== radius || !canStand(goal.x + ox, goal.y + oy)) continue;
              const distance = Math.hypot((goal.x + ox + .5) * CFG.tile - targetX, (goal.y + oy + .5) * CFG.tile - targetY);
              if (distance < closest) { closest = distance; approach = { x: goal.x + ox, y: goal.y + oy }; found = true; }
            }
          }
        }
        actor.path = findPath(this.scene.grid, start.x, start.y, approach.x, approach.y, canStand);
        if (actor.path.length) actor.path.unshift(start);
        actor.pathIdx = 0;
        this.routes.set(actor, { goalX: goal.x, goalY: goal.y, version: this.scene.gridVersion, width: body.width, height: body.height });
      }
      let selected = -1;
      for (let i = actor.path.length - 1; i >= actor.pathIdx; i--) {
        const node = actor.path[i];
        if (clear(x, y, (node.x + .5) * CFG.tile, (node.y + .5) * CFG.tile)) { selected = i; break; }
      }
      if (selected < 0) return { x: 0, y: 0 };
      actor.pathIdx = selected;
      targetX = (actor.path[selected].x + .5) * CFG.tile;
      targetY = (actor.path[selected].y + .5) * CFG.tile;
    }
    const dx = targetX - x, dy = targetY - y, distance = Math.hypot(dx, dy);
    if (distance < .1) return { x: 0, y: 0 };
    const speed = Math.min(actor.speed, distance / (delta / 1000));
    return { x: dx / distance * speed, y: dy / distance * speed };
  }

  moveEnemy(enemy: Enemy, time: number, delta: number, preserveAttack = false) {
    const velocity = this.velocity(enemy, time, delta);
    enemy.setVelocity(velocity.x, velocity.y);
    const facingX = Math.abs(velocity.x) > 1 ? velocity.x : this.scene.player.x - enemy.x;
    if (enemy.rotates) enemy.rotateToward(velocity.x, velocity.y);
    else if (enemy.kind === 'bear') { if (facingX !== 0) enemy.updateFacing(facingX); }
    else if (!preserveAttack) enemy.setFlipX(facingX < 0);
    const move = `${enemy.dirPrefix()}-move`;
    if (enemy.kind !== 'infected_basic' && !preserveAttack && enemy.anims.currentAnim?.key !== move) enemy.play(move);
  }
}
