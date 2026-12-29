import { GROUND_ASPECT, groundDistance } from '../state/groundImpact';
import Phaser from 'phaser';
import { CFG } from '../config';
import { DesertAttackState, type DesertAttack } from '../state/DesertAttackState';
import type { Enemy, EnemyKind } from '../entities/Enemy';
import type { GameScene } from '../scenes/GameScene';
import { drawSandTrail, drawSandHand } from '../assets/art/desertEnemies/sandHand';
import { paintAreaCue } from '../assets/art/impactWarning';
import { gridGet } from './Pathfinding';

const ATTACKS: Partial<Record<EnemyKind, DesertAttack>> = {
  scorpion: 'sting', scarab: 'charge', cactus_hopper: 'needles', dune_strider: 'lunge',
  sand_wraith: 'sand_hand', temple_guardian: 'slam', sun_mote: 'solar', dune_behemoth: 'quake',
};
type Shot = { x: number; y: number; vx: number; vy: number; radius: number; damage: number; until: number; color: number };
type TrailPoint = { x: number; y: number; distance: number };
type SandTrail = { tip: TrailPoint; segments: TrailPoint[]; angle: number; range: number; updatedAt: number; arrived?: number };
type AttackVisual = { state: DesertAttackState; hint: Phaser.GameObjects.Graphics; trail?: SandTrail };
const SAND_TRAIL_SPEED = .24;
const SAND_TRAIL_TURN_RATE = .0022;
const SAND_TRAIL_RADIUS = 7;
const SAND_HAND_RADIUS = 21;
const SAND_HAND_LIFETIME = 500;

export function segmentDistance(x: number, y: number, ax: number, ay: number, bx: number, by: number): number {
  const dx = bx - ax, dy = by - ay;
  const length = dx * dx + dy * dy;
  const t = length === 0 ? 0 : Phaser.Math.Clamp(((x - ax) * dx + (y - ay) * dy) / length, 0, 1);
  return Math.hypot(x - ax - t * dx, y - ay - t * dy);
}

export class DesertCombatSystem {
  private attacks = new Map<Enemy, AttackVisual>();
  private shots: Shot[] = [];
  private shotArt: Phaser.GameObjects.Graphics;

  constructor(private scene: GameScene) { this.shotArt = scene.add.graphics().setDepth(1200); }

  private get stage(): number { return Math.max(0, Math.min(2, this.scene.levelId - 6)); }

  isActing(enemy: Enemy): boolean {
    const state = this.attacks.get(enemy)?.state;
    const staging = enemy.kind === 'sand_wraith' && this.stage > 0 && !!state
      && this.scene.vTime < state.nextAttack && gridGet(this.scene.grid, Math.floor(enemy.x / CFG.tile), Math.floor(enemy.y / CFG.tile)) === 8;
    return !!state && (state.phase !== 'pursuit' || staging || this.waiting(enemy, state));
  }

  private waiting(enemy: Enemy, state: DesertAttackState): boolean {
    if (this.scene.vTime >= state.nextAttack) return false;
    const player = this.scene.player;
    const distance = Math.hypot(player.x - enemy.x, player.y - enemy.y);
    return distance < 28 || ((enemy.kind === 'sun_mote' || enemy.kind === 'cactus_hopper' || enemy.kind === 'sand_wraith')
      && distance < 160 + this.stage * 30 && this.onScreen(enemy)
      && this.scene.desertTerrain.clear(enemy.x, enemy.y, player.x, player.y));
  }

  handlesContact(enemy: Enemy): boolean { return ATTACKS[enemy.kind] !== undefined; }

  private onScreen(enemy: Enemy): boolean {
    const view = this.scene.cameras.main.worldView;
    return enemy.x > view.left + 24 && enemy.x < view.right - 24 && enemy.y > view.top + 24 && enemy.y < view.bottom - 24;
  }

  private hurt(damage: number) {
    const scene = this.scene;
    if (scene.endState.dying || scene.endState.gameOver) return;
    scene.player.hurt(damage, scene);
    scene.hud.pushHud();
    if (scene.player.hp <= 0) scene.end.lose();
  }

  private fan(enemy: Enemy, state: DesertAttackState, count: number, spread: number, color: number, radius = 3) {
    const speed = state.attack === 'quake' ? 135 : state.attack === 'needles' ? 175 : 155;
    for (let i = 0; i < count; i++) {
      const angle = state.angle + (count === 1 ? 0 : (i / (count - 1) - .5) * spread);
      this.shots.push({ x: enemy.x, y: enemy.y, vx: Math.cos(angle) * speed, vy: Math.sin(angle) * speed,
        radius, damage: enemy.dmg, until: this.scene.vTime + 2400, color });
    }
  }

  updateEnemy(enemy: Enemy, time: number, delta: number): boolean {
    const attack = ATTACKS[enemy.kind];
    if (attack === undefined) {
      if (this.scene.biome === 'desert' && (enemy.kind === 'sand_mite' || enemy.kind === 'boss_scorpion')) {
        this.walk(enemy, time, delta);
        return true;
      }
      return false;
    }
    let entry = this.attacks.get(enemy);
    if (!entry) {
      const state = new DesertAttackState();
      state.pursue(time, 700 + Phaser.Math.Between(0, 600));
      entry = { state, hint: this.scene.add.graphics().setDepth(attack === 'sand_hand' || attack === 'slam' || attack === 'quake' ? 1200 : 12) };
      this.attacks.set(enemy, entry);
    }
    const { state, hint } = entry;
    const player = this.scene.player;
    const dx = player.x - enemy.x, dy = player.y - enemy.y;
    const distance = Math.hypot(dx, dy);
    const champion = enemy.desertChampion !== null;
    const range = attack === 'sting' ? 78 : attack === 'slam' ? 115 : attack === 'quake' ? 200
      : attack === 'charge' || attack === 'lunge' ? 210 : 245 + this.stage * 40;

    if (state.phase === 'pursuit') {
      hint.clear();
      if (time >= state.nextAttack && distance < range && this.onScreen(enemy)
        && this.scene.desertTerrain.clear(enemy.x, enemy.y, player.x, player.y)) {
        const wind = attack === 'sting' ? 650 : attack === 'charge' ? 850 : attack === 'lunge' ? 600
          : attack === 'slam' || attack === 'quake' ? 1100 : 800;
        const target = attack === 'sand_hand' ? (player.body as Phaser.Physics.Arcade.Body).center : player;
        const origin = attack === 'sand_hand' ? (enemy.body as Phaser.Physics.Arcade.Body).center : enemy;
        state.windUp(attack, time, wind - this.stage * 70, target.x, target.y, Math.atan2(target.y - origin.y, target.x - origin.x));
        if (attack === 'sand_hand') enemy.setFlipX(target.x < origin.x);
        enemy.setVelocity(0, 0);
        enemy.play(`${enemy.dirPrefix()}-atk`);
      } else {
        if (this.waiting(enemy, state)) {
          enemy.setVelocity(0, 0);
          enemy.lastMovingAt = time; enemy.stuckMsec = 0; enemy.windowStartedAt = time;
          return true;
        }
        this.walk(enemy, time, delta);
        return true;
      }
    }

    const body = player.body as Phaser.Physics.Arcade.Body;
    const playerRadius = Math.max(body.width, body.height) / 2;
    const areaRadius = (attack === 'slam' ? 78 : 108) + playerRadius;
    if (state.phase === 'windup') {
      hint.clear().lineStyle(2, 0xe7aa58, .85).fillStyle(0xd58e41, .14);
      if (attack === 'sand_hand') {
        const origin = (enemy.body as Phaser.Physics.Arcade.Body).center;
        hint.lineStyle(2, 0x82cbb0, .75).strokeEllipse(origin.x, origin.y, 26, 13);
      } else if (attack === 'slam' || attack === 'quake') {
        paintAreaCue(hint, enemy.x, enemy.y, areaRadius, state.windupProgress(time), 0xe7aa58);
      } else {
        const length = attack === 'sting' ? 90 : attack === 'charge' || attack === 'lunge' ? 150 : 100;
        hint.lineBetween(enemy.x, enemy.y, enemy.x + Math.cos(state.angle) * length, enemy.y + Math.sin(state.angle) * length);
        hint.strokeEllipse(enemy.x, enemy.y, 44, 44 * GROUND_ASPECT);
      }
      if (attack === 'lunge') this.moveVector(enemy, -Math.sin(state.angle) * 45, Math.cos(state.angle) * 45, delta);
      else enemy.setVelocity(0, 0);
      if (time < state.until) return true;
      hint.clear();
      state.strike(time, attack === 'charge' ? 650 : attack === 'lunge' ? 380 : attack === 'needles' ? 350 : 180);
      if (attack === 'sand_hand') {
        const { center } = enemy.body as Phaser.Physics.Arcade.Body;
        const length = Math.hypot(state.x - center.x, state.y - center.y);
        const tip = { x: center.x, y: center.y, distance: 0 };
        entry.trail = { tip, segments: [tip], angle: Math.atan2(state.y - center.y, state.x - center.x),
          range: Math.min(360, length + 86), updatedAt: time };
      }
      if (attack === 'needles') enemy.play(`${enemy.dirPrefix()}-hop`);
      if (attack === 'solar') this.fan(enemy, state, 3 + this.stage * 2, .65 + this.stage * .25, 0xffce6a, 5);
      if (attack === 'quake') this.fan(enemy, state, champion ? 5 : 3, 1.2, 0xc6a37b, 9);
      if (attack === 'slam' && this.stage === 2) this.fan(enemy, state, 3, .6, 0xd7b783, 7);
    }

    if (state.phase === 'active') {
      if (attack === 'sand_hand') {
        this.advanceSandHand(entry, enemy.dmg, time);
        return true;
      }
      if (attack === 'slam' || attack === 'quake') {
        const width = areaRadius * 2, height = width * GROUND_ASPECT;
        hint.clear().lineStyle(3, 0xf2c47c, .8).fillStyle(0xeab477, .15)
          .fillEllipse(enemy.x, enemy.y, width, height).strokeEllipse(enemy.x, enemy.y, width, height);
      }
      if (attack === 'charge' || attack === 'lunge') {
        const speed = attack === 'charge' ? (champion ? 145 : 190) : 205;
        this.moveVector(enemy, Math.cos(state.angle) * speed, Math.sin(state.angle) * speed, delta);
      } else if (attack === 'needles') {
        this.moveVector(enemy, Math.cos(state.angle) * 80, Math.sin(state.angle) * 80, delta);
      } else enemy.setVelocity(0, 0);
      const px = player.x, py = player.y;
      const hit = attack === 'sting'
        ? segmentDistance(px, py, enemy.x, enemy.y, enemy.x + Math.cos(state.angle) * 90, enemy.y + Math.sin(state.angle) * 90) < 14 + playerRadius
        : attack === 'slam' || attack === 'quake'
          ? groundDistance(px, py, enemy.x, enemy.y) < areaRadius
          : attack === 'charge' || attack === 'lunge' ? Math.hypot(px - enemy.x, py - enemy.y) < 23 + playerRadius : false;
      if (hit && !state.hit && this.scene.desertTerrain.clear(enemy.x, enemy.y, px, py)) {
        this.hurt(enemy.dmg); state.recordHit();
      }
      if (time < state.until) return true;
      if (attack === 'needles') this.fan(enemy, state, champion ? 7 : 3 + this.stage, champion ? 1.8 : .75, 0xc7d29b);
      hint.clear();
      state.recover(time);
      enemy.setVelocity(0, 0);
    }

    if (state.phase === 'recovery' && time >= state.until) {
      state.pursue(time, (champion ? 1900 : 2600) - this.stage * 150);
      enemy.play(`${enemy.dirPrefix()}-move`);
    }
    return true;
  }

  private advanceSandHand(entry: AttackVisual, damage: number, time: number) {
    const { state, hint, trail } = entry;
    const cast = trail!;
    const body = this.scene.player.body as Phaser.Physics.Arcade.Body;
    const { x, y } = body.center;
    const pathing = this.scene.pathing;
    hint.clear();
    while (cast.arrived === undefined && cast.updatedAt < time) {
      const step = Math.min(16, time - cast.updatedAt);
      cast.updatedAt += step;
      const { tip } = cast;
      const targetX = x - tip.x, targetY = y - tip.y;
      const targetDistance = Math.hypot(targetX, targetY);
      const canTrack = !pathing.bodyLineBlocked(tip.x, tip.y, x, y, SAND_TRAIL_RADIUS, SAND_TRAIL_RADIUS);
      if ((canTrack && targetDistance <= 10) || tip.distance >= cast.range) {
        cast.arrived = cast.updatedAt;
        state.x = tip.x;
        state.y = tip.y;
        break;
      }
      if (canTrack) {
        const desired = Math.atan2(targetY, targetX);
        const turn = Math.atan2(Math.sin(desired - cast.angle), Math.cos(desired - cast.angle));
        cast.angle += Phaser.Math.Clamp(turn, -SAND_TRAIL_TURN_RATE * step, SAND_TRAIL_TURN_RATE * step);
      }
      const travel = Math.min(step * SAND_TRAIL_SPEED, cast.range - tip.distance);
      const nextX = tip.x + Math.cos(cast.angle) * travel, nextY = tip.y + Math.sin(cast.angle) * travel;
      if (pathing.bodyLineBlocked(tip.x, tip.y, nextX, nextY, SAND_TRAIL_RADIUS, SAND_TRAIL_RADIUS)) {
        entry.trail = undefined;
        state.recover(time);
        return;
      }
      cast.tip = { x: nextX, y: nextY, distance: tip.distance + travel };
      const last = cast.segments[cast.segments.length - 1];
      if (cast.tip.distance - last.distance >= 5) cast.segments.push(cast.tip);
      while (cast.segments[0].distance < cast.tip.distance - 104) cast.segments.shift();
    }
    if (cast.arrived === undefined) {
      drawSandTrail(hint, cast.segments, cast.tip, cast.angle);
      return;
    }
    const age = (time - cast.arrived) / SAND_HAND_LIFETIME;
    if (age >= 1) {
      entry.trail = undefined;
      state.recover(time);
      return;
    }
    if (age >= .46 && age < .75 && !state.hit
      && Math.hypot(x - state.x, y - state.y) < SAND_HAND_RADIUS + body.width / 2
      && !pathing.bodyLineBlocked(state.x, state.y, x, y, 1, 1)) {
      state.recordHit();
      this.hurt(damage);
    }
    drawSandHand(hint, state.x, state.y, age);
  }

  private moveVector(enemy: Enemy, vx: number, vy: number, delta: number) {
    const body = enemy.body as Phaser.Physics.Arcade.Body;
    const dt = delta / 1000;
    if (this.scene.desertTerrain.clear(body.center.x, body.center.y, body.center.x + vx * dt, body.center.y + vy * dt, body.width / 2, body.height / 2)) enemy.setVelocity(vx, vy);
    else enemy.setVelocity(0, 0);
  }

  private walk(enemy: Enemy, time: number, delta: number) {
    let vx: number, vy: number;
    if (enemy.flying) {
      const dx = this.scene.player.x - enemy.x, dy = this.scene.player.y - enemy.y, d = Math.hypot(dx, dy) || 1;
      vx = dx / d * enemy.speed; vy = dy / d * enemy.speed;
    } else {
      const velocity = this.scene.desertTerrain.velocity(enemy, time, delta);
      vx = velocity.x; vy = velocity.y;
      // Later wraiths use quicksand as a staging point while their next spell charges.
      if (enemy.kind === 'sand_wraith' && this.stage > 0 && time < this.attacks.get(enemy)!.state.nextAttack) {
        const tx = Math.floor(enemy.x / CFG.tile), ty = Math.floor(enemy.y / CFG.tile);
        let best = Infinity;
        for (let y = ty - 5; y <= ty + 5; y++) for (let x = tx - 5; x <= tx + 5; x++) {
          if (gridGet(this.scene.grid, x, y) !== 8) continue;
          const wx = (x + .5) * CFG.tile, wy = (y + .5) * CFG.tile;
          const d = Math.hypot(wx - enemy.x, wy - enemy.y);
          if (d >= best || !this.scene.desertTerrain.clear(enemy.x, enemy.y, wx, wy, 12)) continue;
          best = d; vx = d < 4 ? 0 : (wx - enemy.x) / d * enemy.speed; vy = d < 4 ? 0 : (wy - enemy.y) / d * enemy.speed;
        }
        if (vx === 0 && vy === 0) {
          enemy.lastMovingAt = time; enemy.stuckMsec = 0; enemy.windowStartedAt = time;
        }
      }
    }
    enemy.setVelocity(vx, vy);
    if (enemy.rotates) enemy.rotateToward(vx, vy);
    else enemy.setFlipX(this.scene.player.x < enemy.x);
    const move = `${enemy.dirPrefix()}-move`;
    if (enemy.anims.currentAnim?.key !== move) enemy.play(move);
  }

  update(time: number, delta: number) {
    for (const [enemy, entry] of this.attacks) {
      if (!enemy.active || enemy.dying) { entry.hint.destroy(); this.attacks.delete(enemy); }
    }
    this.shotArt.clear();
    const player = this.scene.player.body as Phaser.Physics.Arcade.Body;
    const radius = Math.max(player.width, player.height) / 2;
    for (let i = this.shots.length - 1; i >= 0; i--) {
      const shot = this.shots[i], x = shot.x + shot.vx * delta / 1000, y = shot.y + shot.vy * delta / 1000;
      const clear = this.scene.desertTerrain.clear(shot.x, shot.y, x, y, shot.radius);
      const hit = clear && segmentDistance(player.center.x, player.center.y, shot.x, shot.y, x, y) < radius + shot.radius;
      if (time >= shot.until || !clear || hit) {
        if (hit) this.hurt(shot.damage);
        this.shots.splice(i, 1); continue;
      }
      shot.x = x; shot.y = y;
      this.shotArt.lineStyle(shot.radius * 1.1, shot.color, .9)
        .lineBetween(x, y, x - shot.vx * .045, y - shot.vy * .045);
      this.shotArt.fillStyle(shot.color).fillCircle(x, y, shot.radius);
    }
  }

  destroy() {
    for (const { hint } of this.attacks.values()) hint.destroy();
    this.attacks.clear(); this.shots = []; this.shotArt.destroy();
  }
}
