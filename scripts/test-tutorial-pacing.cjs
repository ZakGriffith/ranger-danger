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

const { TipCountdown } = require('../src/tutorial/TipCountdown.ts');
const { GameLootCoinsStep } = require('../src/tutorial/steps/gameLootCoins.ts');
const { GameSellStructuresStep } = require('../src/tutorial/steps/gameSellStructures.ts');
const { GameSpeedStep } = require('../src/tutorial/steps/gameSpeed.ts');
const { GameDoneStep } = require('../src/tutorial/steps/gameDone.ts');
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
    scene: { time: { now: 100 }, scene: { get: () => ui }, game: { events: { emit: event => ctx.events.push(event) } } },
    gameScene: { player: { money: 0, body: { velocity: { x: 0, y: 0 } } }, enemies: { countActive: () => ctx.active } },
    active: 0, spawned: 0, ui, actions: [], events: [],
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

test('only auto-dismiss tips expose countdown deadlines', () => {
  for (const [step, duration] of [
    [new GameStandStillStep(), 6000], [new GameLootCoinsStep(), 6000],
    [new GameSpeedStep(), 4000], [new GameSellStructuresStep(), 5000], [new GameDoneStep(), 5000],
  ]) {
    const ctx = lesson(step);
    assert.equal(step.tipEndsAt, ctx.scene.time.now + duration);
  }
  assert.equal(new GameKillStep().tipEndsAt, undefined);
  assert.equal(new GameLevelUpgradesStep().tipEndsAt, undefined);
});

test('the countdown survives a redraw and follows the shortened coin deadline', () => {
  const tip = new GameLootCoinsStep();
  const ctx = lesson(tip);
  const bars = [];
  ctx.scene.add = { rectangle() {
    const bar = {
      setOrigin() { return this; }, setDepth() { return this; }, setPosition() { return this; },
      setVisible(v) { this.visible = v; return this; },
      setDisplaySize(w) { this.displayWidth = w; return this; },
    };
    bars.push(bar);
    return bar;
  } };
  const timer = new TipCountdown(ctx.scene);
  const [track, fill] = bars;
  const card = { x: 300, y: 100, displayWidth: 224, displayHeight: 60 };
  timer.start(ctx.scene.time.now);
  timer.show(tip, card, 1);
  assert.equal(fill.displayWidth, 200);
  ctx.scene.time.now += 3000;
  timer.show(tip, card, 1);
  assert.equal(fill.displayWidth, 100);
  tip.onCoinCollected();
  tip.update(ctx, ctx.scene.time.now);
  assert.equal(tip.tipEndsAt, ctx.scene.time.now + 1200);
  timer.update(tip.tipEndsAt - 420);
  assert.equal(fill.displayWidth, 20);
  timer.update(tip.tipEndsAt);
  assert.equal(fill.displayWidth, 0);
  timer.hide();
  assert.ok(!track.visible && !fill.visible);
});

test('the firing tip goes straight into a counted encounter, including rapid kills', () => {
  const tip = new GameStandStillStep();
  const intro = lesson(tip);
  tip.update(intro, 6099);
  assert.deepEqual(intro.actions, []);
  tip.update(intro, 6100);
  assert.deepEqual(intro.actions, [['game_kill']]);
  const fight = new GameKillStep();
  const ctx = lesson(fight);
  assert.equal(ctx.active, 3);
  ctx.showStep();
  assert.ok(ctx.prompt.endsWith('0/3'));
  while (ctx.active) ctx.defeat();
  assert.match(ctx.prompt, /3\/3/);
  fight.update(ctx, 599);
  assert.deepEqual(ctx.actions, []);
  fight.update(ctx, 600);
  assert.deepEqual(ctx.actions, [['game_loot_coins']]);
});

test('the firing tip gives a running Ranger a second to settle, capped at eight seconds', () => {
  const tip = new GameStandStillStep();
  const ctx = lesson(tip);
  const velocity = ctx.gameScene.player.body.velocity;
  velocity.x = 120;
  tip.update(ctx, 6100);
  velocity.x = 0;
  tip.update(ctx, 7099);
  assert.deepEqual(ctx.actions, []);
  tip.update(ctx, 7100);
  assert.deepEqual(ctx.actions, [['game_kill']]);

  const running = lesson(tip);
  running.gameScene.player.body.velocity.y = -120;
  tip.update(running, 8099);
  assert.deepEqual(running.actions, []);
  tip.update(running, 8100);
  assert.deepEqual(running.actions, [['game_kill']]);
});

test('the tower demo counts both attackers and never spawns extra snakes', () => {
  const step = new GameWatchTowerStep();
  const ctx = lesson(step);
  step.update(ctx, 1000);
  assert.equal(ctx.spawned, 0);
  step.update(ctx, 1100);
  step.update(ctx, 1116);
  assert.equal(ctx.active, 4);
  ctx.showStep();
  assert.ok(ctx.prompt.endsWith('0/9'));
  for (let i = 1; i <= 9; i++) {
    assert.ok(ctx.active > 0);
    ctx.defeat();
    step.update(ctx, 1200 + i * 100);
    assert.ok(ctx.prompt.endsWith(i + '/9'));
    assert.ok(ctx.spawned <= 9);
  }
  assert.equal(ctx.spawned, 9);
  assert.equal(ctx.active, 0);
  assert.deepEqual(ctx.actions, [['game_press_wall', 600]]);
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

test('the tower pointer follows the camera and leaves room for the instruction card', () => {
  const { EventEmitter } = require('node:events');
  const { gameClickTower } = require('../src/tutorial/steps/gameClickTower.ts');
  const events = new EventEmitter();
  const arrow = Object.assign(new EventEmitter(), {
    setAngle(degrees) { this.degrees = degrees; return this; },
    setPosition(x, y) { this.x = x; this.y = y; return this; },
    setVisible(visible) { this.visible = visible; return this; },
  });
  const worldView = { x: 20, y: 100 };
  const tower = { x: 520, y: 345, top: { y: 315, displayHeight: 80, originY: 0.5 } };
  const positions = [];
  gameClickTower.render({
    H: 1280, p: value => value * 2, scene: { events },
    gameScene: { towers: [tower], cameras: { main: { zoom: 2, worldView } } },
    drawArrow: () => arrow,
    showPrompt: (text, y) => positions.push(y),
  });
  assert.deepEqual([arrow.x, arrow.y], [1000, 350]);
  assert.deepEqual(positions, [980]);
  worldView.y = 0;
  events.emit('prerender');
  assert.equal(arrow.y, 550);
  assert.deepEqual(positions, [980, 300]);
  worldView.y = 40;
  events.emit('prerender');
  assert.deepEqual(positions, [980, 300]);
  worldView.y = 180;
  events.emit('prerender');
  assert.equal(arrow.degrees, 180);
  assert.deepEqual(positions, [980, 300, 980]);
  arrow.emit('destroy');
  assert.equal(events.listenerCount('prerender'), 0);
});

test('speed unlocks immediately and the tip advances without input or a timer reset on redraw', () => {
  const { GameSpeedStep } = require('../src/tutorial/steps/gameSpeed.ts');
  const step = new GameSpeedStep();
  const ctx = lesson(step);
  assert.deepEqual(ctx.events, ['tutorial-speed-unlocked']);
  ctx.H = 640;
  ctx.ui.btnSpeed = { getBounds: () => ({ centerX: 700, top: 560 }) };
  ctx.drawArrow = (...args) => assert.deepEqual(args, [700, 556, 'down']);
  ctx.showStep();
  assert.equal(ctx.prompt, 'This button changes the game speed.');
  ctx.scene.time.now = 3000;
  ctx.showStep();
  step.update(ctx, 4099);
  assert.deepEqual(ctx.actions, []);
  step.update(ctx, 4100);
  assert.deepEqual(ctx.actions, [['game_level_upgrades']]);
});

test('the Ancient Ram card finishes training after five seconds without a click', () => {
  const { GameDoneStep } = require('../src/tutorial/steps/gameDone.ts');
  const step = new GameDoneStep();
  const ctx = lesson(step);
  ctx.showStep();
  assert.match(ctx.prompt, /defeat the Ancient Ram/);
  assert.doesNotMatch(ctx.prompt, /click|tap|continue/i);
  step.update(ctx, 5099);
  assert.deepEqual(ctx.actions, []);
  step.update(ctx, 5100);
  assert.deepEqual(ctx.actions, [['complete']]);
});
