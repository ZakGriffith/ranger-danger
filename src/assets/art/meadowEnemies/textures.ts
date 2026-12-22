import type Phaser from 'phaser';
import { add } from '../canvas';
import { MEADOW_ATK_FRAMES, MEADOW_MOVE_FRAMES } from '../meadow';
import { drawSnake } from './snake';
import { drawRat } from './rat';
import { BADGER_ART, BADGER_MOVE_FRAMES, drawBadger } from './badger';
import { meadowEnemyPose, type MeadowEnemyPose } from './pose';

type EnemyArt = (ctx: CanvasRenderingContext2D, pose: MeadowEnemyPose) => void;

export const MEADOW_ENEMY_ART = {
  snake: { scale: 1.25, feetY: 41, frameScale: .45, spriteScale: .5 },
  badger: BADGER_ART,
} as const;

const SPRITE_SIZE = 64;
const ATTACK_PHASES = [0, .35, .56, .71, .9];
const ART = [
  { prefix: 'esnk', draw: drawSnake, x: 30, y: MEADOW_ENEMY_ART.snake.feetY, scale: MEADOW_ENEMY_ART.snake.frameScale },
  { prefix: 'erat', draw: drawRat, x: 30, y: 51, scale: .48 },
  { prefix: 'ebdg', draw: drawBadger, moveFrames: BADGER_MOVE_FRAMES, x: 29, y: MEADOW_ENEMY_ART.badger.feetY, scale: MEADOW_ENEMY_ART.badger.frameScale },
];

function makeMeadowEnemyFrame(art: { draw: EnemyArt; x: number; y: number; scale: number }, pose: MeadowEnemyPose): HTMLCanvasElement {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = SPRITE_SIZE;
  const ctx = canvas.getContext('2d')!;
  ctx.translate(art.x, art.y);
  ctx.scale(art.scale, art.scale);
  art.draw(ctx, pose);
  return canvas;
}

export function generateMeadowEnemyTextures(scene: Phaser.Scene): void {
  for (const art of ART) {
    const moveFrames = art.moveFrames ?? MEADOW_MOVE_FRAMES;
    for (const [index, frame] of moveFrames.entries()) {
      add(scene, `${art.prefix}_${frame}`, makeMeadowEnemyFrame(art, meadowEnemyPose('move', index / moveFrames.length, 0)));
    }
    for (const [index, frame] of MEADOW_ATK_FRAMES.entries()) {
      add(scene, `${art.prefix}_${frame}`, makeMeadowEnemyFrame(art, meadowEnemyPose('attack', ATTACK_PHASES[index])));
    }
  }
  add(scene, 'esnk_move0t', makeMeadowEnemyFrame(ART[0], meadowEnemyPose('move', 0, .75)));
}
