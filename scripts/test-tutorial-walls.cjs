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
const { gameSellWalls } = require('../src/tutorial/steps/gameSellWalls.ts');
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
