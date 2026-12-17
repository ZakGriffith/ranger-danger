import type Phaser from 'phaser';
import { add } from '../canvas';
import { line, oval, shape, wash } from '../forestEnemies/paint';
import { drawRiverCrab } from './crab';
import { drawOtter, drawSalamander } from './northFalls';
import { drawRiverMink } from './mink';

export const RIVER_WALKER_WIDTH = 128;
export const RIVER_WALKER_HEIGHT = 96;
export const RIVER_WALKER_ORIGIN_Y = 67;

export const RIVER_WALKER_ART = {
  river_crab: { prefix: 'ercrab', scale: .49, paintScale: .86, bodyW: 44, bodyH: 31 },
  mink: { prefix: 'ermink', scale: .39, paintScale: .88, bodyW: 38, bodyH: 24 },
  river_otter: { prefix: 'erotter', scale: .43, paintScale: .9, bodyW: 40, bodyH: 25 },
  giant_salamander: { prefix: 'ersalamander', scale: .55, paintScale: .86, bodyW: 46, bodyH: 30 },
  wild_boar: { prefix: 'erboar', scale: .51, paintScale: 1, bodyW: 48, bodyH: 36 },
};

export type RiverWalkerKind = keyof typeof RIVER_WALKER_ART;
type Pose = 'swim' | 'move' | 'atk' | 'wind' | 'charge' | 'recover';
type Painter = (ctx: CanvasRenderingContext2D, pose: Pose, phase: number) => void;

const TAU = Math.PI * 2;

function boar(ctx: CanvasRenderingContext2D, pose: Pose, phase: number) {
  const running = pose === 'move' || pose === 'charge';
  const stride = running ? Math.sin(phase * TAU) * (pose === 'charge' ? 1.35 : .8) : 0;
  const paw = pose === 'wind' ? Math.sin(phase * TAU) : 0;
  const headDrop = pose === 'wind' ? 7 : pose === 'charge' ? 4 : pose === 'recover' ? 2 : pose === 'atk' ? Math.sin(phase * Math.PI) * 9 : 0;
  line(ctx, '#382a31', 4, p => { p.moveTo(-45, -27); p.quadraticCurveTo(-58, -26, -55, -36); p.quadraticCurveTo(-52, -42, -50, -34); });
  for (const [x, swing, near] of [[-34, -stride, 0], [9, stride, 0], [-23, stride, 1], [19, -stride - paw, 1]]) {
    const foot = x + swing * 11, y = 5 + near * 5 - Math.max(0, swing) * 5;
    shape(ctx, near ? '#705040' : '#45313a', 2.5, p => {
      p.moveTo(x - 10, -26); p.quadraticCurveTo(x + 8, -32, x + 9, -20);
      p.lineTo(foot + 5, y - 5); p.lineTo(foot + 9, y); p.quadraticCurveTo(foot + 1, y + 4, foot - 5, y + 1);
      p.lineTo(foot - 8, y - 8); p.lineTo(x - 10, -18);
    });
    line(ctx, '#342833', 2.2, p => { p.moveTo(foot - 5, y - 1); p.lineTo(foot + 7, y - 1); });
  }
  const coat = wash(ctx, -56, 0, [[0, '#c28d60'], [.34, '#906044'], [.62, '#674039'], [1, '#463039']]);
  shape(ctx, coat, 2.9, p => {
    p.moveTo(-45, -15); p.bezierCurveTo(-56, -28, -47, -43, -31, -46);
    p.quadraticCurveTo(-23, -48, -14, -53); p.lineTo(-15, -49); p.lineTo(-6, -57);
    p.lineTo(-7, -53); p.quadraticCurveTo(1, -60, 8, -62); p.lineTo(5, -55); p.lineTo(17, -61);
    p.lineTo(16, -55); p.lineTo(26, -57); p.lineTo(23, -51);
    p.quadraticCurveTo(36, -52, 36, -32); p.lineTo(29, -8);
    p.quadraticCurveTo(20, -6, 14, -9); p.lineTo(10, -5); p.quadraticCurveTo(1, -6, -4, -11);
    p.quadraticCurveTo(-10, -12, -21, -9); p.quadraticCurveTo(-36, -8, -45, -15);
  });
  shape(ctx, '#ae7b54', 0, p => {
    p.moveTo(-44, -28); p.quadraticCurveTo(-35, -43, -18, -44); p.lineTo(-10, -50); p.lineTo(-11, -46);
    p.lineTo(5, -55); p.lineTo(2, -50); p.lineTo(18, -55); p.quadraticCurveTo(12, -47, 3, -44);
    p.lineTo(10, -44); p.quadraticCurveTo(-5, -39, -15, -36); p.lineTo(-12, -40);
    p.quadraticCurveTo(-29, -37, -44, -28);
  });
  line(ctx, '#674339', 2, p => {
    p.moveTo(-33, -36); p.lineTo(-25, -38); p.moveTo(-36, -29); p.lineTo(-30, -31);
    p.moveTo(-9, -32); p.quadraticCurveTo(-4, -35, 0, -35); p.moveTo(-4, -23); p.lineTo(1, -26);
  });
  shape(ctx, '#5b3a3a', 0, p => {
    p.moveTo(-12, -13); p.quadraticCurveTo(-4, -15, -1, -27); p.lineTo(8, -32); p.lineTo(4, -23);
    p.lineTo(12, -26); p.quadraticCurveTo(7, -13, 13, -10); p.quadraticCurveTo(0, -7, -12, -13);
  });
  ctx.save();
  ctx.translate(0, headDrop);
  shape(ctx, '#d0b187', 1.7, p => {
    p.moveTo(51, -20); p.quadraticCurveTo(58, -26, 57, -32); p.quadraticCurveTo(64, -29, 61, -22);
    p.lineTo(56, -18);
  });
  shape(ctx, coat, 2.6, p => {
    p.moveTo(10, -30); p.quadraticCurveTo(9, -43, 24, -46); p.quadraticCurveTo(37, -47, 44, -35);
    p.quadraticCurveTo(47, -28, 59, -25); p.lineTo(57, -15); p.quadraticCurveTo(48, -7, 33, -12);
    p.quadraticCurveTo(16, -9, 10, -30);
  });
  shape(ctx, '#aa7753', 2.3, p => {
    p.moveTo(18, -34); p.quadraticCurveTo(10, -45, 10, -52); p.quadraticCurveTo(22, -53, 27, -43); p.quadraticCurveTo(26, -38, 18, -34);
  });
  shape(ctx, '#b27b5e', 1.8, p => {
    p.moveTo(52, -26); p.quadraticCurveTo(59, -27, 61, -23); p.lineTo(58, -16); p.quadraticCurveTo(51, -15, 50, -19);
  });
  shape(ctx, '#e5c99b', 2, p => {
    p.moveTo(38, -14); p.quadraticCurveTo(45, -18, 46, -28); p.quadraticCurveTo(50, -30, 50, -25);
    p.quadraticCurveTo(48, -19, 53, -18); p.quadraticCurveTo(52, -9, 43, -9); p.quadraticCurveTo(38, -10, 38, -14);
  });
  oval(ctx, 55, -22, 1.4, 2.1, '#53363a', .25);
  oval(ctx, 59, -22, 1.1, 2, '#53363a', .25);
  shape(ctx, '#613b36', 0, p => {
    p.moveTo(15, -47); p.quadraticCurveTo(24, -45, 22, -38); p.quadraticCurveTo(16, -41, 15, -47);
  });
  line(ctx, '#d59a62', 2, p => { p.moveTo(30, -37); p.quadraticCurveTo(36, -37, 42, -32); });
  shape(ctx, '#2d2328', 0, p => {
    p.moveTo(31, -34); p.quadraticCurveTo(37, -34, 42, -30); p.quadraticCurveTo(34, -24, 31, -34);
  });
  oval(ctx, 36, -30.4, 1.9, 1.7, '#ecb375');
  ctx.restore();
}

const painters: Record<RiverWalkerKind, Painter> = {
  river_crab: (ctx, pose, phase) => drawRiverCrab(ctx, pose === 'atk', phase),
  mink: (ctx, pose, phase) => drawRiverMink(ctx, pose === 'atk', phase),
  river_otter: (ctx, pose, phase) => drawOtter(ctx, pose === 'swim' || pose === 'atk' ? pose : 'move', phase),
  giant_salamander: (ctx, pose, phase) => drawSalamander(ctx, pose === 'swim' || pose === 'atk' ? pose : 'move', phase),
  wild_boar: boar,
};
const motion = { pose: 'move', count: 8, fps: 12, repeat: -1 } as const;
const clips: Record<RiverWalkerKind, readonly { pose: Pose; count: number; fps: number; repeat: number }[]> = {
  river_crab: [motion, { pose: 'atk', count: 7, fps: 12, repeat: 0 }],
  mink: [{ ...motion, fps: 20 }, { pose: 'atk', count: 6, fps: 16, repeat: 0 }],
  river_otter: [{ ...motion, fps: 18 }, { ...motion, pose: 'swim' }, { pose: 'atk', count: 6, fps: 15, repeat: 0 }],
  giant_salamander: [{ ...motion, fps: 9 }, { ...motion, pose: 'swim' }, { pose: 'atk', count: 8, fps: 13, repeat: 0 }],
  wild_boar: [motion, { pose: 'wind', count: 8, fps: 13, repeat: 0 },
    { pose: 'charge', count: 8, fps: 22, repeat: -1 }, { pose: 'recover', count: 1, fps: 1, repeat: 0 }, { pose: 'atk', count: 5, fps: 12, repeat: 0 }],
};

export function generateRiverWalkerTextures(scene: Phaser.Scene) {
  for (const kind of Object.keys(painters) as RiverWalkerKind[]) {
    const { prefix, paintScale } = RIVER_WALKER_ART[kind];
    for (const { pose, count } of clips[kind]) {
      for (let i = 0; i < count; i++) {
        const key = `${prefix}_${pose}${i}`;
        if (scene.textures.exists(key)) continue;
        const canvas = document.createElement('canvas');
        canvas.width = RIVER_WALKER_WIDTH;
        canvas.height = RIVER_WALKER_HEIGHT;
        const ctx = canvas.getContext('2d')!;
        ctx.translate(RIVER_WALKER_WIDTH / 2, RIVER_WALKER_ORIGIN_Y);
        ctx.scale(paintScale, paintScale);
        ctx.lineCap = ctx.lineJoin = 'round';
        painters[kind](ctx, pose, i / count);
        add(scene, key, canvas);
      }
    }
  }
}

export function registerRiverWalkerAnimations(register: (key: string, textureKeys: string[], fps: number, repeat: number) => void) {
  for (const kind of Object.keys(painters) as RiverWalkerKind[]) {
    const { prefix } = RIVER_WALKER_ART[kind];
    for (const { pose, count, fps, repeat } of clips[kind]) {
      register(`${prefix}-${pose}`, Array.from({ length: count }, (_, i) => `${prefix}_${pose}${i}`), fps, repeat);
    }
  }
}
