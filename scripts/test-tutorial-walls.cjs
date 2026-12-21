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

const { GamePlaceWallsStep } = require('../src/tutorial/steps/gamePlaceWalls.ts');
const { GameSellWallsStep } = require('../src/tutorial/steps/gameSellWalls.ts');
const gameSellWalls = new GameSellWallsStep();
const { CFG } = require('../src/config.ts');

test('placing the third wall opens the optional sale lesson before combat resumes', () => {
  const building = new GamePlaceWallsStep();
  const steps = [];
  const ctx = { showStep() {}, advanceTo: step => steps.push(step) };
  building.enter();
  building.onWallPlaced(ctx);
  building.onWallPlaced(ctx);
  assert.deepEqual(steps, []);
  building.onWallPlaced(ctx);
  assert.deepEqual(steps, [gameSellWalls.name]);
});

for (const canUpgrade of [true, false]) {
  const next = canUpgrade ? 'game_click_tower' : 'game_collect_60';
  test(`leaving Wall mode without a sale resumes combat and opens ${next}`, () => {
    const money = CFG.tower.kinds.arrow.levels[0].upgradeCost - (canUpgrade ? 0 : 1);
    const actions = [];
    const ctx = {
      gameScene: { player: { money } },
      spawnTutorialEnemies: count => actions.push(count),
      advanceTo: step => actions.push(step),
    };
    gameSellWalls.onBuildMode(ctx, true, 'wall');
    assert.deepEqual(actions, []);
    gameSellWalls.onBuildMode(ctx, false, 'none');
    assert.deepEqual(actions, [6, next]);
  });
}

test('the sale card reflects marking, multi-select and undo before leaving Wall mode', () => {
  const step = new GameSellWallsStep();
  const ui = { buildHintText: { setText() {} }, btnWall: { getBounds: () => ({ x: 0, y: 0, width: 60, height: 60 }) } };
  const sellTimers = new Map();
  let prompt;
  const ctx = {
    gameScene: { sellTimers }, scene: { scene: { get: () => ui } },
    overlay: { lineStyle() {}, strokeRoundedRect() {} },
    showPrompt(text) { prompt = text; }, showStep: () => step.render(ctx), p: x => x,
  };
  step.render(ctx);
  assert.match(prompt, /keep all three/);
  sellTimers.set(1, {});
  step.update(ctx);
  assert.match(prompt, /One wall is marked/);
  assert.doesNotMatch(prompt, /keep all three/);
  sellTimers.set(2, {});
  step.update(ctx);
  assert.match(prompt, /2 walls are marked/);
  sellTimers.clear();
  step.update(ctx);
  assert.match(prompt, /keep all three/);
});
