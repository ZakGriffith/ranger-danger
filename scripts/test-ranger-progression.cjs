const assert = require('node:assert/strict');
const fs = require('node:fs');
const { test } = require('node:test');
const ts = require('typescript');

require.extensions['.ts'] = (module, filename) => {
  const { outputText } = ts.transpileModule(fs.readFileSync(filename, 'utf8'), {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020 },
  });
  module._compile(outputText, filename);
};

const { PlayerProgressState } = require('../src/state/PlayerProgressState.ts');
const { PlayerUpgradeState, UPGRADABLE_STATS, emptyPoints } = require('../src/state/PlayerUpgradeState.ts');
const { campaignXp, endlessWaveXp } = require('../src/state/xpAwards.ts');
const { LEVELS } = require('../src/levels.ts');
const store = new Map();
global.localStorage = { getItem: key => store.get(key), setItem: (key, value) => store.set(key, value) };

function mission(levelId, wave = 0, waveKills = 0, hp = null) {
  const level = LEVELS.find(l => l.id === levelId);
  return {
    levelId, levelWaveCount: level.waveCount ?? 2, levelWaveSize: 100, waveState: { wave, waveKills },
    bossState: { boss: hp === null ? null : { hp, maxHp: 100 } },
  };
}

test('existing ranks give points, free respec conserves the budget and a reload preserves choices', () => {
  store.set('td_player_progress', JSON.stringify({ v: 1, totalXp: 1000 }));
  const progress = PlayerProgressState.load();
  assert.equal(progress.availablePoints, 5);
  assert.ok(progress.isUnlocked('tower_arrow_tier3'));
  const draft = { ...emptyPoints(), atkPower: 4, atkRange: 1 };
  assert.ok(progress.allocate(draft));
  assert.equal(progress.availablePoints, 0);
  assert.equal(progress.allocate({ ...draft, runSpeed: 1 }), false);
  for (const invalid of [-1, 1.5, 5]) assert.equal(progress.allocate({ ...emptyPoints(), atkPower: invalid }), false);
  assert.deepEqual(PlayerProgressState.load().points, draft);
  assert.ok(progress.allocate({ ...emptyPoints(), atkSpeed: 2 }));
  assert.equal(PlayerProgressState.load().availablePoints, 3);
  progress.wipe();
  assert.deepEqual(PlayerProgressState.load().points, emptyPoints());
});

test('the planned campaign on Easy can fully train all four stats without grinding', () => {
  const progress = new PlayerProgressState();
  const medals = {};
  for (const level of LEVELS) {
    const { xp } = campaignXp(mission(level.id), 'easy', true, medals, 0);
    progress.addXp(xp.total);
    medals[level.id] = { easy: true };
  }
  assert.equal(progress.totalXp, 7800);
  assert.equal(progress.level, 16);
  const full = { atkSpeed: 4, atkPower: 4, atkRange: 4, runSpeed: 4 };
  assert.ok(progress.allocate(full));
  progress.addXp(5000);
  assert.equal(progress.availablePoints, 0);
  const run = new PlayerUpgradeState();
  run.reset(progress.points);
  for (const stat of UPGRADABLE_STATS) assert.equal(run.multiplier(stat), 1.2);
  assert.ok(run.tryBuy('atkPower', { money: 20 }));
  assert.equal(run.multiplier('atkPower'), 1.4);
  run.reset(progress.points);
  assert.equal(run.multiplier('atkPower'), 1.2);
  assert.equal(run.cost('atkPower'), 20);
});

test('only new wave and boss progress pays out after a defeat, even across reloads', () => {
  const s = mission(19, 1, 100, 50);
  const attempt = campaignXp(s, 'easy', false, {}, 0);
  assert.deepEqual(attempt.xp.rows.map(r => r.value), [60, 20]);
  const progress = new PlayerProgressState();
  progress.addXp(attempt.xp.total, { key: '19/easy', value: attempt.progress });
  const best = PlayerProgressState.load().missionBest('19/easy');
  assert.equal(best, 80);
  assert.equal(campaignXp(s, 'easy', false, {}, best).xp.total, 0);
  assert.equal(campaignXp(mission(19), 'easy', false, {}, best).xp.total, 0);
  assert.equal(campaignXp(mission(19, 1, 100, 25), 'easy', false, {}, best).xp.total, 10);
  const medals = { 1: { easy: true }, 2: { easy: true }, 18: { easy: true } };
  const win = campaignXp(s, 'easy', true, medals, best).xp;
  assert.equal(win.total + best, 300);
  assert.equal(win.rows[0].label, 'Boss defeated');
  assert.equal(win.rows[0].value, 20);
});

test('two-boss missions bank each phase once and wave-only missions have no boss requirement', () => {
  assert.equal(campaignXp(mission(2, 1, 50), 'easy', false, {}, 0).progress, 75);
  assert.equal(campaignXp(mission(1, 1, 100), 'easy', false, {}, 0).progress, 60);
  for (const [id, mid] of [[5, 1], [6, 2]]) {
    assert.equal(campaignXp(mission(id, mid, 100, 50), 'easy', false, {}, 0).progress, 40);
    assert.equal(campaignXp(mission(id, mid + 1), 'easy', false, {}, 40).xp.total, 10);
    const end = campaignXp(mission(id, mid * 2 + 1, 100, 50), 'easy', false, {}, 50);
    assert.deepEqual(end.xp.rows.map(row => row.value), [30, 10]);
  }
});

test('victory repeats, but first clears, chapter awards and medals do not', () => {
  const s = mission(1);
  assert.equal(campaignXp(s, 'easy', true, {}, 0).xp.total, 250);
  const medals = { 1: { easy: true } };
  assert.equal(campaignXp(s, 'easy', true, medals, 0).xp.total, 50);
  assert.equal(campaignXp(s, 'easy', false, medals, 0).xp.total, 0);
  for (const [diff, reward] of [['medium', 100], ['hard', 150], ['oneHP', 200]]) {
    assert.equal(campaignXp(s, diff, true, medals, 0).xp.total, 150 + reward);
  }
  assert.equal(endlessWaveXp(19).total, 30);
  assert.equal(endlessWaveXp(20).total, 8);
});
