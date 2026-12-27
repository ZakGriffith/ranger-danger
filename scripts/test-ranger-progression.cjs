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
const { LEVELS, isLevelUnlocked, loadMedals, saveMedal } = require('../src/levels.ts');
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
  assert.equal(progress.towers.tier('arrow'), 3);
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

const { unlockedTowers, TOWER_KINDS } = require('../src/state/towers.ts');

test('tower availability uses campaign order, including missions whose IDs predate the new map', () => {
  const available = id => [...unlockedTowers([id])];
  assert.deepEqual(available(1), ['arrow']);
  assert.deepEqual(available(2), ['arrow', 'cannon']);
  for (const id of [18, 19]) assert.deepEqual(available(id), ['arrow', 'cannon', 'laser']);
  for (const level of LEVELS.slice(4)) assert.deepEqual(available(level.id), TOWER_KINDS);
});

test('replaying Meadow keeps towers from the furthest mission opened by saved medals', () => {
  const roster = () => {
    const medals = loadMedals();
    const revealed = LEVELS.filter(level => isLevelUnlocked(medals, level.id)).map(level => level.id);
    return [...unlockedTowers(revealed)];
  };
  store.delete('td_medals');
  assert.deepEqual(roster(), ['arrow']);
  saveMedal(1, 'easy');
  saveMedal(1, 'hard');
  assert.deepEqual(roster(), ['arrow', 'cannon']);
  saveMedal(2, 'medium');
  assert.deepEqual(roster(), ['arrow', 'cannon', 'laser']);
  saveMedal(18, 'oneHP');
  assert.deepEqual(roster(), ['arrow', 'cannon', 'laser']);
  saveMedal(19, 'easy');
  assert.deepEqual(roster(), TOWER_KINDS);
  store.set('td_medals', JSON.stringify({ 4: { hard: true } }));
  assert.deepEqual(roster(), TOWER_KINDS);
  store.delete('td_medals');
});

test('tower types share their own XP across hits, overkill, rank changes and reloads', () => {
  const ranger = new PlayerProgressState();
  const t = ranger.towers;
  assert.equal(t.tier('arrow'), 2);
  assert.equal(t.tier('laser'), 1);
  assert.equal(t.recordHit('laser', 80, 0), 85);
  assert.equal(t.recordHit('laser', 1, -79), 6);
  assert.equal(t.recordHit('laser', 0, -99), 0);
  assert.equal(t.recordHit('laser', 10, 10), 0);
  assert.equal(t.recordHit('lightning', 10, 8), 2);
  t.recordHit('laser', 510, 2);
  assert.equal(t.xp.laser, 599);
  assert.equal(t.tier('laser'), 1);
  t.recordHit('laser', 2, 1);
  assert.equal(t.tier('laser'), 2);
  assert.equal(t.nextThreshold('laser'), 3000);
  assert.equal(ranger.totalXp, 0);
  ranger.setLevel(16);
  const saved = PlayerProgressState.load();
  assert.deepEqual(saved.towers.xp, { arrow: 0, cannon: 0, laser: 600, lightning: 2 });
  assert.equal(saved.towers.tier('cannon'), 1);
  assert.equal(saved.towers.tier('arrow'), 2);
  saved.towers.recordHit('laser', 2500, 100);
  assert.equal(saved.towers.tier('laser'), 3);
  assert.equal(saved.towers.nextThreshold('laser'), undefined);
});

test('tower XP rounds for display while fractional hits persist and unlock tiers at the exact threshold', () => {
  const ranger = new PlayerProgressState();
  ranger.towers.recordHit('arrow', 20.0002929919283, 1);
  ranger.towers.recordHit('laser', 600.75, 1);
  ranger.save();

  const t = PlayerProgressState.load().towers;
  assert.equal(t.xp.arrow, 19.0002929919283);
  assert.equal(t.displayXp('arrow'), 19);
  t.recordHit('arrow', 1, 0.25);
  assert.equal(t.displayXp('arrow'), 20);
  assert.equal(t.displayXp('laser'), 599);
  assert.equal(t.tier('laser'), 1);
  t.recordHit('laser', 1, 0.75);
  assert.equal(t.tier('laser'), 2);
  assert.equal(t.displayXp('laser'), 600);
});

test('old saves keep earned tiers once without linking future Ranger ranks to towers', () => {
  for (const [level, arrow, cannon] of [[4,2,1], [5,3,1], [7,3,2], [10,3,3]]) {
    const ranger = new PlayerProgressState();
    ranger.setLevel(level);
    store.set('td_player_progress', JSON.stringify({v:2, totalXp:ranger.totalXp, best:{'1/easy':80}}));
    const imported = PlayerProgressState.load();
    imported.setLevel(20);
    const saved = PlayerProgressState.load();
    assert.equal(saved.missionBest('1/easy'), 80);
    assert.equal(saved.towers.tier('arrow'), arrow);
    assert.equal(saved.towers.tier('cannon'), cannon);
    assert.equal(saved.towers.tier('laser'), 1);
    assert.equal(saved.towers.tier('lightning'), 1);
  }
});
