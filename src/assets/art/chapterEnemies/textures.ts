import type Phaser from 'phaser';
import { CHAPTER_ENEMIES, type ChapterEnemy } from '../../../state/chapterEnemies';
import { drawHunter } from './hunters';
import { drawImp, drawOwl } from './scouts';
import { drawMammoth } from './mammoth';
import { drawMoth, drawDrake } from './fliers';
import { drawKnight } from './knight';
import { brushes, pose, type Brush, type Motion } from './paint';

type Art = {
  draw: (b: Brush, motion: Motion) => void;
  scale: number;
  width: number;
  height: number;
  cycles: number;
};

export const CHAPTER_ART: Record<ChapterEnemy, Art> = {
  snow_owl: { draw: drawOwl, scale: .39, width: 40, height: 38, cycles: 2.8 },
  cinder_imp: { draw: drawImp, scale: .38, width: 43, height: 38, cycles: 2.6 },
  sun_jackal: { draw: (b,m) => drawHunter(b,m,false), scale: .33, width: 48, height: 38, cycles: 2.45 },
  rot_moth: { draw: drawMoth, scale: .36, width: 40, height: 38, cycles: 3.3 },
  frost_lynx: { draw: (b,m) => drawHunter(b,m,true), scale: .36, width: 48, height: 36, cycles: 2.25 },
  woolly_mammoth: { draw: drawMammoth, scale: .47, width: 52, height: 42, cycles: 1.55 },
  ember_drake: { draw: drawDrake, scale: .4, width: 44, height: 36, cycles: 2.5 },
  basalt_knight: { draw: drawKnight, scale: .47, width: 42, height: 40, cycles: 1.45 },
};

export const FRAME_WIDTH = 144;
export const FRAME_HEIGHT = 128;
export const MOVE_COUNT = 12;
export const ATTACK_COUNT = 10;
export const ATTACK_FPS = 15;

export function drawChapterEnemy(ctx: CanvasRenderingContext2D, kind: ChapterEnemy, phase: number, attacking: boolean) {
  ctx.save();
  ctx.translate(FRAME_WIDTH / 2, CHAPTER_ENEMIES[kind].flying ? 64 : 91);
  CHAPTER_ART[kind].draw(brushes(ctx), pose(phase, attacking));
  ctx.restore();
}

export function ensureChapterArt(scene: Phaser.Scene, kind: ChapterEnemy) {
  if (scene.anims.exists(`${kind}-move`)) return;
  for (const [action, count, frameRate] of [
    ['move', MOVE_COUNT, MOVE_COUNT * CHAPTER_ART[kind].cycles],
    ['atk', ATTACK_COUNT, ATTACK_FPS],
  ] as const) {
    const frames = Array.from({ length: count }, (_, i) => {
      const key = `${kind}_${action}${i}`;
      const canvas = document.createElement('canvas');
      canvas.width = FRAME_WIDTH;
      canvas.height = FRAME_HEIGHT;
      drawChapterEnemy(canvas.getContext('2d')!, kind, i / count, action === 'atk');
      scene.textures.addCanvas(key, canvas);
      return { key };
    });
    scene.anims.create({ key: `${kind}-${action}`, frames, frameRate, repeat: action === 'move' ? -1 : 0 });
  }
}
