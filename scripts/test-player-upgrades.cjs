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

const { PlayerUpgradeState, UPGRADABLE_STATS } = require('../src/state/PlayerUpgradeState.ts');
const increments = { atkSpeed: 15, atkPower: 20, atkRange: 10, runSpeed: 10 };

test('the four Ranger stats have independent prices, additive bonuses and a hard cap', () => {
  const upgrades = new PlayerUpgradeState();
  const player = { money: 1000, hp: 1, maxHp: 1 };
  assert.deepEqual(UPGRADABLE_STATS, Object.keys(increments));
  for (const stat of UPGRADABLE_STATS) {
    assert.equal(upgrades.multiplier(stat), 1);
    for (const [index, price] of [20, 30, 40, 55].entries()) {
      const before = player.money;
      assert.equal(upgrades.cost(stat), price);
      assert.ok(upgrades.tryBuy(stat, player));
      assert.equal(player.money, before - price);
      assert.equal(upgrades.level(stat), index + 1);
      assert.equal(upgrades.multiplier(stat), 1 + (index + 1) * increments[stat] / 100);
    }
    const remaining = player.money;
    assert.equal(upgrades.cost(stat), undefined);
    assert.equal(upgrades.tryBuy(stat, player), false);
    assert.equal(upgrades.level(stat), 4);
    assert.equal(player.money, remaining);
  }
  assert.deepEqual(player, { money: 420, hp: 1, maxHp: 1 });
  upgrades.reset();
  for (const stat of UPGRADABLE_STATS) {
    assert.equal(upgrades.cost(stat), 20);
    assert.equal(upgrades.multiplier(stat), 1);
    assert.equal(upgrades.level(stat), 0);
  }
});

test('an unaffordable upgrade leaves coins and stats alone, exact change works', () => {
  const upgrades = new PlayerUpgradeState();
  const player = { money: 49 };
  assert.ok(upgrades.tryBuy('atkPower', player));
  assert.equal(upgrades.tryBuy('atkPower', player), false);
  assert.equal(player.money, 29);
  assert.equal(upgrades.level('atkPower'), 1);
  player.money++;
  assert.ok(upgrades.tryBuy('atkPower', player));
  assert.equal(player.money, 0);
  assert.equal(upgrades.level('atkPower'), 2);
});
