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

const { GroundNavigationSystem } = require('../src/systems/GroundNavigationSystem.ts');
const { PathingSystem } = require('../src/systems/PathingSystem.ts');
const { DesertTerrainSystem } = require('../src/systems/DesertTerrainSystem.ts');

function fixture(width = 28, height = 24) {
  const blockers = [];
  const scene = {
    grid: new Map(), gridVersion: 0, towers: [],
    gapBlockers: { getChildren: () => blockers },
    player: { body: { center: { x: 16, y: 16 } } },
  };
  scene.pathing = new PathingSystem(scene);
  scene.groundNavigation = new GroundNavigationSystem(scene);
  scene.desertTerrain = new DesertTerrainSystem(scene);
  const actor = {
    x: 304, y: 16, speed: 60, flying: false, path: [], pathIdx: 0, lastPath: 0,
    setPosition(x, y) { this.x = x; this.y = y; },
    body: { width, height, center: { x: 304, y: 16 }, position: { x: 304 - width / 2, y: 16 - height / 2 },
      prev: { copy(v) { Object.assign(this, v); } },
      prevFrame: { copy(v) { Object.assign(this, v); } },
      updateFromGameObject() {
        this.center.x = actor.x; this.center.y = actor.y;
        this.position.x = actor.x - width / 2; this.position.y = actor.y - height / 2;
      } },
  };
  return { scene, actor, blockers };
}

function pursueStationaryPlayer(scene, actor) {
  for (let time = 1000; time < 31000; time += 16) {
    const { x, y } = scene.groundNavigation.velocity(actor, time, 16);
    const nextX = actor.x + x * .016, nextY = actor.y + y * .016;
    assert.equal(scene.pathing.bodyLineBlocked(actor.x, actor.y, nextX, nextY,
      actor.body.width / 2, actor.body.height / 2), false, 'movement must clear physics geometry');
    actor.setPosition(nextX, nextY);
    actor.body.updateFromGameObject();
    if (Math.hypot(actor.x - 16, actor.y - 16) < 2) return;
  }
  assert.fail(`enemy did not reach the stationary player: ${JSON.stringify({ x: actor.x, y: actor.y, path: actor.path, pathIdx: actor.pathIdx })}`);
}

test('Arcade postUpdate keeps a relocated enemy on clear ground on its spawn frame', () => {
  const { scene, actor } = fixture();
  const body = actor.body;
  body.prevFrame.copy(body.position);
  scene.grid.set('9,0', 10);
  actor.setPosition(-642, 131);
  scene.grid.set('-21,4', 10);
  scene.groundNavigation.alignSpawn(actor);
  const landing = [actor.x, actor.y];
  assert.notDeepEqual(landing, [-642, 131]);
  actor.x += body.position.x - body.prevFrame.x;
  actor.y += body.position.y - body.prevFrame.y;
  assert.deepEqual([actor.x, actor.y], landing);
  assert.equal(scene.pathing.bodyLineBlocked(actor.x, actor.y, actor.x, actor.y, 14, 12), false);
  pursueStationaryPlayer(scene, actor);
});

test('an empty but sealed desert spawn pocket is relocated to reachable ground', () => {
  const { scene, actor } = fixture();
  for (let y = -1; y <= 1; y++) for (let x = 8; x <= 10; x++) {
    if (x !== 9 || y !== 0) scene.grid.set(`${x},${y}`, 7);
  }
  assert.equal(scene.desertTerrain.clear(304, 16, 304, 16, 14.5, 12.5), true);
  assert.deepEqual(scene.groundNavigation.velocity(actor, 1000, 16), { x: 0, y: 0 });
  scene.groundNavigation.alignSpawn(actor);
  assert.notEqual(actor.x, 304);
  pursueStationaryPlayer(scene, actor);
});

test('reachable spawns retain their position and walk around a cactus wall', () => {
  const { scene, actor } = fixture();
  for (let y = -2; y <= 2; y++) scene.grid.set(`4,${y}`, 7);
  scene.groundNavigation.alignSpawn(actor);
  assert.deepEqual([actor.x, actor.y], [304, 16]);
  pursueStationaryPlayer(scene, actor);
});

test('guardian-sized bodies cannot spawn through a gap that only fits smaller enemies', () => {
  const { scene, actor, blockers } = fixture();
  blockers.push(...[
    [250, -48, 252, 80], [350, -48, 352, 80], [250, -48, 352, -46],
    [250, 78, 292, 80], [314, 78, 352, 80],
  ].map(([left, top, right, bottom]) => ({ body: { enable: true, left, top, right, bottom } })));
  actor.body.width = 10; actor.body.height = 10;
  scene.groundNavigation.alignSpawn(actor);
  assert.deepEqual([actor.x, actor.y], [304, 16]);
  actor.body.width = 28; actor.body.height = 24;
  scene.groundNavigation.alignSpawn(actor);
  assert.ok(actor.x < 250 || actor.x > 352 || actor.y < -48 || actor.y > 80);
  pursueStationaryPlayer(scene, actor);
});

test('routes detour around a thin gap blocker between otherwise clear tile centers', () => {
  const { scene, actor, blockers } = fixture(10, 10);
  blockers.push({ body: { enable: true, left: 127, top: -32, right: 129, bottom: 64 } });
  scene.groundNavigation.alignSpawn(actor);
  assert.deepEqual([actor.x, actor.y], [304, 16]);
  pursueStationaryPlayer(scene, actor);
});

test('quicksand remains traversable and recovery clears stale path state', () => {
  const { scene, actor } = fixture();
  for (let y = -3; y <= 3; y++) for (let x = 2; x <= 8; x++) scene.grid.set(`${x},${y}`, 8);
  actor.path = [{ x: 100, y: 100 }]; actor.pathIdx = 7; actor.lastPath = 99999;
  scene.groundNavigation.alignSpawn(actor);
  assert.deepEqual(actor.path, []);
  assert.equal(actor.pathIdx, 0);
  assert.equal(actor.lastPath, -Infinity);
  pursueStationaryPlayer(scene, actor);
});

test('a fully blocked player region does not cause an unbounded placement search', () => {
  const { scene, actor } = fixture();
  for (let y = -9; y <= 9; y++) for (let x = -9; x <= 9; x++) scene.grid.set(`${x},${y}`, 7);
  assert.equal(scene.groundNavigation.reachableSpawnPoint(actor, 304, 16), undefined);
});
