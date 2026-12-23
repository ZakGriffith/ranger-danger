import { Enemy, type EnemyKind } from '../entities/Enemy';
import { applyEnemySize, randomEnemySize } from '../entities/enemySize';
import { Coin } from '../entities/Coin';
import { Shadow } from '../entities/Shadow';
import { DesertFinaleState } from '../state/DesertFinaleState';
import type { GameScene } from '../scenes/GameScene';
import type Phaser from 'phaser';
import { CFG } from '../config';
import { DEBUG } from '../debug.config';
import { gridGet } from './Pathfinding';

const GUARDIAN_VIEW_INSET = 32;
const GUARDIAN_RECALL_MS = 6000;

const CHAMPIONS: readonly { kind: EnemyKind; name: string; hp: number; speed: number; prefix: string }[] = [
  { kind: 'scarab', name: 'IRONBACK SCARAB', hp: 240, speed: 30, prefix: 'edironback' },
  { kind: 'cactus_hopper', name: 'ANCIENT CACTUS', hp: 290, speed: 24, prefix: 'eancient_cactus' },
  { kind: 'dune_behemoth', name: 'DUNE BEHEMOTH', hp: 360, speed: 22, prefix: 'edbh' },
];

export class DesertEncounterSystem {
  private state = new DesertFinaleState();
  private bar: Phaser.GameObjects.Graphics;
  private title: Phaser.GameObjects.Text;
  private nextSpawnAttemptAt = 0;
  private nextRecallAt = 0;

  constructor(private scene: GameScene) {
    this.bar = scene.add.graphics().setDepth(1500);
    this.title = scene.add.text(0, 0, '', { fontFamily: 'monospace', fontSize: '11px', color: '#f2d797', stroke: '#28231d', strokeThickness: 3 })
      .setOrigin(.5, 1).setDepth(1501).setVisible(false);
  }

  holdWaveEnd(): boolean {
    const scene = this.scene;
    if (this.state.wave !== scene.waveState.wave) {
      this.state.beginWave(scene.waveState.wave);
      this.nextSpawnAttemptAt = 0;
    }
    if (this.state.phase === 'complete') return false;
    if (this.state.phase === 'ready') {
      const live = (scene.enemies.getChildren() as Enemy[]).some(e => e.active && !e.dying);
      if (live || scene.vTime < this.nextSpawnAttemptAt) return true;
      const ordinaryWave = scene.waveState.wave - Math.floor((scene.waveState.wave + 1) / 3);
      const champion = CHAMPIONS[(ordinaryWave + scene.levelId - 6) % CHAMPIONS.length];
      const enemy = new Enemy(scene, scene.player.x, scene.player.y, champion.kind, 1);
      scene.spawn.applyEnemyDifficulty(enemy);
      const growth = 1 + scene.waveState.wave * .13 + Math.max(0, scene.levelId - 6) * .2;
      enemy.hp = enemy.maxHp = Math.round(champion.hp * growth * scene.enemyHpMult);
      enemy.speed = champion.speed * scene.enemySpeedMult;
      enemy.dmg = Math.round(enemy.dmg * 1.4);
      enemy.desertChampion = champion.name;
      enemy.noCoinDrop = true;
      enemy.desertChampionPrefix = champion.prefix;
      enemy.play(`${champion.prefix}-move`);
      enemy.setScale(enemy.scaleX * 1.6);
      const body = enemy.body as Phaser.Physics.Arcade.Body;
      const bodyCenterY = champion.kind === 'scarab' ? 48 : 60;
      body.setSize(28 / enemy.scaleX, 24 / enemy.scaleY).setOffset(48 - 14 / enemy.scaleX, bodyCenterY - 12 / enemy.scaleY);
      applyEnemySize(enemy, randomEnemySize());
      if (!this.repositionGuardian(enemy, scene.vTime)) {
        enemy.destroy();
        this.nextSpawnAttemptAt = scene.vTime + 750;
        scene.hud.syncCountdown(`MOVE TO OPEN GROUND — ${champion.name}`, '#e6be7b');
        return true;
      }
      enemy.shadow?.destroy();
      enemy.shadow = Shadow.fromSprite(scene, enemy, enemy.texture.key, { contact: enemy.usesContactShadow });
      scene.enemies.add(enemy);
      this.state.start(enemy);
      this.title.setText(champion.name).setVisible(true);
      scene.hud.syncCountdown(`${champion.name} — WAVE GUARDIAN`, '#e6be7b');
    }
    const enemy = this.state.enemy!;
    if (enemy.active && !enemy.dying) return true;
    if (enemy.hp <= 0) {
      const gold = 30 + scene.waveState.wave * 6 + Math.max(0, scene.levelId - 6) * 12;
      // A guardian can die in terrain the ranger cannot enter; deliver that bounty at the ranger's feet.
      const onQuicksand = gridGet(scene.grid, Math.floor(enemy.x / CFG.tile), Math.floor(enemy.y / CFG.tile)) === 8;
      const drop = onQuicksand ? scene.player : enemy;
      for (let i = 0; i < 10; i++) {
        const angle = i * Math.PI / 5;
        const coin = new Coin(scene, drop.x + Math.cos(angle) * 18, drop.y + Math.sin(angle) * 12, 'gold');
        coin.value = Math.floor(gold / 10) + (i < gold % 10 ? 1 : 0);
        scene.coins.add(coin);
      }
    }
    this.state.complete(); this.bar.clear(); this.title.setVisible(false);
    return false;
  }

  private guardianInView(x: number, y: number) {
    const view = this.scene.cameras.main.worldView;
    return x >= view.left + GUARDIAN_VIEW_INSET && x <= view.right - GUARDIAN_VIEW_INSET
      && y >= view.top + GUARDIAN_VIEW_INSET && y <= view.bottom - GUARDIAN_VIEW_INSET;
  }

  repositionGuardian(enemy: Enemy, time: number): boolean {
    const { player, pathing, desertTerrain, waveState } = this.scene;
    const body = enemy.body as Phaser.Physics.Arcade.Body;
    const playerBody = player.body as Phaser.Physics.Arcade.Body;
    body.updateFromGameObject();
    const offsetX = enemy.x - body.center.x, offsetY = enemy.y - body.center.y;
    const halfW = body.width / 2 + .5, halfH = body.height / 2 + .5;
    const minimumDistance = Math.hypot(halfW + playerBody.width / 2, halfH + playerBody.height / 2) + 8;
    const origin = playerBody.center, t = CFG.tile;
    const angle = waveState.wave * 2.4 + .7;
    const wantedX = origin.x + Math.cos(angle) * 184, wantedY = origin.y + Math.sin(angle) * 184;
    const center = pathing.worldToTile(origin.x, origin.y);
    let best: { x: number; y: number } | undefined;
    let bestRank = Infinity, bestDistance = Infinity;
    for (let ty = center.y - 7; ty <= center.y + 7; ty++) {
      for (let tx = center.x - 7; tx <= center.x + 7; tx++) {
        const x = (tx + .5) * t, y = (ty + .5) * t;
        const spriteX = x + offsetX, spriteY = y + offsetY;
        const distance = Math.hypot(x - origin.x, y - origin.y);
        if (distance < minimumDistance || !this.guardianInView(spriteX, spriteY)
          || pathing.bodyLineBlocked(x, y, x, y, halfW, halfH)) continue;
        const direct = !pathing.bodyLineBlocked(x, y, origin.x, origin.y, halfW, halfH);
        const attackLine = direct || desertTerrain.clear(spriteX, spriteY, player.x, player.y);
        const rank = (direct ? 0 : attackLine ? 2 : 4) + (distance < 64 ? 1 : 0);
        const offset = attackLine ? Math.hypot(x - wantedX, y - wantedY) : distance;
        if (rank > bestRank || (rank === bestRank && offset >= bestDistance)) continue;
        best = { x: spriteX, y: spriteY };
        bestRank = rank;
        bestDistance = offset;
      }
    }
    this.nextRecallAt = time + GUARDIAN_RECALL_MS;
    enemy.stuckMsec = 0;
    if (best) {
      body.reset(best.x, best.y);
      body.updateFromGameObject();
      // Arcade's post-update would otherwise add the resized body's offset to the sprite.
      body.prevFrame.copy(body.position);
      enemy.path = [];
      enemy.pathIdx = 0;
      enemy.lastPath = -Infinity;
    }
    enemy.lastMovingAt = time;
    enemy.prevX = enemy.windowStartX = enemy.x;
    enemy.prevY = enemy.windowStartY = enemy.y;
    enemy.windowStartedAt = time;
    return best !== undefined;
  }

  update() {
    const enemy = this.state.enemy;
    this.bar.clear();
    if (!enemy || !enemy.active || enemy.dying) { this.title.setVisible(false); return; }
    const time = this.scene.vTime;
    if (this.guardianInView(enemy.x, enemy.y)) this.nextRecallAt = time + GUARDIAN_RECALL_MS;
    else if (!DEBUG.disableStuckRecovery && time >= this.nextRecallAt && !this.scene.desertCombat.isActing(enemy)) {
      this.repositionGuardian(enemy, time);
    }
    const y = enemy.y - enemy.displayHeight * .48 - 10;
    this.title.setPosition(enemy.x, y - 6);
    this.bar.fillStyle(0x292321, .9).fillRoundedRect(enemy.x - 39, y, 78, 7, 2);
    this.bar.fillStyle(0xcba75d).fillRoundedRect(enemy.x - 38, y + 1, 76 * Math.max(0, enemy.hp / enemy.maxHp), 5, 1);
  }

  destroy() { this.bar.destroy(); this.title.destroy(); }
}
