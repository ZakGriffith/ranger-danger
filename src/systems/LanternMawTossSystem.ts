import Phaser from 'phaser';
import { LANTERN_MAW_THROW_RELEASE_POINT } from '../assets/art/infectedEnemies/lanternMaw';
import { LANTERN_MAW_THROW_FRAME_MS, LANTERN_MAW_THROW_FRAMES, LANTERN_MAW_THROW_RELEASE_MS } from '../assets/art/infectedEnemies/lanternMawThrow';
import { POISON_SMOKE_DEPTH } from '../assets/art/poisonSmoke';
import { CFG } from '../config';
import { createTargetCue, paintLandingCue } from '../assets/art/impactWarning';
import type { Boss } from '../entities/Boss';
import type { GameScene } from '../scenes/GameScene';
import { gooFlightMs, LANTERN_MAW_GOO_RADIUS } from './ToadPoisonSystem';

const THROW_ANIMATION_MS = LANTERN_MAW_THROW_FRAMES.length * LANTERN_MAW_THROW_FRAME_MS;

type Windup = {
  x: number;
  y: number;
  releaseAt: number;
  cue: Phaser.GameObjects.Graphics;
  onBossDestroyed: () => void;
};

export class LanternMawTossSystem {
  private readonly windups = new WeakMap<Boss, Windup>();

  constructor(private readonly scene: GameScene) {}

  tryStart(boss: Boss, time: number, x: number, y: number, distance: number): boolean {
    const { lanternMawThrowMinRange, lanternMawThrowMaxRange, lanternMawThrowCooldown } = CFG.infected;
    if (time < boss.nextGooThrow || distance < lanternMawThrowMinRange || distance > lanternMawThrowMaxRange) return false;

    const cue = createTargetCue(this.scene, 'lantern-maw-goo-target', x, y);
    paintLandingCue(cue, LANTERN_MAW_GOO_RADIUS, POISON_SMOKE_DEPTH, 0);
    const onBossDestroyed = () => {
      this.windups.delete(boss);
      cue.destroy();
    };
    boss.once(Phaser.GameObjects.Events.DESTROY, onBossDestroyed);
    this.windups.set(boss, { x, y, releaseAt: time + LANTERN_MAW_THROW_RELEASE_MS, cue, onBossDestroyed });
    boss.beginGooThrow(time + THROW_ANIMATION_MS, time + lanternMawThrowCooldown);
    boss.setVelocity(0, 0).setFlipX(x < boss.x).play('iboss-throw');
    return true;
  }

  update(boss: Boss, time: number): void {
    const windup = this.windups.get(boss);
    if (windup) {
      const anchor = LANTERN_MAW_THROW_RELEASE_POINT;
      const localX = (boss.flipX ? boss.width - anchor.x : anchor.x) - boss.displayOriginX;
      const transform = boss.getWorldTransformMatrix();
      const tip = transform.transformPoint(localX, anchor.y - boss.displayOriginY);
      const ground = transform.transformPoint(localX, anchor.groundY - boss.displayOriginY);
      const { releaseAt, x, y, cue } = windup;
      if (time < releaseAt) {
        const flight = gooFlightMs(Math.hypot(x - tip.x, y - ground.y));
        const elapsed = LANTERN_MAW_THROW_RELEASE_MS - (releaseAt - time);
        paintLandingCue(cue, LANTERN_MAW_GOO_RADIUS, POISON_SMOKE_DEPTH, elapsed / (LANTERN_MAW_THROW_RELEASE_MS + flight));
        return;
      }
      boss.off(Phaser.GameObjects.Events.DESTROY, windup.onBossDestroyed);
      this.windups.delete(boss);
      this.scene.toadPoison.spawnLanternMawGoo(tip.x, tip.y, ground.y, x, y, cue, LANTERN_MAW_THROW_RELEASE_MS);
    }
    if (time >= boss.stateEnd) {
      boss.finishGooThrow();
      boss.play('iboss-idle');
    }
  }
}
