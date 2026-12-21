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
const { gameRemoveStructures } = require('../src/tutorial/steps/gameRemoveStructures.ts');
const gameSellWalls = new GameSellWallsStep();
const { CFG } = require('../src/config.ts');

test('placing the third wall opens the optional sale lesson before combat resumes', () => {
  const building = new GamePlaceWallsStep();
  const steps = [];
  const ctx = {
    p: value => value,
    showPrompt(text) { this.prompt = text; },
    showStep() { building.render(this); },
    advanceTo: step => steps.push(step),
  };
  building.enter();
  ctx.showStep();
  assert.equal(ctx.prompt, 'Click or drag to place walls\nWalls 0/3');
  building.onWallPlaced(ctx);
  assert.equal(ctx.prompt, 'Click or drag to place walls\nWalls 1/3');
  building.onWallPlaced(ctx);
  assert.equal(ctx.prompt, 'Click or drag to place walls\nWalls 2/3');
  assert.deepEqual(steps, []);
  building.onWallPlaced(ctx);
  assert.deepEqual(steps, [gameSellWalls.name]);
});

test('players can keep every wall and read the removal shortcut before combat resumes', () => {
  const actions = [];
  const ctx = { advanceTo: step => actions.push(step) };
  gameSellWalls.onBuildMode(ctx, true, 'wall');
  assert.deepEqual(actions, []);
  gameSellWalls.onBuildMode(ctx, false, 'none');
  assert.deepEqual(actions, [gameRemoveStructures.name]);
});

for (const canUpgrade of [true, false]) {
  const next = canUpgrade ? 'game_click_tower' : 'game_collect_60';
  test(`dismissing the removal card resumes combat and opens ${next}`, () => {
    const money = CFG.tower.kinds.arrow.levels[0].upgradeCost - (canUpgrade ? 0 : 1);
    const spawns = [];
    const ctx = {
      gameScene: { player: { money } },
      p: x => x,
      spawnTutorialEnemies: count => spawns.push(count),
      showClickPrompt(text, y, step) {
        assert.equal(step, next);
        if (this.isMobile) {
          assert.match(text, /tap a tower and choose Sell/);
          assert.doesNotMatch(text, /hold X/);
        } else {
          assert.match(text, /After training, hold X and click a wall or tower/);
          assert.match(text, /destruction/);
        }
      },
    };
    gameRemoveStructures.render(ctx);
    ctx.isMobile = true;
    gameRemoveStructures.render(ctx);
    assert.deepEqual(spawns, []);
    gameRemoveStructures.exit(ctx);
    assert.deepEqual(spawns, [6]);
  });
}

test('the sale card reflects marking, multi-select and canceling a sale before leaving Wall mode', () => {
  const step = new GameSellWallsStep();
  const ui = { buildHintText: { setText() {}, setY() {} }, btnWall: { getBounds: () => ({ centerX: 320, top: 500 }) } };
  const sellTimers = new Map();
  let prompt;
  const ctx = {
    gameScene: { sellTimers }, scene: { scene: { get: () => ui } },
    drawArrow: (...args) => assert.deepEqual(args, [320, 496, 'down']),
    showPrompt(text) { prompt = text; }, showStep: () => step.render(ctx), p: x => x,
  };
  step.render(ctx);
  assert.match(prompt, /keep all three/);
  assert.ok(prompt.includes(`${CFG.wall.sellPrice} gold back per wall sold`));
  assert.doesNotMatch(prompt, /undo/i);
  sellTimers.set(1, {});
  step.update(ctx);
  assert.match(prompt, /One wall is marked/);
  assert.match(prompt, /cancel its sale/);
  assert.doesNotMatch(prompt, /keep all three/);
  sellTimers.set(2, {});
  step.update(ctx);
  assert.match(prompt, /2 walls are marked/);
  sellTimers.clear();
  step.update(ctx);
  assert.match(prompt, /keep all three/);
});
