import type Phaser from 'phaser';
import { add } from './canvas';
import { drawScorpion, drawScarab, drawSandMite, drawDuneStrider } from './desertEnemies/arthropods';
import { drawBehemoth } from './desertEnemies/behemoth';
import { drawCactus } from './desertEnemies/cactus';
import { drawWraith } from './desertEnemies/wraith';
import { drawGuardian } from './desertEnemies/guardian';
import { drawSunMote } from './desertEnemies/sunMote';

export const DESERT_ART = [
  ['scorpion', 'escp'], ['boss_scorpion', 'ebsc'], ['scarab', 'esrb'], ['sand_mite', 'esmt'],
  ['cactus_hopper', 'echp'], ['dune_strider', 'edst'], ['sand_wraith', 'eswr'],
  ['temple_guardian', 'etgd'], ['sun_mote', 'esun'], ['dune_behemoth', 'edbh'],
] as const;
export type DesertCreature = typeof DESERT_ART[number][0];

export type DesertChampionArt = 'normal' | 'ironback' | 'ancient';
const MINI_ART = [
  ['scarab', 'edironback', 'ironback'],
  ['cactus_hopper', 'eancient_cactus', 'ancient'],
] as const;
const ALL_ART: readonly (readonly [DesertCreature, string, DesertChampionArt])[] = [
  ...DESERT_ART.map(([kind, prefix]) => [kind, prefix, 'normal'] as const), ...MINI_ART,
];

export function drawDesertCreature(ctx: CanvasRenderingContext2D, kind: DesertCreature, phase: number, attack = false, champion: DesertChampionArt = 'normal') {
  const action = attack ? 'attack' : 'move';
  const scale = kind === 'dune_behemoth' || kind === 'sand_wraith' ? .39 : .43;
  const overhead = kind === 'scorpion' || kind === 'boss_scorpion' || kind === 'scarab';
  ctx.save(); ctx.translate(48, overhead ? 48 : 74); ctx.scale(scale, scale); ctx.lineCap = ctx.lineJoin = 'round';
  switch (kind) {
    case 'scorpion': case 'boss_scorpion': drawScorpion(ctx, action, phase, kind === 'boss_scorpion'); break;
    case 'scarab': drawScarab(ctx, action, phase, champion === 'ironback'); break;
    case 'sand_mite': drawSandMite(ctx, action, phase); break;
    case 'cactus_hopper': drawCactus(ctx, action, phase, champion === 'ancient'); break;
    case 'dune_strider': drawDuneStrider(ctx, action, phase); break;
    case 'sand_wraith': drawWraith(ctx, action, phase); break;
    case 'temple_guardian': drawGuardian(ctx, action, phase); break;
    case 'sun_mote': drawSunMote(ctx, action, phase); break;
    case 'dune_behemoth': drawBehemoth(ctx, action, phase); break;
  }
  ctx.restore();
}

export function desertEnemyFrame(kind: DesertCreature, phase: number, attack = false, alpha = 1, champion: DesertChampionArt = 'normal', resolution = 1): HTMLCanvasElement {
  const canvas = document.createElement('canvas'); canvas.width = canvas.height = 96 * resolution;
  const ctx = canvas.getContext('2d')!; ctx.scale(resolution, resolution); ctx.globalAlpha = alpha;
  drawDesertCreature(ctx, kind, phase, attack, champion);
  return canvas;
}

export function generateDesertEnemyTextures(scene: Phaser.Scene) {
  for (const [kind, prefix, champion] of ALL_ART) {
    for (let i = 0; i < 8; i++) add(scene, `${prefix}_move${i}`, desertEnemyFrame(kind, i / 8, false, 1, champion));
    for (let i = 0; i < 6; i++) add(scene, `${prefix}_atk${i}`, desertEnemyFrame(kind, i / 6, true, 1, champion));
    if (kind === 'cactus_hopper') for (let i = 0; i < 6; i++) {
      const canvas = document.createElement('canvas'); canvas.width = canvas.height = 96;
      const ctx = canvas.getContext('2d')!; ctx.translate(0, -Math.sin(i / 5 * Math.PI) * 12);
      drawDesertCreature(ctx, kind, i / 5, true, champion);
      add(scene, `${prefix}_hop${i}`, canvas);
    }
    add(scene, `${prefix}_hit`, desertEnemyFrame(kind, 0, false, 1, champion));
    for (let i = 0; i < 4; i++) add(scene, `${prefix}_die${i}`, desertEnemyFrame(kind, .5, false, 1 - i / 4, champion));
  }
}

export function registerDesertEnemyAnimations(scene: Phaser.Scene) {
  for (const [kind, prefix] of ALL_ART) {
    if (kind === 'cactus_hopper') {
      if (scene.anims.exists(`${prefix}-hop`)) scene.anims.remove(`${prefix}-hop`);
      scene.anims.create({ key: `${prefix}-hop`, frames: Array.from({ length: 6 }, (_, i) => ({ key: `${prefix}_hop${i}` })), frameRate: 17, repeat: 0 });
    }
    for (const [action, count, rate, repeat] of [['move', 8, 16, -1], ['atk', 6, 9, 0], ['hit', 1, 10, 0], ['die', 4, 10, 0]] as const) {
      const key = `${prefix}-${action}`;
      if (scene.anims.exists(key)) scene.anims.remove(key);
      scene.anims.create({ key, frames: Array.from({ length: count }, (_, i) => ({ key: `${prefix}_${action === 'hit' ? 'hit' : action + i}` })), frameRate: rate, repeat });
    }
  }
}
