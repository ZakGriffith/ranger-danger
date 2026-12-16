const assert = require('node:assert/strict');
const fs = require('node:fs');
const ts = require('typescript');
const { test } = require('node:test');

require.extensions['.ts'] = (module, filename) => {
  const { outputText } = ts.transpileModule(fs.readFileSync(filename, 'utf8'), {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020, esModuleInterop: true },
  });
  module._compile(outputText, filename);
};

const { PathingSystem } = require('../src/systems/PathingSystem.ts');
const { gridSet } = require('../src/systems/Pathfinding.ts');
const { StonebridgeRiverNet } = require('../src/terrain/stonebridge.ts');

for (const style of ['grand', 'fortified', 'triple']) {
  test(style + ' keeps one way into a diagonal wall and tower enclosure', () => {
    const net = new StonebridgeRiverNet(style);
    const grid = new Map();
    const pathing = new PathingSystem({ grid, player: { x: -240, y: -16 } });
    for (let x = -10; x <= -5; x++) gridSet(grid, x, -2, 1);
    for (let y = -1; y <= 3; y++) gridSet(grid, -5, y, 1);
    for (let i = 0; i < 4; i++) gridSet(grid, -9 + i, i, 1);

    assert.equal(pathing.stonebridgeRoutesOpen(net, -11, -1, 2), false, 'tower closes the last exit');
    gridSet(grid, -9, 0, 0);
    assert.equal(pathing.stonebridgeRoutesOpen(net, -11, -1, 2), true, 'single tile left open');
    for (let x = -11; x <= -10; x++) for (let y = -1; y <= 0; y++) gridSet(grid, x, y, 2);
    assert.equal(pathing.stonebridgeRoutesOpen(net, -9, 0, 1), false, 'wall closes the last exit');

    for (let y = -1; y <= 1; y++) gridSet(grid, -5, y, 0);
    gridSet(grid, -9, 0, 1);
    for (let y = -1; y <= 1; y++) {
      const allowed = pathing.stonebridgeRoutesOpen(net, -5, y, 1);
      assert.equal(allowed, y < 1, 'drag keeps the last tile open');
      if (allowed) gridSet(grid, -5, y, 1);
    }
  });
}

test('a road wall may divert walkers but cannot seal a forest entrance or the ford', () => {
  const net = new StonebridgeRiverNet();
  const grid = new Map();
  const pathing = new PathingSystem({ grid, player: { x: -240, y: -16 } });
  for (let y = 5; y <= 7; y++) {
    assert.ok(pathing.stonebridgeRoutesOpen(net, -1, y, 1));
    gridSet(grid, -1, y, 1);
  }
  gridSet(grid, 1, 5, 1);
  gridSet(grid, 1, 7, 1);
  assert.equal(pathing.stonebridgeRoutesOpen(net, 0, 6, 1), false);
  gridSet(grid, 1, 7, 0);

  for (let y = -12; y <= -2; y++) {
    if (y !== -3 && net.isBankTile(-25, y)) gridSet(grid, -25, y, 1);
  }
  assert.ok(pathing.stonebridgeRoutesOpen(net, -4, 0, 1));
  assert.equal(pathing.stonebridgeRoutesOpen(net, -25, -3, 1), false);
});
