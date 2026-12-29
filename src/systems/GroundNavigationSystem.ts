import type Phaser from 'phaser';
import { CFG } from '../config';
import type { Enemy } from '../entities/Enemy';
import type { Boss } from '../entities/Boss';
import type { GameScene } from '../scenes/GameScene';
import { findPath } from './Pathfinding';
import { STONEBRIDGE_ARCH_ENTRANCES, StonebridgeRiverNet } from '../terrain/stonebridge';

type Walker = Enemy | Boss;
type Route = { goalX: number; goalY: number; version: number; width: number; height: number };
type Tile = { x: number; y: number };
type ClearSweep = (x0: number, y0: number, x1: number, y1: number) => boolean;

export class GroundNavigationSystem {
  private routes = new WeakMap<Walker, Route>();

  constructor(private scene: GameScene) {}

  private approachTile(targetX: number, targetY: number, canStand: (x: number, y: number) => boolean): Tile | undefined {
    const goal = this.scene.pathing.worldToTile(targetX, targetY);
    if (canStand(goal.x, goal.y)) return goal;
    for (let radius = 1; radius <= 8; radius++) {
      let approach: Tile | undefined;
      let closest = Infinity;
      for (let oy = -radius; oy <= radius; oy++) for (let ox = -radius; ox <= radius; ox++) {
        if (Math.max(Math.abs(ox), Math.abs(oy)) !== radius || !canStand(goal.x + ox, goal.y + oy)) continue;
        const x = goal.x + ox, y = goal.y + oy;
        if (this.scene.pathing.lineBlocked((x + .5) * CFG.tile, (y + .5) * CFG.tile, targetX, targetY)) continue;
        const distance = Math.hypot((x + .5) * CFG.tile - targetX, (y + .5) * CFG.tile - targetY);
        if (distance < closest) { closest = distance; approach = { x, y }; }
      }
      if (approach) return approach;
    }
  }

  alignSpawn(actor: Walker) {
    const body = actor.body as Phaser.Physics.Arcade.Body;
    body.updateFromGameObject();
    const point = this.reachableSpawnPoint(actor, body.center.x, body.center.y);
    if (!point) return;
    actor.setPosition(actor.x + point.x - body.center.x, actor.y + point.y - body.center.y);
    body.updateFromGameObject();
    // Spawns and rescues happen between Arcade's physics step and postUpdate.
    // Otherwise the alignment delta is applied to the sprite a second time.
    body.prevFrame.copy(body.position);
    body.prev.copy(body.position);
    this.routes.delete(actor);
    actor.path = [];
    actor.pathIdx = 0;
    actor.lastPath = -Infinity;
  }

  reachableSpawnPoint(actor: Walker, x: number, y: number): { x: number; y: number } | undefined {
    const body = actor.body as Phaser.Physics.Arcade.Body;
    const player = this.scene.player.body as Phaser.Physics.Arcade.Body;
    const t = CFG.tile, halfW = body.width / 2 + .5, halfH = body.height / 2 + .5;
    const clear = (x0: number, y0: number, x1: number, y1: number) =>
      !this.scene.pathing.bodyLineBlocked(x0, y0, x1, y1, halfW, halfH);
    const desired = this.scene.pathing.worldToTile(x, y);
    const wx = (desired.x + .5) * t, wy = (desired.y + .5) * t;
    if (clear(wx, wy, wx, wy) && clear(wx, wy, player.center.x, player.center.y)) return { x: wx, y: wy };
    const standable = new Map<string, boolean>();
    const canStand = (tx: number, ty: number) => {
      const key = `${tx},${ty}`;
      if (!standable.has(key)) standable.set(key, clear((tx + .5) * t, (ty + .5) * t, (tx + .5) * t, (ty + .5) * t));
      return standable.get(key)!;
    };
    const start = this.approachTile(player.center.x, player.center.y, canStand);
    if (!start) return undefined;
    const minX = Math.min(start.x, desired.x) - 20, maxX = Math.max(start.x, desired.x) + 20;
    const minY = Math.min(start.y, desired.y) - 20, maxY = Math.max(start.y, desired.y) + 20;
    const queue = [start], visited = new Set([`${start.x},${start.y}`]);
    let best = start, bestDistance = Infinity;
    // Flood from the ranger's approach tile so an empty pocket cannot become a spawn destination.
    for (let head = 0; head < queue.length; head++) {
      const current = queue[head];
      const distance = ((current.x + .5) * t - x) ** 2 + ((current.y + .5) * t - y) ** 2;
      if (distance < bestDistance) { best = current; bestDistance = distance; }
      if (current.x === desired.x && current.y === desired.y) break;
      for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const nx = current.x + dx, ny = current.y + dy, key = `${nx},${ny}`;
        if (nx < minX || nx > maxX || ny < minY || ny > maxY || visited.has(key) || !canStand(nx, ny)) continue;
        if (!clear((current.x + .5) * t, (current.y + .5) * t, (nx + .5) * t, (ny + .5) * t)) continue;
        visited.add(key); queue.push({ x: nx, y: ny });
      }
    }
    return { x: (best.x + .5) * t, y: (best.y + .5) * t };
  }

  private archWaypoint(x: number, y: number, targetX: number, targetY: number, clear: ClearSweep): Tile | undefined {
    const [[westX], [eastX]] = STONEBRIDGE_ARCH_ENTRANCES;
    if (Math.max(x, targetX) < westX || Math.min(x, targetX) > eastX) return undefined;
    let waypoint: Tile | undefined;
    let bestLength = Infinity;
    for (const bank of [0, 1] as const) {
      const [exitX, exitY] = STONEBRIDGE_ARCH_ENTRANCES[bank];
      if (!clear(exitX, exitY, targetX, targetY)) continue;
      const [entryX, entryY] = STONEBRIDGE_ARCH_ENTRANCES[1 - bank];
      const reachesExit = clear(x, y, exitX, exitY);
      if (!reachesExit && (!clear(x, y, entryX, entryY) || !clear(entryX, entryY, exitX, exitY))) continue;
      const approachLength = reachesExit
        ? Math.hypot(exitX - x, exitY - y)
        : Math.hypot(entryX - x, entryY - y) + Math.hypot(exitX - entryX, exitY - entryY);
      const length = approachLength + Math.hypot(targetX - exitX, targetY - exitY);
      if (length >= bestLength) continue;
      bestLength = length;
      waypoint = reachesExit ? { x: exitX, y: exitY } : { x: entryX, y: entryY };
    }
    return waypoint;
  }

  velocity(actor: Walker, time: number, delta: number, destination?: Tile): { x: number; y: number } {
    const body = actor.body as Phaser.Physics.Arcade.Body;
    const player = this.scene.player.body as Phaser.Physics.Arcade.Body;
    const x = body.center.x, y = body.center.y;
    const halfW = body.width / 2 + .5, halfH = body.height / 2 + .5;
    const clear = (x0: number, y0: number, x1: number, y1: number) =>
      !this.scene.pathing.bodyLineBlocked(x0, y0, x1, y1, halfW, halfH);
    let targetX = destination?.x ?? player.center.x, targetY = destination?.y ?? player.center.y;
    const routeBlocked = !actor.flying && !clear(x, y, targetX, targetY);
    // Tile-center steps are too coarse to represent the diagonal deck between its parapets.
    const archStep = routeBlocked && !destination && this.scene.riverNet instanceof StonebridgeRiverNet
      ? this.archWaypoint(x, y, targetX, targetY, clear) : undefined;
    if (!routeBlocked || archStep) this.routes.delete(actor);
    if (archStep) {
      targetX = archStep.x;
      targetY = archStep.y;
    } else if (routeBlocked) {
      const goal = this.scene.pathing.worldToTile(targetX, targetY);
      const cached = this.routes.get(actor);
      // Replanning a usable path mid-turn can alternate between opposite sides of a maze.
      const retry = !actor.path.length && time >= actor.lastPath + 400;
      if (!cached || cached.goalX !== goal.x || cached.goalY !== goal.y || cached.version !== this.scene.gridVersion
        || cached.width !== body.width || cached.height !== body.height || retry) {
        actor.lastPath = time;
        const start = this.scene.pathing.worldToTile(x, y);
        const standable = new Map<string, boolean>();
        const canStand = (tx: number, ty: number) => {
          const key = `${tx},${ty}`;
          if (!standable.has(key)) standable.set(key, clear((tx + .5) * CFG.tile, (ty + .5) * CFG.tile, (tx + .5) * CFG.tile, (ty + .5) * CFG.tile));
          return standable.get(key)!;
        };
        const approach = this.approachTile(targetX, targetY, canStand);
        // A wide body may need to center itself before turning through a one-tile opening.
        const canCenter = canStand(start.x, start.y) && clear(x, y, (start.x + .5) * CFG.tile, (start.y + .5) * CFG.tile);
        actor.path = approach ? findPath(this.scene.grid, start.x, start.y, approach.x, approach.y, canStand,
          (x0, y0, x1, y1) => {
            // Shortcuts can leave a body in a tile whose center is inside a tower or gap blocker.
            const fromBody = !canCenter && x0 === start.x && y0 === start.y;
            return clear(fromBody ? x : (x0 + .5) * CFG.tile, fromBody ? y : (y0 + .5) * CFG.tile,
              (x1 + .5) * CFG.tile, (y1 + .5) * CFG.tile);
          }) : [];
        if (actor.path.length && canCenter) actor.path.unshift(start);
        actor.pathIdx = 0;
        this.routes.set(actor, { goalX: goal.x, goalY: goal.y, version: this.scene.gridVersion, width: body.width, height: body.height });
      }
      let selected = -1;
      for (let i = actor.path.length - 1; i >= actor.pathIdx; i--) {
        const node = actor.path[i];
        if (clear(x, y, (node.x + .5) * CFG.tile, (node.y + .5) * CFG.tile)) { selected = i; break; }
      }
      if (selected < 0) {
        if (actor.path.length) this.routes.delete(actor);
        return { x: 0, y: 0 };
      }
      actor.pathIdx = selected;
      targetX = (actor.path[selected].x + .5) * CFG.tile;
      targetY = (actor.path[selected].y + .5) * CFG.tile;
    }
    const dx = targetX - x, dy = targetY - y, distance = Math.hypot(dx, dy);
    if (distance < .1) return { x: 0, y: 0 };
    const speed = Math.min(actor.speed, distance / (delta / 1000));
    return { x: dx / distance * speed, y: dy / distance * speed };
  }

  moveEnemy(enemy: Enemy, time: number, delta: number, preserveAttack = false, destination?: Tile) {
    const velocity = this.velocity(enemy, time, delta, destination);
    enemy.setVelocity(velocity.x, velocity.y);
    const facingX = Math.abs(velocity.x) > 1 ? velocity.x : this.scene.player.x - enemy.x;
    if (enemy.rotates) enemy.rotateToward(velocity.x, velocity.y);
    else if (enemy.kind === 'bear') { if (facingX !== 0) enemy.updateFacing(facingX); }
    else if (!preserveAttack) enemy.setFlipX(facingX < 0);
    const move = `${enemy.dirPrefix()}-move`;
    if (enemy.kind !== 'infected_basic' && !preserveAttack && enemy.anims.currentAnim?.key !== move) enemy.play(move);
  }
}
