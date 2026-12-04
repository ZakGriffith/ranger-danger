import Phaser from 'phaser';
import { drawTempleProp, drawTempleVent, drawTempleDartLauncher, drawTempleDart } from './props';
import { drawVentFire, TEMPLE_FIRE_FRAMES } from './fire';
import { drawTempleRotor, TEMPLE_ROTOR_FRAMES, templeRotorKey } from './rotor';
export const TEMPLE_PROP = { width: 88, height: 132, feetY: 118 };
export const TEMPLE_VENT = { width: 64, height: 120, feetY: 94 };
export const templePropKey = (variant: number) => `temple_painted_${variant}`;
export const templeVentKey = (phase: 'dormant' | 'warning' | 'active') => `temple_vent_${phase}`;
export const templeFireKey = (frame: number) => `temple_vent_fire_${frame}`;
export const templeDartLauncherKey = (direction: number, phase: 'dormant' | 'warning' | 'active') => `temple_dart_launcher_${direction}_${phase}`;
export const TEMPLE_DART_KEY = 'temple_dart';

export function registerTempleTextures(scene: Phaser.Scene) {
  const register = (key: string, spec: { width: number; height: number; feetY: number }, paint: (ctx: CanvasRenderingContext2D) => void) => {
    if (scene.textures.exists(key)) return;
    const canvas = document.createElement('canvas'); canvas.width = spec.width * 2; canvas.height = spec.height * 2;
    const ctx = canvas.getContext('2d')!; ctx.scale(2, 2); paint(ctx);
    scene.textures.addCanvas(key, canvas)!.setFilter(Phaser.Textures.FilterMode.LINEAR);
  };
  for (const variant of [0, 1, 2, 4, 5]) register(templePropKey(variant), TEMPLE_PROP,
    ctx => drawTempleProp(ctx, TEMPLE_PROP.width / 2, TEMPLE_PROP.feetY, variant));
  for (let frame = 0; frame < TEMPLE_ROTOR_FRAMES; frame++) {
    register(templeRotorKey(frame / TEMPLE_ROTOR_FRAMES * Math.PI * 2), TEMPLE_PROP,
      ctx => drawTempleRotor(ctx, TEMPLE_PROP.width / 2, TEMPLE_PROP.feetY, frame));
  }
  for (const phase of ['dormant', 'warning', 'active'] as const) {
    for (let direction = 0; direction < 4; direction++) register(templeDartLauncherKey(direction, phase), TEMPLE_PROP,
      ctx => drawTempleDartLauncher(ctx, TEMPLE_PROP.width / 2, TEMPLE_PROP.feetY, direction, phase));
    register(templeVentKey(phase), TEMPLE_VENT,
      ctx => drawTempleVent(ctx, TEMPLE_VENT.width / 2, TEMPLE_VENT.feetY, phase));
  }
  for (let frame = 0; frame < TEMPLE_FIRE_FRAMES; frame++) {
    register(templeFireKey(frame), TEMPLE_VENT, ctx => {
      ctx.translate(TEMPLE_VENT.width / 2, TEMPLE_VENT.feetY);
      drawVentFire(ctx, frame);
    });
  }
  register(TEMPLE_DART_KEY, { width: 40, height: 16, feetY: 8 }, drawTempleDart);
}
