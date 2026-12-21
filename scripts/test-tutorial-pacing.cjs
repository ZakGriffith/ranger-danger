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

const { GameStandStillStep } = require('../src/tutorial/steps/gameStandStill.ts');
const { GameKillStep } = require('../src/tutorial/steps/gameKill.ts');
const { GameWatchTowerStep } = require('../src/tutorial/steps/gameWatchTower.ts');
const { gameCollect60 } = require('../src/tutorial/steps/gameCollect60.ts');
const { gameDeselectTower } = require('../src/tutorial/steps/gameDeselectTower.ts');
const { GameLevelUpgradesStep } = require('../src/tutorial/steps/gameLevelUpgrades.ts');
const { CFG } = require('../src/config.ts');

function lesson(step) {
  const ui = { levelUpgradesOpen: false };
  const ctx = {
    scene: { time: { now: 100 }, scene: { get: () => ui }, game: { events: { emit() {} } } },
    gameScene: { player: { money: 0 }, enemies: { countActive: () => ctx.active } },
    active: 0, spawned: 0, ui, actions: [],
    p: x => x,
    showPrompt(text) { ctx.prompt = text; },
    showStep() { step.render(ctx); },
    spawnTutorialEnemies(count) { ctx.active += count; ctx.spawned += count; },
    advanceTo(...args) { ctx.actions.push(args); },
    defeat() { ctx.active--; step.onKill(ctx); },
  };
  step.enter?.(ctx);
  return ctx;
}

test('the firing tip goes straight into a counted encounter, including rapid kills', () => {
  const tip = new GameStandStillStep();
  const intro = lesson(tip);
  tip.update(intro, 3400);
  assert.deepEqual(intro.actions, []);
  tip.update(intro, 3600);
  assert.deepEqual(intro.actions, [['game_kill']]);
  const fight = new GameKillStep();
  const ctx = lesson(fight);
  assert.equal(ctx.active, 6);
  while (ctx.active) ctx.defeat();
  assert.match(ctx.prompt, /6\/6/);
  fight.update(ctx, 599);
  assert.deepEqual(ctx.actions, []);
  fight.update(ctx, 600);
  assert.deepEqual(ctx.actions, [['game_loot_coins']]);
});

test('the tower demo counts both attackers and never spawns extra snakes', () => {
  const step = new GameWatchTowerStep();
  const ctx = lesson(step);
  step.update(ctx, 1000);
  assert.equal(ctx.spawned, 0);
  step.update(ctx, 1100);
  step.update(ctx, 1116);
  assert.equal(ctx.active, 4);
  for (let i = 1; i <= 6; i++) {
    assert.ok(ctx.active > 0);
    ctx.defeat();
    step.update(ctx, 1200 + i * 100);
    assert.ok(ctx.prompt.endsWith(i + '/6'));
    assert.ok(ctx.spawned <= 6);
  }
  assert.equal(ctx.active, 0);
  assert.deepEqual(ctx.actions, [['game_press_4', 600]]);
});

test('the upgrade prompt tracks the shortfall and stops spawning once funded', () => {
  const ctx = lesson(gameCollect60);
  ctx.gameScene.player.money = CFG.tower.kinds.arrow.levels[0].upgradeCost - 3;
  ctx.showStep();
  assert.match(ctx.prompt, /3 more gold/);
  ctx.gameScene.player.money += 2;
  gameCollect60.onCoinCollected(ctx);
  assert.match(ctx.prompt, /1 more gold/);
  ctx.gameScene.player.money++;
  gameCollect60.update(ctx);
  assert.equal(ctx.spawned, 0);
  assert.equal(ctx.actions[0][0], 'game_click_tower');
});

test('an auto-closed tower skips the extra wait and browsing Ranger upgrades is enough', () => {
  const tower = lesson(gameDeselectTower);
  tower.showStep();
  assert.deepEqual(tower.actions, [['game_speed']]);
  const step = new GameLevelUpgradesStep();
  const ctx = lesson(step);
  step.update(ctx);
  ctx.ui.levelUpgradesOpen = true;
  step.update(ctx);
  assert.deepEqual(ctx.actions, []);
  ctx.ui.levelUpgradesOpen = false;
  step.update(ctx);
  assert.deepEqual(ctx.actions, [['game_done']]);
});
