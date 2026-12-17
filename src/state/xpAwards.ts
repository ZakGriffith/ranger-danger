import type { GameScene } from '../scenes/GameScene';
import { getRegistry } from '../core/registry';
import { getEvents, type XpBreakdown } from '../core/events';
import { hasMedal, LEVELS, MEDAL_COLORS, type Chapter, type Difficulty, type MedalStore } from '../levels';
import type { AddXpResult } from './PlayerProgressState';

const FIRST_CLEAR: Record<Chapter, number> = {
  woodlands: 50, river: 75, desert: 100, infected: 125, ice: 150, lava: 175,
};
const MEDAL_XP = { easy: 50, medium: 100, hard: 150, oneHP: 200 };

function breakdown(rows: XpBreakdown['rows']): XpBreakdown {
  return { rows: rows.filter(r => r.value > 0), total: rows.reduce((sum, r) => sum + r.value, 0) };
}

type Mission = Pick<GameScene, 'levelId' | 'levelWaveCount' | 'levelWaveSize'>
  & { waveState: { wave: number; waveKills: number };
      bossState: { boss: { hp: number; maxHp: number } | null } };

export function campaignXp(scene: Mission, difficulty: Exclude<Difficulty, 'endless'>,
  won: boolean, medals: MedalStore, previousBest: number) {
  const level = LEVELS.find(l => l.id === scene.levelId)!;
  const { waveState, bossState } = scene;
  const doubleBoss = level.biome === 'castle' || level.biome === 'desert';
  const waveCount = level.biome === 'castle' ? 4 : scene.levelWaveCount;
  const waveOnly = level.completion === 'waves';
  const waveBudget = waveOnly ? 100 : 60;
  const fraction = Math.min(1, waveState.waveKills / scene.levelWaveSize);
  const waves = won ? waveBudget
    : Math.floor(waveBudget * Math.min(1, (waveState.wave + fraction) / waveCount));
  const boss = bossState.boss;
  const damage = boss ? 1 - Math.max(0, boss.hp) / boss.maxHp : 0;
  const pastMidpoint = waveState.wave >= waveCount / 2;
  const bossFraction = doubleBoss ? ((pastMidpoint ? 1 : 0) + damage) / 2 : damage;
  const bosses = waveOnly ? 0 : won ? 40 : Math.floor(40 * bossFraction);
  const progress = waves + bosses;
  const earned = !!medals[level.id]?.[difficulty];
  // A pre-existing medal proves full progress, even on saves predating checkpoints.
  const best = earned ? 100 : previousBest;
  // In a two-boss mission XP 31–50 and 81–100 come from bosses. Split the
  // unclaimed stretch at those boundaries so retries credit the right rows.
  const bossAt = (n: number) => doubleBoss
    ? Math.min(20, Math.max(0, n - 30)) + Math.max(0, n - 80)
    : Math.max(0, n - waveBudget);
  const bossGain = Math.max(0, bossAt(progress) - bossAt(best));
  const gain = Math.max(0, progress - best);
  const first = won && !hasMedal(medals, level.id);
  const completesChapter = first && LEVELS.every(other =>
    other.chapter !== level.chapter || other.id === level.id || hasMedal(medals, other.id));
  const xp = breakdown([
    { label: 'Wave progress', value: gain - bossGain },
    { label: won ? (doubleBoss ? 'Bosses defeated' : 'Boss defeated') : 'Boss progress', value: bossGain },
    { label: 'Victory', value: won ? 50 : 0 },
    { label: 'New ' + MEDAL_COLORS[difficulty].label.toLowerCase() + ' medal', value: won && !earned ? MEDAL_XP[difficulty] : 0 },
    { label: 'First clear', value: first ? FIRST_CLEAR[level.chapter] : 0 },
    { label: 'Chapter complete', value: completesChapter ? 50 : 0 },
  ]);
  return { xp, progress };
}

export function endlessWaveXp(waveJustCleared: number): XpBreakdown {
  return breakdown([{ label: 'Endless waves', value: waveJustCleared < 20 ? 30 : 8 }]);
}

export function awardXp(scene: GameScene, xp: XpBreakdown, record?: { key: string; value: number }): AddXpResult {
  const progress = getRegistry(scene.game).get('playerProgress');
  const result = progress.addXp(xp.total, record);
  getEvents(scene.game.events).emit('xp-gained', xp);
  if (result.leveled) {
    getEvents(scene.game.events).emit('level-up', {
      oldLevel: result.oldLevel, newLevel: result.newLevel, unlocked: result.unlocked,
    });
  }
  return result;
}
