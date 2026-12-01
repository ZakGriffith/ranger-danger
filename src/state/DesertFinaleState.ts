import type { Enemy } from '../entities/Enemy';

export class DesertFinaleState {
  phase: 'ready' | 'fighting' | 'complete' = 'ready';
  wave = -1;
  enemy: Enemy | null = null;

  beginWave(wave: number) { this.wave = wave; this.phase = 'ready'; this.enemy = null; }
  start(enemy: Enemy) { this.enemy = enemy; this.phase = 'fighting'; }
  complete() { this.phase = 'complete'; this.enemy = null; }
}
