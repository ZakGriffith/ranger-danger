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
const { gameFinishWalls } = require('../src/tutorial/steps/gameFinishWalls.ts');
const { GameSellStructuresStep } = require('../src/tutorial/steps/gameSellStructures.ts');
const { CFG } = require('../src/config.ts');

test('placing three walls leads to the resume prompt', () => {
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
  for (let placed = 0; placed < 3; placed++) {
    assert.deepEqual(steps, []);
    assert.equal(ctx.prompt, `Click or drag to place walls\nWalls ${placed}/3`);
    building.onWallPlaced(ctx);
  }
  assert.deepEqual(steps, [gameFinishWalls.name]);
});

test('finishing walls only explains how to resume, with selling saved for after build mode', () => {
  const actions = [];
  const ui = {
    buildHintText: { setVisible: visible => assert.equal(visible, false) },
    btnWall: { getBounds: () => ({ centerX: 320, top: 500 }) },
  };
  const ctx = {
    scene: { scene: { get: () => ui } },
    p: value => value,
    showPrompt(text) { this.prompt = text; },
    drawArrow: (...args) => assert.deepEqual(args, [320, 496, 'down']),
    advanceTo: step => actions.push(step),
  };
  gameFinishWalls.render(ctx);
  assert.equal(ctx.prompt, 'Press Esc or click Wall to resume play.');
  ctx.isMobile = true;
  gameFinishWalls.render(ctx);
  assert.equal(ctx.prompt, 'Tap Wall to resume play.');
  gameFinishWalls.onBuildMode(ctx, true, 'wall');
  assert.deepEqual(actions, []);
  gameFinishWalls.onBuildMode(ctx, false, 'none');
  assert.deepEqual(actions, [new GameSellStructuresStep().name]);
});

for (const canUpgrade of [true, false]) {
  const next = canUpgrade ? 'game_click_tower' : 'game_collect_60';
  test(`selling tip advances automatically to ${next} after five seconds`, () => {
    const tip = new GameSellStructuresStep();
    const cost = CFG.tower.kinds.arrow.levels[0].upgradeCost;
    const actions = [];
    const ctx = {
      scene: { time: { now: 100 } },
      gameScene: { player: { money: cost - 1 } },
      p: x => x,
      showPrompt(text) {
        assert.doesNotMatch(text, /gold|refund|delet|destroy|destruction|remove|continue/i);
        assert.match(text, /sell/i);
        this.prompt = text;
      },
      spawnTutorialEnemies: count => actions.push(count),
      advanceTo: step => actions.push(step),
    };
    tip.enter(ctx);
    tip.render(ctx);
    assert.match(ctx.prompt, /Select Wall, then click a wall\.\nFor towers, click the tower, then Sell\./);
    ctx.scene.time.now = 3100;
    ctx.isMobile = true;
    tip.render(ctx);
    assert.match(ctx.prompt, /Select Wall, then tap a wall\.\nFor towers, tap the tower, then Sell\./);
    assert.doesNotMatch(ctx.prompt, /hold X/);
    if (canUpgrade) ctx.gameScene.player.money = cost;
    tip.update(ctx, 5099);
    assert.deepEqual(actions, []);
    tip.update(ctx, 5100);
    assert.deepEqual(actions, [next]);
    tip.exit(ctx);
    assert.deepEqual(actions, [next, 6]);
  });
}
