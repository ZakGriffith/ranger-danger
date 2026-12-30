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

const { CFG } = require('../src/config.ts');
const { NORTH_FALLS_FOUNDATIONS, northFallsFoundationAt } = require('../src/terrain/northFalls.ts');
const { NORTH_FALLS_ID, LEVELS } = require('../src/levels.ts');
const { NorthFallsNet, NORTH_FALLS_FORD, NORTH_FALLS_SHORES, NORTH_FALLS_START } = require('../src/terrain/northFalls.ts');
const { NorthFallsCurrent, northFallsBank, landingPoint } = require('../src/terrain/northFallsCurrent.ts');
const { RIVER_TILE_BRIDGE, RIVER_TILE_LAND, RIVER_TILE_ROCK, RIVER_TILE_WOODS } = require('../src/assets/art/riverGeometry.ts');
const { PathingSystem } = require('../src/systems/PathingSystem.ts');
const { findPath, gridSet } = require('../src/systems/Pathfinding.ts');

function fixture() {
  const net = new NorthFallsNet(),
    grid = new Map();
  for (let x = 0; x < 32; x++) for (let y = 0; y < 32; y++) gridSet(grid, x, y, net.tileKind(x, y));
  const path = new PathingSystem({ grid, player: NORTH_FALLS_START });
  return { net, grid, path };
}

test('North Falls starts on land with two reachable shorelines and a traversable ford', () => {
  const { net, grid, path } = fixture();
  assert.ok(LEVELS.find((level) => level.id === NORTH_FALLS_ID).implemented);
  const start = path.worldToTile(NORTH_FALLS_START.x, NORTH_FALLS_START.y);
  assert.equal(net.tileKind(start.x, start.y), RIVER_TILE_LAND);
  for (const [x, y] of [...NORTH_FALLS_SHORES, ...NORTH_FALLS_FORD]) {
    assert.equal(net.tileKind(x, y), RIVER_TILE_LAND);
    assert.ok(findPath(grid, x, y, start.x, start.y).length);
  }
  for (let x = 15; x <= 20; x++) assert.equal(net.tileKind(x, 22), RIVER_TILE_BRIDGE);
  assert.ok(path.riverRoutesOpen(net, 6, 12, 2), 'a tower can still be built on the open bank');
  for (const [x, y] of NORTH_FALLS_SHORES) assert.ok(!path.riverRoutesOpen(net, x, y, 1));
});

test('the painted pines block walking and building while the adjoining grass stays reachable', () => {
  const { net, grid } = fixture();
  for (const [x, y] of [[2, 18], [2, 19], [3, 19], [4, 22], [29, 11], [28, 20], [27, 24],
    [6, 24], [7, 25], [9, 26], [22, 26]]) {
    assert.equal(net.tileKind(x, y), RIVER_TILE_WOODS);
    assert.equal(net.isBankTile(x, y), false);
  }
  for (const [x, y] of [[3, 18], [4, 19], [5, 22], [28, 11], [27, 20], [7, 23], [9, 25]]) {
    assert.ok(net.isBankTile(x, y));
    assert.ok(findPath(grid, 10, 14, x, y).length);
  }
});

test('one open square is enough and the last wall or tower is rejected', () => {
  const { net, grid, path } = fixture();
  for (const [x, y] of [
    [10, 13],
    [9, 14],
    [10, 15],
  ])
    gridSet(grid, x, y, 1);
  assert.ok(path.riverRoutesOpen(net, 8, 13, 1));
  assert.ok(!path.riverRoutesOpen(net, 11, 14, 1));
  assert.ok(!path.riverRoutesOpen(net, 11, 14, 2));
});

const west = { x: 330, y: 466 },
  east = { x: 790, y: 466 };
for (let lane = 0; lane < 3; lane++) {
  test('lane ' + lane + ' plunges once and follows the Ranger even after a mid-swim crossing', () => {
    for (const destination of [west, east]) {
      const route = new NorthFallsCurrent(lane, 0),
        stages = new Set();
      let last,
        submerged = 0;
      for (let time = 0; time < 8000; time += 16) {
        const player = time < 2930 ? (destination === west ? east : west) : destination;
        const pose = route.sample(time, 16, player);
        stages.add(pose.stage);
        if (pose.stage === 'splash') submerged += 16;
        if (last?.stage === 'pool') assert.ok(Math.hypot(pose.x - last.x, pose.y - last.y) < 6);
        last = pose;
        if (pose.stage === 'land') break;
      }
      assert.deepEqual([...stages], ['upstream', 'drop', 'splash', 'pool', 'land']);
      assert.equal(submerged, 64);
      assert.deepEqual({ x: last.x, y: last.y }, landingPoint(northFallsBank(destination)));
    }
  });
}

test('only the two exact spire footprints snap to build sites and both remain solid cliff', () => {
  const { net, grid } = fixture();
  const sites = [];
  for (let x = 0; x < 32; x++) for (let y = 0; y < 32; y++) {
    if (net.isFoundation(x, y)) sites.push({ x, y });
  }
  assert.deepEqual(sites, NORTH_FALLS_FOUNDATIONS);
  assert.equal(sites.length, 2);
  for (const site of sites) {
    for (let i = 0; i < 2; i++) for (let j = 0; j < 2; j++) {
      const x = site.x + i, y = site.y + j;
      assert.equal(grid.get(x + ',' + y), RIVER_TILE_ROCK);
      assert.deepEqual(northFallsFoundationAt((x + .5) * CFG.tile, (y + .5) * CFG.tile), site);
    }
    assert.equal(northFallsFoundationAt((site.x + 2.5) * CFG.tile, site.y * CFG.tile), undefined);
  }
});

test('basic arrow, cannon and laser towers cover every falling lane from a reachable spire', () => {
  const { net, grid } = fixture();
  for (const site of NORTH_FALLS_FOUNDATIONS) {
    const bankX = site.x < 16 ? 8 : 23;
    assert.ok(net.isBankTile(bankX, 11));
    assert.ok(findPath(grid, 10, 14, bankX, 11).length);
    const nearEdge = Math.max(site.x, Math.min(site.x + 2, bankX + .5));
    const distance = Math.hypot(bankX + .5 - nearEdge, 11.5 - (site.y + 2)) * CFG.tile;
    assert.ok(distance <= CFG.buildRadius);
  }
  for (let lane = 0; lane < 3; lane++) {
    const route = new NorthFallsCurrent(lane, 0);
    for (const time of [1100, 1450, 1819]) {
      const pose = route.sample(time, 0, west);
      assert.equal(pose.stage, 'drop');
      const distance = Math.min(...NORTH_FALLS_FOUNDATIONS.map(({ x, y }) =>
        Math.hypot((x + 1) * CFG.tile - pose.x, (y + 1) * CFG.tile - pose.y)));
      for (const kind of ['arrow', 'cannon', 'laser']) assert.ok(distance <= CFG.tower.kinds[kind].levels[0].range);
    }
  }
});

test('swimmers surface high in the foam and take about two simulation seconds to cross the pool', () => {
  for (const lane of [0, 1, 2]) for (const player of [west, east]) {
    const route = new NorthFallsCurrent(lane, 0);
    assert.equal(route.sample(1819, 16, player).stage, 'drop');
    const splash = route.sample(1820, 1, player);
    assert.equal(splash.stage, 'splash');
    const surface = route.sample(1884, 64, player);
    assert.equal(surface.stage, 'pool');
    assert.ok(surface.immersion < .3 && surface.y - splash.y < 10);
    const swimming = route.sample(2884, 1000, player);
    assert.equal(Math.abs(swimming.drift), 81);
    assert.ok(swimming.immersion < .5);
    assert.equal(route.sample(3684, 800, player).stage, 'pool');
    assert.equal(route.sample(3984, 300, player).stage, 'land');
  }
});

test('Shock Tower covers each outer lane during the drop and reaches the central lane at Tier 3', () => {
  for (const lane of [0, 1, 2]) {
    const route = new NorthFallsCurrent(lane, 0);
    let closest = Infinity;
    for (let time = 1100; time < 1820; time += 10) {
      const pose = route.sample(time, 0, west);
      for (const { x, y } of NORTH_FALLS_FOUNDATIONS) {
        closest = Math.min(closest, Math.hypot((x + 1) * CFG.tile - pose.x, (y + 1) * CFG.tile - pose.y));
      }
    }
    const first = CFG.tower.kinds.lightning.levels.findIndex(level => level.range >= closest);
    assert.equal(first, lane === 1 ? 2 : 0);
  }
});

test('cannon prediction follows the plunge without advancing swimmers or aiming through the splash', () => {
  const route = new NorthFallsCurrent(2, 0);
  const expected = new NorthFallsCurrent(2, 0);
  const hit = route.intercept(900, west, () => 550);
  const atImpact = expected.sample(1450, 0, west);
  assert.equal(atImpact.stage, 'drop');
  assert.deepEqual(hit, { x: atImpact.x, y: atImpact.y });
  assert.equal(route.intercept(1750, west, () => 400), null);
  assert.equal(route.intercept(1860, west, () => 0), null);
  assert.ok(route.intercept(1884, west, () => 0));
  assert.ok(route.intercept(2270, east, () => 600));
  assert.deepEqual(route.sample(2280, 16, west), expected.sample(2280, 16, west));
});

const { inNorthFallsCurrent, riverCenter, NORTH_FALLS_FORD_Y, NORTH_FALLS_OUTLET_Y } = require('../src/terrain/northFalls.ts');
const { NorthFallsLoot } = require('../src/terrain/northFallsLoot.ts');

test('only water catches drops, including near the cliff and pool edges', () => {
  for (const [x, y] of [[511, 5], [420, 160], [409, 280], [585, 290], [555, 302], [489, 370]]) {
    assert.ok(inNorthFallsCurrent(x, y));
  }
  const { net } = fixture();
  for (const [x, y] of [[195, 308], [803, 316], [245, 319], [723, 318], [360, 403],
    [417, 427], [488, 490], [701, 560], [200, 385], [798, 364], [336, 400], [656, 400], [560, 720], [330, 466]]) {
    assert.ok(!inNorthFallsCurrent(x, y));
    assert.deepEqual(net.coinLanding(x, y), { x, y });
  }
});

test('unreachable dry drops are recoverable without floating across the cliffs or woods', () => {
  const { net } = fixture();
  for (const [x, y] of [[672, 192], [320, 224], [-140, 550], [1000, 980]]) {
    assert.ok(!inNorthFallsCurrent(x, y));
    const coin = net.coinLanding(x, y);
    assert.ok(net.isBankTile(Math.floor(coin.x / CFG.tile), Math.floor(coin.y / CFG.tile)));
    assert.ok(!inNorthFallsCurrent(coin.x, coin.y));
  }
});

test('coins tumble, splash, then drift to protected dry ground on either bank', () => {
  const { net } = fixture();
  for (const player of [west, east]) {
    for (const origin of [{ x: 440, y: 0 }, { x: 561, y: 196 }, { x: 492, y: 352 }]) {
      const scatter = { x: player === west ? -12 : 12, y: 9 };
      const flow = new NorthFallsLoot(origin, scatter);
      let pose = flow.advance(0, player);
      assert.equal(pose.x, origin.x);
      assert.equal(pose.y, origin.y);
      const stages = new Set();
      for (let i = 0; i < 600; i++) {
        const next = flow.advance(16, player);
        assert.ok(Math.hypot(next.x - pose.x, next.y - pose.y) < 16);
        pose = next;
        stages.add(pose.stage);
        if (pose.stage === 'shore') break;
      }
      assert.equal(stages.has('fall'), origin.y < 310);
      assert.equal(stages.has('splash'), origin.y < 310);
      assert.ok(stages.has('float'));
      assert.equal(pose.stage, 'shore');
      const bank = northFallsBank(player), point = landingPoint(bank);
      assert.equal(pose.x, point.x + scatter.x);
      assert.ok(!inNorthFallsCurrent(pose.x, pose.y));
      assert.equal(pose.angle, 0);
      const tile = [Math.floor(pose.x / CFG.tile), Math.floor(pose.y / CFG.tile)];
      assert.deepEqual(tile, NORTH_FALLS_SHORES[bank]);
      assert.ok(net.isBankTile(...tile));
    }
  }
});

test('pool coins drift at half the swimmer speed after the splash', () => {
  const { NORTH_FALLS_SWIM_SPEED } = require('../src/terrain/northFallsCurrent.ts');
  const start = { x: 500, y: landingPoint(0).y + 3 };
  for (const player of [west, east]) {
    const flow = new NorthFallsLoot(start, { x: 0, y: 0 });
    const pose = flow.advance(1000, player);
    assert.equal(pose.stage, 'float');
    assert.equal(Math.abs(pose.x - start.x), NORTH_FALLS_SWIM_SPEED / 2);
  }
});

test('a floating coin turns smoothly when the Ranger changes banks and respects paused time', () => {
  const flow = new NorthFallsLoot({ x: 500, y: 340 }, { x: 0, y: 0 });
  const left = flow.advance(480, west);
  assert.ok(left.x < 500);
  assert.deepEqual(flow.advance(0, west), left);
  const turn = flow.advance(16, east);
  assert.ok(turn.x > left.x && turn.x - left.x < 3);
  const result = flow.advance(6000, east);
  assert.equal(result.stage, 'shore');
  assert.equal(result.x, landingPoint(1).x);
});

test('even the inner edges of coin piles stay out of the plunge pool', () => {
  for (const player of [west, east]) {
    for (const x of [-12, 0, 12]) for (const y of [-9, 9]) {
      const flow = new NorthFallsLoot({ x: 514, y: 160 }, { x, y });
      const pose = flow.advance(6000, player);
      assert.equal(pose.stage, 'shore');
      assert.ok(!inNorthFallsCurrent(pose.x, pose.y));
      const tile = [Math.floor(pose.x / CFG.tile), Math.floor(pose.y / CFG.tile)];
      assert.deepEqual(tile, NORTH_FALLS_SHORES[northFallsBank(player)]);
    }
  }
});

test('lower river drops follow the bend at half speed regardless of the Ranger’s bank', () => {
  const { NORTH_FALLS_SWIM_SPEED } = require('../src/terrain/northFallsCurrent.ts');
  const start = { x: riverCenter(NORTH_FALLS_OUTLET_Y), y: NORTH_FALLS_OUTLET_Y };
  assert.ok(inNorthFallsCurrent(start.x, start.y));
  const route = new NorthFallsLoot(start, { x: 0, y: 0 });
  const pose = route.advance(1000, west);
  assert.equal(pose.stage, 'float');
  assert.equal(pose.y, start.y + NORTH_FALLS_SWIM_SPEED / 2);
  assert.equal(pose.x, riverCenter(pose.y));
  assert.deepEqual(route.advance(0, east), pose);
  const bend = route.advance(2000, east);
  assert.equal(bend.x, riverCenter(bend.y));
  assert.ok(bend.x > pose.x);
  const landed = route.advance(5000, west);
  assert.equal(landed.stage, 'shore');
  assert.equal(landed.y, NORTH_FALLS_FORD_Y);
  assert.ok(landed.x < bend.x);
  assert.deepEqual(route.advance(1000, east), landed);
});

test('coins from both river edges stay in the channel and settle on walkable ford stones', () => {
  const { net } = fixture();
  const top = (NORTH_FALLS_FORD[0][1] - 1) * CFG.tile;
  for (const y of [445, 500, 552, 625, top - 1]) {
    for (const side of [-1, 1]) {
      let x = riverCenter(y);
      assert.ok(inNorthFallsCurrent(x, y));
      while (inNorthFallsCurrent(x + side, y)) x += side;
      const route = new NorthFallsLoot({ x, y }, { x: side * 12, y: side * 9 });
      let pose = route.advance(0, west);
      assert.ok(Math.abs(pose.x - x) < 1e-6);
      for (let i = 0; i < 600 && pose.stage === 'float'; i++) {
        const next = route.advance(16, east);
        assert.ok(next.y > pose.y);
        if (next.y < top) assert.ok(inNorthFallsCurrent(next.x, next.y));
        pose = next;
      }
      assert.equal(pose.stage, 'shore');
      assert.equal(pose.angle, 0);
      assert.equal(net.tileKind(Math.floor(pose.x / CFG.tile), Math.floor(pose.y / CFG.tile)), RIVER_TILE_BRIDGE);
      assert.ok(!inNorthFallsCurrent(pose.x, pose.y));
    }
  }
  for (const y of [top, NORTH_FALLS_FORD_Y, 800]) assert.ok(!inNorthFallsCurrent(riverCenter(y), y));
});
