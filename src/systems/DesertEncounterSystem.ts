import { Enemy, type EnemyKind } from '../entities/Enemy';
import { Coin } from '../entities/Coin';
import { Shadow } from '../entities/Shadow';
import { DesertFinaleState } from '../state/DesertFinaleState';
import type { GameScene } from '../scenes/GameScene';
import type Phaser from 'phaser';
import { CFG } from '../config';
import { gridGet } from './Pathfinding';

const CHAMPIONS: readonly { kind: EnemyKind; name: string; hp: number; speed: number; prefix: string }[] = [
  { kind: 'scarab', name: 'IRONBACK SCARAB', hp: 240, speed: 30, prefix: 'edironback' },
  { kind: 'cactus_hopper', name: 'ANCIENT CACTUS', hp: 290, speed: 24, prefix: 'eancient_cactus' },
  { kind: 'dune_behemoth', name: 'DUNE BEHEMOTH', hp: 360, speed: 22, prefix: 'edbh' },
];

export class DesertEncounterSystem {
  private state = new DesertFinaleState();
  private bar: Phaser.GameObjects.Graphics;
  private title: Phaser.GameObjects.Text;

  constructor(private scene: GameScene) {
    this.bar = scene.add.graphics().setDepth(1500);
    this.title = scene.add.text(0, 0, '', { fontFamily: 'monospace', fontSize: '11px', color: '#f2d797', stroke: '#28231d', strokeThickness: 3 })
      .setOrigin(.5, 1).setDepth(1501).setVisible(false);
  }

  holdWaveEnd(): boolean {
    const scene = this.scene;
    if (this.state.wave !== scene.waveState.wave) this.state.beginWave(scene.waveState.wave);
    if (this.state.phase === 'complete') return false;
    if (this.state.phase === 'ready') {
      const live = (scene.enemies.getChildren() as Enemy[]).some(e => e.active && !e.dying);
      if (live) return true;
      const ordinaryWave = scene.waveState.wave - Math.floor((scene.waveState.wave + 1) / 3);
      const champion = CHAMPIONS[(ordinaryWave + scene.levelId - 6) % CHAMPIONS.length];
      const angle = scene.waveState.wave * 2.4 + .7;
      const point = scene.desertTerrain.safePoint(scene.player.x + Math.cos(angle) * 290, scene.player.y + Math.sin(angle) * 220);
      const enemy = new Enemy(scene, point.x, point.y, champion.kind);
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
      scene.desertTerrain.alignSpawn(enemy);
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

  update() {
    const enemy = this.state.enemy;
    this.bar.clear();
    if (!enemy || !enemy.active || enemy.dying) { this.title.setVisible(false); return; }
    const y = enemy.y - enemy.displayHeight * .48 - 10;
    this.title.setPosition(enemy.x, y - 6);
    this.bar.fillStyle(0x292321, .9).fillRoundedRect(enemy.x - 39, y, 78, 7, 2);
    this.bar.fillStyle(0xcba75d).fillRoundedRect(enemy.x - 38, y + 1, 76 * Math.max(0, enemy.hp / enemy.maxHp), 5, 1);
  }

  destroy() { this.bar.destroy(); this.title.destroy(); }
}
