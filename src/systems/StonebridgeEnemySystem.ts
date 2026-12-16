import type Phaser from 'phaser';
import { STONE_ARCH, STONEBRIDGE_FORD, STONEBRIDGE_WALKER_EXITS } from '../terrain/stonebridge';
import type { Enemy } from '../entities/Enemy';
import type { Tower } from '../entities/Tower';
import type { Wall } from '../entities/Wall';
import type { GameScene } from '../scenes/GameScene';

const PINCH_RANGE = 48;
const PINCH_WINDUP = 250;
const PINCH_RECOVERY = 380;
const CHARGE_RANGE = 178;
const CHARGE_WINDUP = 600;
const CHARGE_DURATION = 520;
const CHARGE_RECOVERY = 720;

type Point = { x: number; y: number };
type Direction = Point;
type Bank = 0 | 1;
type Route = { points: Point[]; expiresAt: number };
type Action =
  | { phase: 'pinch'; target: Wall; until: number }
  | { phase: 'pinchRecovery'; until: number }
  | { phase: 'wind'; direction: Direction; until: number; warning: Phaser.GameObjects.Graphics }
  | { phase: 'charge'; direction: Direction; until: number }
  | { phase: 'chargeRecovery'; until: number };

export class StonebridgeEnemySystem {
  private routes = new WeakMap<Enemy, Route>();
  private actions = new WeakMap<Enemy, Action>();
  private nextChargeAt = new WeakMap<Enemy, number>();

  constructor(private scene: GameScene) {}

  playerBank(): Bank {
    const { player, riverNet } = this.scene;
    const river = riverNet!.query(player.x, player.y);
    return player.x < (river.river < 0 ? STONE_ARCH.x : river.sx) ? 0 : 1;
  }

  guideFromEntrance(enemy: Enemy, bank: Bank) {
    const [x, y] = STONEBRIDGE_WALKER_EXITS[bank];
    const points = [{ x, y }];
    if (enemy.kind === 'mink' && bank !== this.playerBank()) {
      const ford = STONEBRIDGE_FORD;
      const edge = (bank === 0 ? -1 : 1) * (ford.halfLen - 12);
      points.push({ x: ford.x + edge, y: ford.y }, { x: ford.x - edge, y: ford.y });
    }
    const length = points.reduce((total, point, i) => {
      const prior = i === 0 ? enemy : points[i - 1];
      return total + Math.hypot(point.x - prior.x, point.y - prior.y);
    }, 0);
    this.routes.set(enemy, { points, expiresAt: this.scene.vTime + 3000 + 1800 * length / enemy.speed });
  }

  update(enemy: Enemy, time: number, delta: number): boolean {
    const action = this.actions.get(enemy);
    if (action && this.updateAction(enemy, action, time, delta)) return true;
    if (enemy.kind === 'river_crab' && time >= enemy.attackCd && this.tryPinch(enemy, time)) return true;

    const route = this.routes.get(enemy);
    if (route) {
      const goal = route.points[0];
      if (Math.hypot(enemy.x - goal.x, enemy.y - goal.y) < 14) route.points.shift();
      if (route.points.length && time < route.expiresAt) {
        this.scene.groundNavigation.moveEnemy(enemy, time, delta, false, route.points[0]);
        return true;
      }
      this.routes.delete(enemy);
    }

    if (enemy.kind === 'wild_boar' && time >= (this.nextChargeAt.get(enemy) ?? 0)) {
      return this.tryWindUp(enemy, time);
    }
    return false;
  }

  private tryPinch(enemy: Enemy, time: number): boolean {
    const goal = this.routes.get(enemy)?.points[0] ?? this.scene.player;
    let target: Wall | undefined;
    let nearest = PINCH_RANGE;
    for (const wall of this.scene.walls) {
      if (!wall.active) continue;
      const dx = wall.x - enemy.x, dy = wall.y - enemy.y;
      const distance = Math.hypot(dx, dy);
      if (distance > nearest || dx * (goal.x - enemy.x) + dy * (goal.y - enemy.y) <= 0) continue;
      if (distance > 1 && this.terrainBlocks(enemy, { x: dx / distance, y: dy / distance }, distance)) continue;
      target = wall;
      nearest = distance;
    }
    if (!target) return false;
    enemy.setVelocity(0, 0).setFlipX(target.x < enemy.x).play('ercrab-atk');
    enemy.attackCd = time + PINCH_WINDUP + PINCH_RECOVERY + 480;
    this.actions.set(enemy, { phase: 'pinch', target, until: time + PINCH_WINDUP });
    return true;
  }

  private tryWindUp(enemy: Enemy, time: number): boolean {
    const { player } = this.scene;
    const dx = player.x - enemy.x, dy = player.y - enemy.y, distance = Math.hypot(dx, dy);
    if (distance < 64 || distance > CHARGE_RANGE) return false;
    const direction = { x: dx / distance, y: dy / distance };
    if (this.terrainBlocks(enemy, direction, 55)) return false;

    enemy.setVelocity(0, 0).setFlipX(dx < 0).play('erboar-wind');
    const warning = this.scene.add.graphics().setDepth(enemy.depth - 1);
    this.drawWarning(enemy, direction, warning, .35);
    const clearWarning = () => warning.destroy();
    enemy.once('destroy', clearWarning);
    warning.once('destroy', () => enemy.off('destroy', clearWarning));
    this.actions.set(enemy, { phase: 'wind', direction, until: time + CHARGE_WINDUP, warning });
    return true;
  }

  private updateAction(enemy: Enemy, action: Action, time: number, delta: number): boolean {
    switch (action.phase) {
      case 'pinch':
        if (time < action.until) return true;
        if (action.target.active && Math.hypot(action.target.x - enemy.x, action.target.y - enemy.y) <= PINCH_RANGE) {
          action.target.hurt(enemy.dmg * 2);
          if (action.target.hp <= 0) this.scene.sell.destroyWall(action.target);
        }
        this.actions.set(enemy, { phase: 'pinchRecovery', until: time + PINCH_RECOVERY });
        return true;
      case 'wind':
        if (time < action.until) {
          this.drawWarning(enemy, action.direction, action.warning, .3 + .45 * (1 - (action.until - time) / CHARGE_WINDUP));
          return true;
        }
        action.warning.destroy();
        this.actions.set(enemy, { phase: 'charge', direction: action.direction, until: time + CHARGE_DURATION });
        enemy.play('erboar-charge');
        return true;
      case 'charge': {
        const speed = Math.max(248, enemy.speed * 4);
        if (time >= action.until || this.terrainBlocks(enemy, action.direction, speed * Math.max(delta, 17) / 1000)) {
          this.recoverCharge(enemy, time);
        } else {
          enemy.setVelocity(action.direction.x * speed, action.direction.y * speed);
        }
        return true;
      }
      case 'pinchRecovery':
      case 'chargeRecovery':
        if (time < action.until) return true;
        this.actions.delete(enemy);
        return false;
    }
  }

  private terrainBlocks(enemy: Enemy, direction: Direction, distance: number): boolean {
    const body = enemy.body as Phaser.Physics.Arcade.Body;
    const { x, y } = body.center;
    return this.scene.pathing.bodyLineBlocked(x, y, x + direction.x * distance, y + direction.y * distance,
      body.width / 2, body.height / 2, false);
  }

  private drawWarning(enemy: Enemy, direction: Direction, warning: Phaser.GameObjects.Graphics, alpha: number) {
    warning.clear().lineStyle(2, 0xdd984f, alpha);
    for (let offset = 25; offset < 122; offset += 15) {
      const x = enemy.x + direction.x * offset, y = enemy.y + direction.y * offset;
      warning.lineBetween(x, y, x + direction.x * 7, y + direction.y * 7);
    }
  }

  private recoverCharge(enemy: Enemy, time: number) {
    enemy.setVelocity(0, 0).play('erboar-recover');
    this.actions.set(enemy, { phase: 'chargeRecovery', until: time + CHARGE_RECOVERY });
    this.nextChargeAt.set(enemy, time + CHARGE_RECOVERY + 2700);
  }

  hitWall(enemy: Enemy, wall: Wall) {
    if (this.actions.get(enemy)?.phase !== 'charge' || !this.scene.walls.includes(wall) || !wall.active) return;
    this.recoverCharge(enemy, this.scene.vTime);
    wall.hurt(enemy.dmg * 3);
    if (wall.hp <= 0) this.scene.sell.destroyWall(wall);
  }

  hitTower(enemy: Enemy, tower: Tower) {
    if (this.actions.get(enemy)?.phase !== 'charge' || !tower.active) return;
    this.recoverCharge(enemy, this.scene.vTime);
    tower.hurt(Math.round(enemy.dmg * 2.5));
    if (tower.hp <= 0) this.scene.sell.destroyTower(tower);
  }

  handlesPlayerContact(enemy: Enemy): boolean {
    const action = this.actions.get(enemy);
    if (!action) return false;
    if (action.phase === 'charge') {
      const { player, hud, end, vTime } = this.scene;
      this.recoverCharge(enemy, vTime);
      player.hurt(Math.round(enemy.dmg * 1.4), this.scene);
      hud.pushHud();
      if (player.hp <= 0) end.lose();
    }
    return true;
  }
}
