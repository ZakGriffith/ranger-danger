import Phaser from 'phaser';
import { getRegistry } from '../core/registry';
import type { GameScene } from '../scenes/GameScene';
import { emptyTowerXp } from '../state/TowerProgressState';
import { getEvents } from '../core/events';
import type { TowerKind } from '../state/towers';

export class TowerProgressSystem {
  readonly gained = emptyTowerXp();
  private dirty = false;

  constructor(private scene: GameScene) {
    // A lightning pulse can hit an entire wave. Batch storage writes across hits.
    scene.time.addEvent({ delay: 2000, loop: true, callback: this.flush });
    window.addEventListener('pagehide', this.flush);
    scene.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      this.flush();
      window.removeEventListener('pagehide', this.flush);
    });
  }

  readonly flush = () => {
    if (!this.dirty) return;
    getRegistry(this.scene.game).get('playerProgress').save();
    this.dirty = false;
  };

  credit(kind: TowerKind, before: number, after: number) {
    const progress = getRegistry(this.scene.game).get('playerProgress').towers;
    const previous = progress.tier(kind);
    const gained = progress.recordHit(kind, before, after);
    if (!gained) return;
    this.gained[kind] += gained;
    this.dirty = true;
    const tier = progress.tier(kind);
    if (tier !== 1 && tier !== previous) {
      this.flush();
      getEvents(this.scene.game.events).emit('tower-tier-unlocked', kind, tier);
    }
  }
}
