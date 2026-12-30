const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const { test } = require('node:test');
const ts = require('typescript');
const { createCanvas } = require('canvas');
const cache = new Map();
function load(file) {
  file = path.resolve(__dirname, '..', file);
  if (cache.has(file)) return cache.get(file);
  const exports = {}; cache.set(file, exports);
  const code = ts.transpileModule(fs.readFileSync(file, 'utf8'), {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022, esModuleInterop: true },
  }).outputText;
  vm.runInNewContext(code, { exports, console, window: {}, document: { createElement: () => createCanvas(1,1) }, require(id) {
    if (id === 'phaser') return { Textures: { FilterMode: { LINEAR: 1 } }, Math: { Between: min => min } };
    if (id.includes('/entities/')) return {};
    if (id.endsWith('/audio/sfx')) return { SFX: { play() {} } };
    if (id.endsWith('/debug.config')) return { DEBUG: { path: { enabled: false } } };
    if (id.endsWith('/viewport') || id.endsWith('/state/xpAwards')) return {};
    return load(path.resolve(path.dirname(file), id + '.ts'));
  } });
  return exports;
}
const { LEVELS, isLevelUnlocked, campaignPosition } = load('src/levels.ts');
const { forestLandmarkTile, isForestLandmarkSolid } = load('src/terrain/forestLandmarks.ts');
const { SpawnSystem } = load('src/systems/SpawnSystem.ts');
const { EndSystem } = load('src/systems/EndSystem.ts');
const { EndState } = load('src/state/EndState.ts');
const { WaveState } = load('src/state/WaveState.ts');
const { PathingSystem } = load('src/systems/PathingSystem.ts');
const { GroundNavigationSystem } = load('src/systems/GroundNavigationSystem.ts');

test('six ordered chapters have four unique levels and a final boss slot', () => {
  assert.equal(LEVELS.length, 24);
  assert.equal(new Set(LEVELS.map(l => l.id)).size, 24);
  const chapters = ['woodlands', 'river', 'desert', 'infected', 'ice', 'lava'];
  chapters.forEach((chapter, i) => {
    const levels = LEVELS.slice(i * 4, i * 4 + 4);
    assert.ok(levels.every(l => l.chapter === chapter));
    assert.equal(levels.filter(l => l.boss).length, 1);
    assert.ok(levels[3].boss);
  });
  LEVELS.forEach((l, i) => assert.equal(l.connectsTo[0], LEVELS[i + 1]?.id));
  assert.equal(LEVELS.find(l => l.id === 9).biome, 'infected');
  assert.equal(LEVELS.find(l => l.id === 6).name, 'Fissures');
  assert.equal(LEVELS.find(l => l.id === 7).name, 'Sand Dunes');
  assert.equal(LEVELS.find(l => l.id === 8).name, 'Desert Temple');
});

const { FRONTIER, frontierEnemy, frontierRoster } = load('src/state/frontier.ts');
const { frontierBlock } = load('src/terrain/frontier/layout.ts');
const { FrontierStrikeState, STRIKES } = load('src/state/FrontierStrikeState.ts');

test('campaign rosters cover all eleven missions with valid openers, finishers and boss slots', () => {
  const { CHAPTER_ENEMIES } = load('src/state/chapterEnemies.ts');
  const { CHAPTER_ART } = load('src/assets/art/chapterEnemies/textures.ts');
  const { isWaveOnlyLevel } = load('src/levels.ts');
  const used = new Set();
  assert.ok(LEVELS.every(l => l.implemented));
  assert.deepEqual(Object.keys(FRONTIER).map(Number), [9,10,11,12,13,14,15,16,17,23,24]);
  for (const level of LEVELS.filter(l => FRONTIER[l.id])) {
    const plan = FRONTIER[level.id];
    assert.equal(!!plan.boss, !!level.boss, level.name);
    assert.equal(isWaveOnlyLevel(level.id), !level.boss, level.name);
    assert.ok(level.waveSize >= 100 && level.waveCount >= 3);
    plan.open.forEach((kind, i) => assert.equal(frontierEnemy(plan, 0, i, level.waveSize), kind));
    for (let i = 0; i < level.waveCount; i++) {
      assert.equal(frontierEnemy(plan, i, level.waveSize - 1, level.waveSize), plan.packs[i % plan.packs.length]);
    }
    for (const kind of frontierRoster(plan)) {
      const stats = CFG.enemy[kind.replace(/^infected_/, "")];
      assert.ok(stats.hp > 0 && stats.dmg > 0 && stats.speed > 0, kind);
      if (!CHAPTER_ENEMIES[kind]) continue;
      used.add(kind);
      const { width, height, scale, draw } = CHAPTER_ART[kind];
      assert.equal(typeof draw, 'function');
      if (!CHAPTER_ENEMIES[kind].flying) assert.ok(Math.max(width, height) * scale * 1.15 < CFG.tile, kind);
    }
  }
  assert.deepEqual(used, new Set(Object.keys(CHAPTER_ENEMIES)));
});

test('frontier terrain leaves every open tile reachable and all block exits connected', () => {
  const size = CFG.chunkSize;
  for (const id of Object.keys(FRONTIER).map(Number)) {
    for (let cy = -3; cy <= 3; cy++) for (let cx = -3; cx <= 3; cx++) {
      const sites = frontierBlock(id, cx, cy);
      const label = id + ' at ' + cx + ',' + cy;
      assert.ok(sites.length, label);
      const blocked = new Set();
      for (const site of sites) {
        const x0 = site.x - cx * size, y0 = site.y - cy * size;
        assert.ok(x0 > 0 && y0 > 0 && x0 + site.w < size && y0 + site.h < size, label);
        for (let y = 0; y < site.h; y++) for (let x = 0; x < site.w; x++) {
          const key = (y0 + y) * size + x0 + x;
          assert.ok(!blocked.has(key), label + ' overlap ' + key);
          assert.ok(Math.max(Math.abs(site.x + x + .5), Math.abs(site.y + y + .5)) >= 3, label);
          blocked.add(key);
        }
      }
      const open = new Set([0]);
      for (const k of open) {
        const x = k % size, y = Math.floor(k / size);
        for (const [i,j] of [[x-1,y],[x+1,y],[x,y-1],[x,y+1]]) {
          if (i >= 0 && i < size && j >= 0 && j < size && !blocked.has(j*size+i)) open.add(j*size+i);
        }
      }
      assert.equal(open.size + blocked.size, size*size, label);
    }
  }
});

test('frontier warnings stay put, allow a real second to dodge at fast speed, hit once and reset', () => {
  for (const kind of Object.keys(STRIKES)) {
    const state = new FrontierStrikeState(kind);
    const { rest, radius } = STRIKES[kind];
    state.advance(rest, 1, 25, 20);
    if (kind === 'vent') state.advance(5000 * 1.25, 1.25, 25, 20);
    assert.equal(state.phase, 'warning');
    assert.equal(state.advance(3750, 3.75, 25, 20), false);
    assert.equal(state.phase, 'warning');
    assert.equal(state.advance(110, 1, 26 + radius, 20), false);
    assert.equal(state.x, 25);
    assert.equal(state.phase, 'impact');
    state.advance(1500, 1, 0, 0);
    assert.equal(state.phase, 'rest');
    state.advance(rest, 1, 0, 0);
    if (kind === 'vent') state.advance(5000 * 1.25, 1.25, 0, 0);
    assert.equal(state.advance(2110, 1, 0, 0), true);
    assert.equal(state.advance(1, 1, 0, 0), false);
    state.reset();
    assert.equal(state.phase, 'rest');
  }
});

test('each ice mission has its own hazard and fixed vents do not track the Ranger', () => {
  assert.deepEqual([10, 11, 12, 13].map(id => FRONTIER[id].strike), ['vent', 'fracture', 'spikes', 'wave']);
  const vent = new FrontierStrikeState('vent');
  vent.advance(STRIKES.vent.rest, 1, 20, 20, () => undefined);
  assert.equal(vent.phase, 'rest');
  vent.advance(16, 1, 20, 20, () => ({ x: 50, y: 50 }));
  assert.deepEqual([vent.x, vent.y], [50, 50]);
  assert.equal(vent.phase, 'cracking');
  vent.advance(6250, 1.25, 50, 90);
  assert.equal(vent.phase, 'warning');
  assert.equal(vent.advance(2100, 1, 50, 90), false);
  assert.equal(vent.phase, 'impact');
});

test('ice cracks grow for five seconds at normal speed before the targeting ring, without delaying damage', () => {
  const vent = new FrontierStrikeState('vent');
  const { paintStrike } = load('src/assets/art/frontier/strike.ts');
  const blank = { clear() { return this; }, setPosition() { return this; } };
  const step = ms => vent.advance(ms * 1.25, 1.25, 50, 50);
  step(6600);
  assert.equal(vent.phase, 'cracking');
  assert.equal(step(2500), false);
  assert.equal(vent.progress, .5);
  paintStrike(blank, blank, vent);
  assert.equal(step(2499), false);
  assert.equal(vent.phase, 'cracking');
  assert.equal(step(1), false);
  assert.equal(vent.phase, 'warning');
  assert.equal(vent.progress, 0);
  assert.equal(step(1679), false);
  assert.equal(step(1), true);
  assert.equal(vent.phase, 'impact');
});

test('a frost wave stays on its marked heading, hits once across a skipped frame and can be sidestepped', () => {
  const launch = () => {
    const wave = new FrontierStrikeState('wave');
    wave.advance(STRIKES.wave.rest, 1, 100, 0, () => ({ x: 0, y: 0 }));
    assert.equal(wave.advance(2100, 1, 100, 0), false);
    return wave;
  };
  const wave = launch();
  assert.equal(wave.advance(200, 1, 100, 0), false);
  assert.equal(wave.advance(300, 1, 100, 0), true);
  assert.equal(wave.advance(50, 1, 140, 0), false);
  assert.equal(launch().advance(900, 1, 100, STRIKES.wave.radius + 1), false);
});

test('countdowns contract inside a fixed ground ellipse with matching vertical reach', () => {
  const { paintAreaCue } = load('src/assets/art/impactWarning.ts');
  const { groundDistance } = load('src/state/groundImpact.ts');
  const edges = [];
  const g = {
    fillStyle() { return this; }, fillEllipse() { return this; }, lineStyle() { return this; },
    strokeEllipse(x, y, w, h) { edges.push([w, h]); return this; },
  };
  for (const t of [0, .5, 1]) paintAreaCue(g, 0, 0, 50, t);
  assert.deepEqual(edges[0], [100, 64]);
  assert.deepEqual(edges[0], edges[4]);
  assert.deepEqual(edges[0], edges[8]);
  assert.equal(edges[2][0] / 2, edges[6][0]);
  assert.equal(edges.length, 10);
  assert.equal(groundDistance(0, 0, 0, 32), 50);
  assert.ok(groundDistance(0, 0, 0, 33) > 50);
  assert.ok(groundDistance(0, 0, 49, 0) < 50);
});

const { CFG } = load('src/config.ts');
const { cityBlock, CITY_FOOTPRINTS } = load('src/terrain/lostCity.ts');

test('The Lost City follows Desert Temple and uses the six-wave Desert finale', () => {
  const { LOST_CITY_ID, previousLevel } = load('src/levels.ts');
  const city = LEVELS.find(l => l.id === LOST_CITY_ID);
  assert.equal(city.implemented, true);
  assert.equal(city.waveCount, 6);
  assert.equal(city.boss, 'biome');
  assert.equal(previousLevel(city.id).name, 'Desert Temple');
  assert.equal(isLevelUnlocked({}, city.id), false);
  assert.equal(isLevelUnlocked({8:{easy:true}}, city.id), true);
  assert.equal(previousLevel(9), city);
});

test('Jackals give up the alley route when a tower cuts it off', () => {
  const { LostCitySystem } = load('src/systems/LostCitySystem.ts');
  let blocked = false;
  const scene = {
    player: { x: 0, y: 0 }, vTime: 0,
    cameras: { main: { worldView: { top: -320, bottom: 320 } } },
    pathing: { bodyLineBlocked() { return blocked; } },
  };
  const city = new LostCitySystem(scene);
  const entrances = new Set();
  for (let side=0; side<4; side++) {
    const entry = city.packEntry(side);
    assert.ok(Math.abs(entry.y) > 320);
    entrances.add(entry.x + ',' + entry.y);
    const enemy = { speed: 102, body: { center: entry, halfWidth: 9, halfHeight: 8 } };
    city.guidePack(enemy, entry);
    assert.equal(city.alleyExit(enemy).x, entry.x);
    blocked = true;
    assert.equal(city.alleyExit(enemy), undefined);
    blocked = false;
    assert.equal(city.alleyExit(enemy), undefined);
  }
  assert.equal(entrances.size,4);
});

test('Lost City streets stay connected on both sides of every collapse', () => {
  const size = CFG.chunkSize;
  for (let cy = -8; cy <= 8; cy++) for (let cx = -8; cx <= 8; cx++) {
    const { sites, lane } = cityBlock(cx, cy);
    const ox = cx * size, oy = cy * size;
    const occupied = new Set();
    for (const site of sites) {
      const [w,h] = CITY_FOOTPRINTS[site.kind];
      assert.ok(site.x > ox && site.y > oy && site.x+w < ox+size && site.y+h < oy+size);
      if (site.kind !== 'breach') assert.ok(site.x + w <= lane || site.x > lane);
      for (let y=site.y; y<site.y+h; y++) for (let x=site.x; x<site.x+w; x++) {
        const index = (y-oy)*size + x-ox;
        assert.ok(!occupied.has(index), `${site.kind} overlaps another site at ${x},${y}`);
        occupied.add(index);
      }
    }
    const reached = new Set([0]);
    for (const index of reached) {
      for (const next of [index-1,index+1,index-size,index+size]) {
        if (next < 0 || next >= size*size || occupied.has(next)) continue;
        if (Math.abs(index%size-next%size) > 1) continue;
        reached.add(next);
      }
    }
    assert.equal(reached.size + occupied.size, size*size, `unreachable pocket in ${cx},${cy}`);
  }
});

test('Lost City opens three-tile shortcuts before waves two and four', () => {
  const { LostCitySystem } = load('src/systems/LostCitySystem.ts');
  const scene = {
    player: { x: 0, y: 0 }, waveState: { wave: 0 },
    grid: new Map(), gridVersion: 0, _wallCheckCache: new Map(),
    cameras: { main: { worldView: { contains: () => false } } },
    textures: { exists: () => true }, physics: { add: { existing() {} } },
    add: {
      image() { return { setOrigin() { return this; }, setScale() { return this; }, setDepth() { return this; }, setTexture() { return this; } }; },
      zone() { return { destroy() { bodies.delete(this); } }; },
    },
    wallGroup: { add: body => bodies.add(body) },
    pathing: { syncWallTile(x,y,blocked) { tiles.set(`${x},${y}`,blocked); }, rebuildGapBlockers() {} },
  };
  const bodies = new Set(), tiles = new Map();
  const city = new LostCitySystem(scene);
  city.generateChunk(-1,-1);
  city.generateChunk(0,0);
  const initialBodies = bodies.size;
  const check = (x,y,blocked) => {
    for (let i=0;i<3;i++) {
      assert.equal(scene.grid.has(`${x+i},${y}`),blocked);
      assert.equal(tiles.get(`${x+i},${y}`),blocked);
    }
  };
  check(-9,-5,true); check(7,5,true);
  scene.waveState.wave=1; city.update();
  check(-9,-5,false); check(7,5,true);
  assert.equal(bodies.size,initialBodies-1);
  scene.grid.set('-8,-5',1);
  scene.waveState.wave=3; city.update();
  check(7,5,false);
  city.generateChunk(-1,-1);
  assert.equal(scene.grid.get('-8,-5'),1);
  assert.equal(bodies.size,initialBodies-2);
  const other = [1,2,3,4,5,6,7,8].find(cx => cityBlock(cx,0).sites.some(site=>site.kind==='breach'));
  const sealed = cityBlock(other,0).sites.find(site=>site.kind==='breach');
  city.generateChunk(other,0);
  assert.equal(scene.grid.has(`${sealed.x},${sealed.y}`),false);
});

test('Deepwood props stream out and return without duplicates or recreating shared textures', () => {
  const { ForestLandmarkSystem } = load('src/systems/ForestLandmarkSystem.ts');
  const textures=new Set(), images=[];
  const scene={levelId:18, textures:{exists:key=>textures.has(key), addCanvas(key) { textures.add(key); return {setFilter(){}}; }},
    add:{image(x,y,key) {
      const image={x,y,key,active:true,setOrigin(){return this;},setDisplaySize(){return this;},setDepth(){return this;},destroy(){this.active=false;}};
      images.push(image); return image;
    }} };
  const system=new ForestLandmarkSystem(scene);
  const live=()=>images.filter(image=>image.active);
  system.refreshAround(0,0);
  const first=live().length;
  assert.equal(first,37);
  system.refreshAround(0,0); assert.equal(images.length,first);
  system.refreshAround(12,12); assert.equal(live().length,36);
  system.refreshAround(0,0); assert.equal(live().length,first);
  assert.equal(textures.size,4);
  assert.equal(new Set(live().map(image=>`${image.x},${image.y},${image.key}`)).size,first);
});

test('Deepwood roads and decoration join across independently rendered chunk edges', () => {
  const { createDeepwoodGroundCanvas } = load('src/assets/art/deepwood/ground.ts');
  const full=createDeepwoodGroundCanvas(-32,-192,64), joined=createCanvas(128,128), c=joined.getContext('2d');
  for(let y=0;y<2;y++) for(let x=0;x<2;x++) c.drawImage(createDeepwoodGroundCanvas(-32+x*32,-192+y*32,32),x*64,y*64);
  const a=full.getContext('2d').getImageData(0,0,128,128).data, b=c.getImageData(0,0,128,128).data;
  let total=0,max=0;
  for(let i=0;i<a.length;i++) { const delta=Math.abs(a[i]-b[i]); total+=delta; max=Math.max(max,delta); }
  assert.ok(total/a.length<.2,`average seam difference ${total/a.length}`);
  assert.ok(max<=6,`maximum seam difference ${max}`);
});

test('unlocks follow the campaign route while existing medals retain their level identity', () => {
  const medals = { 1: { easy: true }, 2: { easy: true }, 6: { hard: true } };
  assert.equal(isLevelUnlocked(medals, 18), true);
  assert.equal(isLevelUnlocked(medals, 19), false);
  assert.equal(isLevelUnlocked(medals, 4), false);
  medals[18] = { easy: true };
  assert.equal(isLevelUnlocked(medals, 19), true);
  medals[19] = { easy: true };
  assert.equal(isLevelUnlocked(medals, 4), true);
  assert.equal(isLevelUnlocked(medals, 6), true);
  assert.equal(isLevelUnlocked(medals, 7), true);
  assert.equal(isLevelUnlocked(medals, 999), false);
  assert.equal(campaignPosition(18), 3);
  assert.equal(campaignPosition(6), 9);
});

function finalWave(levelId, live = 0) {
  const scene = {
    levelId, biome: LEVELS.find(l => l.id === levelId).biome, difficulty: 'easy',
    levelWaveSize: 10, levelWaveCount: 4, vTime: 1000,
    endState: new EndState(), waveState: new WaveState(), bossState: { endlessBossesCleared: 0 },
    hud: { syncCountdown() {}, pushHud() {} },
    enemies: { children: { iterate(callback) { for (let i = 0; i < live; i++) callback({ active: true }); } } },
  };
  Object.assign(scene.waveState, { wave: 3, waveStartAt: 0, waveBreakUntil: 0, waveSpawned: 10, waveKills: 10 });
  scene.spawn = new SpawnSystem(scene);
  return scene;
}

const { CampaignPackState } = load('src/state/CampaignPackState.ts');
const { campaignPacks } = load('src/state/campaignPacks.ts');

test('Wendigo announces each opening pack before the break ends and never sends an extra burst', () => {
  const scene = finalWave(19);
  const wave = scene.waveState;
  wave.reset();
  wave.startInitialBuildPhase(10000);
  scene.levelWaveSize = 120;
  const events = [];
  scene.spawn.releasePack = pack => {
    events.push(pack);
    pack.members.forEach(() => wave.recordSpawn());
  };
  scene.spawn.spawnRunnerPack = () => assert.fail('unannounced pack');
  const tick = time => scene.spawn.updateSpawning(time, 16);
  tick(0);
  tick(5000);
  const first = scene.spawn.incomingPack;
  tick(9999);
  assert.deepEqual(events, []);
  tick(10000);
  tick(10016);
  assert.deepEqual(events, [first]);
  assert.equal(wave.waveSpawned, first.members.length);
  assert.ok(first.members.includes('spider'));

  wave.enterWaveBreak(11000, 15000);
  tick(11000);
  tick(21000);
  const second = scene.spawn.incomingPack;
  tick(25999);
  assert.equal(wave.waveSpawned, 0);
  tick(26000);
  tick(26016);
  assert.deepEqual(events, [first, second]);
  assert.equal(wave.waveSpawned, second.members.length);
});

test('first groups start just beyond each camera edge, then return to the normal radius', () => {
  const scene = finalWave(18);
  const view = { left: -800, right: 800, top: -320, bottom: 320 };
  scene.cameras = { main: { worldView: view } };
  scene.player = { x: 20, y: -12 };
  scene.spawnDist = 32;
  scene.waveState.enterWaveBreak(1000, 15000);
  scene.vTime = scene.waveState.waveBreakUntil;
  for (const [angle, axis, edge] of [[0, 'x', 800], [Math.PI, 'x', -800],
      [Math.PI / 2, 'y', 320], [-Math.PI / 2, 'y', -320]]) {
    const point = scene.spawn.waveSpawnPoint(angle);
    assert.equal(point[axis], edge + Math.sign(edge) * 96);
  }
  scene.vTime += 12000;
  assert.equal(scene.spawn.waveSpawnPoint(0).x, scene.player.x + 32 * scene.spawnDist);
});

test('a blocked wave spawn stays offscreen when choosing a nearby free tile', () => {
  const scene = finalWave(18);
  scene.grid = new Map([['0,10', 3]]);
  const view = { contains: (x, y) => Math.abs(x) < 480 && Math.abs(y) < 320 };
  scene.cameras = { main: { worldView: view } };
  const point = scene.spawn.safeSpawnPos(16, 336, true);
  assert.equal(view.contains(point.x, point.y), false);
  assert.ok(point.x !== 16 || point.y !== 336);
});

test('Forest and Deepwood end after the last wave, without spawning another wave or boss', () => {
  for (const id of [2, 18]) {
    const scene = finalWave(id);
    scene.spawn.updateSpawning(1000, 16);
    assert.equal(scene.endState.winDelayUntil, 13000);
    assert.equal(scene.waveState.wave, 3);
    assert.equal(scene.waveState.bossCountdownUntil, 0);
    scene.spawn.updateSpawning(1100, 16);
    assert.equal(scene.endState.winDelayUntil, 13000);
    scene.coins = { countActive: () => 0 };
    const end = new EndSystem(scene);
    let won = false; end.win = () => { won = true; };
    end.checkEndConditions();
    assert.equal(won, false);
    scene.vTime = 3100; end.checkEndConditions();
    assert.equal(won, true);
  }
});

test('Meadow announces packs during breaks and releases on schedule even with no kills', () => {
  const scene = finalWave(1);
  scene.levelWaveSize = 100;
  const wave = scene.waveState, spawn = scene.spawn;
  wave.reset();
  wave.startInitialBuildPhase(10000);
  const tick = t => spawn.updateSpawning(t, 16);
  const arrivals = [];
  spawn.releasePack = pack => {
    arrivals.push(pack);
    for (const group of pack.groups) for (let i = 0; i < group.count; i++) wave.recordSpawn();
  };
  tick(0);
  tick(4999);
  assert.equal(spawn.incomingPack, undefined);
  tick(5000);
  const first = spawn.incomingPack;
  assert.equal(first.groups.map(g => g.kind + g.count).join(','), 'snake4,badger2');
  tick(9999);
  assert.equal(wave.waveSpawned, 0);
  tick(10000);
  assert.equal(arrivals[0], first);
  assert.equal(wave.waveSpawned, 6);
  assert.equal(spawn.incomingPack, undefined);
  tick(18750);
  const second = spawn.incomingPack;
  tick(23750);
  assert.equal(arrivals[1], second);
  assert.equal(wave.waveSpawned, 12);
  assert.equal(wave.waveKills, 0);

  wave.enterWaveBreak(24000, 15000);
  tick(24001);
  tick(33999);
  assert.equal(spawn.incomingPack, undefined);
  tick(34000);
  const nextWave = spawn.incomingPack;
  assert.ok(nextWave);
  tick(39000);
  assert.equal(arrivals[2], nextWave);
  assert.equal(wave.waveSpawned, 8);
});

test('Meadow suspends packs in training and respects both wave quotas on every difficulty', () => {
  for (const quota of [100, 125, 150]) {
    const packs = new CampaignPackState(1), state = new WaveState();
    state.suspendInitialBuildPhase();
    packs.advance(50000, state, quota);
    assert.equal(packs.incoming, undefined);
    state.resumeInitialBuildPhase(50000);
    packs.advance(50000, state, quota);
    assert.ok(packs.incoming);
    assert.equal(packs.advance(54999, state, quota), undefined);
    let t = 55000;
    for (let wave = 0; wave < 2; wave++) {
      for (let step = 0; step < 3000 && state.waveSpawned < quota; step++, t += 100) {
        const warning = packs.incoming;
        const pack = packs.advance(t, state, quota);
        if (!pack) continue;
        assert.equal(pack, warning);
        for (const group of pack.groups) {
          assert.ok(group.count > 0);
          for (let i = 0; i < group.count; i++) state.recordSpawn();
        }
      }
      assert.equal(state.waveSpawned, quota);
      assert.equal(packs.advance(t + 20000, state, quota), undefined);
      assert.equal(packs.incoming, undefined);
      state.enterWaveBreak(t, 15000);
    }
  }
});

test('each species spreads over the same 30° arc off camera when the Ranger moves or trees block the edge', () => {
  const { packApproach } = load('src/systems/packApproach.ts');
  const view = { left: -540, top: -320, right: 540, bottom: 320 };
  const origin = { x: 36, y: -20 };
  const blocked = (x, y) => x > 540 && x < 620 && Math.abs(y) < 80;
  for (let degrees = 0; degrees < 360; degrees += 5) {
    const angle = degrees * Math.PI / 180;
    const groups = [{ kind: 'snake', count: 7 }, { kind: 'badger', count: 4 }];
    const points = packApproach(origin, view, { angle, groups }, blocked);
    assert.equal(points.length, 11);
    for (const { kind, count } of groups) {
      const members = points.filter(p => p.kind === kind);
      assert.equal(members.length, count);
      const span = Math.PI / 6;
      members.forEach(({ x, y }, i) => {
        const diff = Math.atan2(y - origin.y, x - origin.x) - angle;
        const offset = Math.atan2(Math.sin(diff), Math.cos(diff));
        assert.ok(offset >= span * (i / count - .5) - 1e-10);
        assert.ok(offset <= span * ((i + 1) / count - .5) + 1e-10);
      });
    }
    points.forEach(({ x, y }, i) => {
      assert.ok(!blocked(x, y));
      assert.ok(Math.abs(x) > 540 || Math.abs(y) > 320);
      assert.ok(points.slice(0, i).every(p => Math.hypot(p.x - x, p.y - y) >= 24));
    });
  }
});

test('tile-aligned walkers use different offscreen cells inside the advertised arc', () => {
  const { packApproach } = load('src/systems/packApproach.ts');
  const view = { left: -540, top: -320, right: 540, bottom: 320 };
  const origin = { x: 23, y: -12 };
  const groups = [{ kind: 'woolly_mammoth', count: 4 }, { kind: 'frost_lynx', count: 9 }];
  for (let degrees = 0; degrees < 360; degrees += 5) {
    const angle = degrees * Math.PI / 180;
    const points = packApproach(origin, view, { angle, groups }, () => false, () => 32);
    assert.equal(new Set(points.map(p => p.x + ',' + p.y)).size, 13);
    for (const { x, y } of points) {
      assert.ok(Math.abs(x) > 540 || Math.abs(y) > 320);
      assert.equal(Math.abs(x % 32), 16);
      assert.equal(Math.abs(y % 32), 16);
      const diff = Math.atan2(y - origin.y, x - origin.x) - angle;
      assert.ok(Math.cos(diff) >= Math.cos(Math.PI / 12));
    }
  }
});

test('Meadow keeps wave progress visible until the last enemy falls', () => {
  const scene = finalWave(1, 1);
  scene.waveState.waveKills = scene.levelWaveSize - 1;
  scene.hud.syncCountdown = message => { scene.countdownMsg = message; };
  scene.spawn.updateSpawning(1000, 16);
  assert.equal(scene.countdownMsg, '');
  assert.equal(scene.waveState.bossCountdownUntil, 0);

  scene.waveState.recordKill();
  scene.spawn.updateSpawning(1016, 16);
  assert.equal(scene.countdownMsg, '');
  assert.equal(scene.waveState.bossCountdownUntil, 0);

  scene.enemies.children.iterate = () => {};
  scene.spawn.updateSpawning(1032, 16);
  assert.match(scene.countdownMsg, /ANCIENT RAM SPAWNING IN/);
  assert.ok(scene.waveState.bossCountdownUntil > 1032);
});

test('Meadow requires the grasslands boss after the last wave', () => {
  const scene = finalWave(1);
  const spawns = [];
  scene.spawn.spawnBoss = () => { spawns.push(scene.biome); };
  scene.spawn.updateSpawning(1000, 16);
  const deadline = scene.waveState.bossCountdownUntil;
  assert.ok(deadline > 1000);
  assert.deepEqual(spawns, []);
  scene.spawn.updateSpawning(deadline, 16);
  assert.deepEqual(spawns, ['grasslands']);
  assert.equal(scene.endState.winDelayUntil, 0);
});

test('living stragglers prevent victory; Grove and endless still enter boss preparation', () => {
  const scene = finalWave(18, 1); scene.spawn.updateSpawning(1000, 16);
  assert.equal(scene.endState.winDelayUntil, 0);
  for (const [id, difficulty] of [[19, 'easy'], [1, 'endless']]) {
    const bossScene = finalWave(id); bossScene.difficulty = difficulty;
    bossScene.spawn.updateSpawning(1000, 16);
    assert.ok(bossScene.waveState.bossCountdownUntil > 1000);
    assert.equal(bossScene.endState.winDelayUntil, 0);
  }
});

test('ruins and grove remain reachable by large ground enemies from all four sides', () => {
  for (const id of [18, 19]) for (const [sx, sy] of [[16, 0], [-16, 0], [0, 16], [0, -16], [-7, -8], [7, -10]]) {
    const scene = { grid: new Map(), gridVersion: 0, towers: [], gapBlockers: { getChildren: () => [] },
      player: { body: { center: { x: 16, y: 16 } } } };
    for (let y = -30; y <= 30; y++) for (let x = -30; x <= 30; x++) {
      if (isForestLandmarkSolid(forestLandmarkTile(id, x, y))) scene.grid.set(`${x},${y}`, 10);
    }
    scene.pathing = new PathingSystem(scene);
    const navigation = new GroundNavigationSystem(scene);
    const actor = { x: (sx + .5) * 32, y: (sy + .5) * 32, speed: 80, path: [], pathIdx: 0, lastPath: -Infinity,
      body: { width: 28, height: 24, center: {} } };
    let reached = false;
    for (let time = 1000; time < 31000; time += 16) {
      Object.assign(actor.body.center, { x: actor.x, y: actor.y });
      const v = navigation.velocity(actor, time, 16);
      const nx = actor.x + v.x * .016, ny = actor.y + v.y * .016;
      assert.equal(scene.pathing.bodyLineBlocked(actor.x, actor.y, nx, ny, 14, 12), false);
      actor.x = nx; actor.y = ny;
      if (Math.hypot(nx - 16, ny - 16) < 2) { reached = true; break; }
    }
    assert.ok(reached, `level ${id}: approach ${sx},${sy}`);
  }
});

test('a bear can line up with a one-tile maze opening from either edge of the approach', () => {
  const scene = { grid: new Map(), gridVersion: 0, towers: [],
    player: { body: { center: { x: 16, y: 16 } } } };
  scene.pathing = new PathingSystem(scene);
  const navigation = new GroundNavigationSystem(scene);
  for (let x = -4; x <= 4; x++) for (let y = -4; y <= 4; y++) {
    if (Math.max(Math.abs(x), Math.abs(y)) === 4 && !(x === -4 && y === 0)) scene.grid.set(`${x},${y}`, 1);
  }
  for (const y of [6, 26]) {
    const center = { x: -144, y };
    const bear = { speed: 36, path: [], pathIdx: 0, lastPath: -Infinity, body: { width: 24, height: 18, center } };
    for (let time = 1000; time < 7000; time += 16) {
      const v = navigation.velocity(bear, time, 16);
      const nx = center.x + v.x * .016, ny = center.y + v.y * .016;
      assert.equal(scene.pathing.bodyLineBlocked(center.x, center.y, nx, ny, 12, 9), false);
      center.x = nx;
      center.y = ny;
    }
    assert.ok(Math.hypot(center.x - 16, center.y - 16) < 2, `stalled approaching the opening from y=${y}`);
  }
});

test('a stranded offscreen toad recovers while a visible hop follows its next waypoint', () => {
  const { EnemyBossSystem } = load('src/systems/EnemyBossSystem.ts');
  const toad = {
    active: true, kind: 'toad', x: 100, y: 0, prevX: 100, prevY: 0, lastMovingAt: 0,
    windowStartedAt: 0, stuckMsec: 0, attackCd: Infinity, anims: {},
    updateShadow() {}, dirPrefix: () => 'toad', setFlipX() {}, play() {},
    setVelocity(x, y) { this.velocity = [x,y]; },
  };
  let next = { x: 120, y: 0 };
  const scene = {
    player: { x: 0, y: 0 }, spawnDist: 20, physics: { world: {} },
    enemies: { children: { iterate: fn => fn(toad) } },
    cameras: { main: { worldView: { x: -480, y: -320, right: 480, bottom: 320 } } },
    groundNavigation: { velocity: () => next },
    desertCombat: { isActing: () => false, updateEnemy: () => false },
  };
  const rescues = [];
  const ai = Object.assign(Object.create(EnemyBossSystem.prototype), {
    scene, teleportEnemyToSpawnRing: (actor, time, source) => rescues.push([time, source]),
  });
  ai.updateEnemies(1000, 16);
  ai.updateEnemies(1310, 16);
  assert.deepEqual(toad.velocity, [120, 0]);
  next = { x: 0, y: -120 };
  ai.updateEnemies(1326, 16);
  assert.deepEqual(toad.velocity, [0, -120]);
  ai.updateEnemies(6000, 16);
  scene.cameras.main.worldView.right = 50;
  ai.updateEnemies(6100, 16);
  ai.updateEnemies(10000, 16);
  assert.deepEqual(rescues, []);
  ai.updateEnemies(10116, 16);
  assert.deepEqual(rescues, [[10116, 'window']]);
});

test('mammoths and knights pay a gold coin without changing existing drops', () => {
  const { CombatSystem } = load('src/systems/CombatSystem.ts');
  const drops = [];
  const scene = {
    game: { registry: { get: () => false } }, player: { kills: 0 },
    runStats: { damageDealt: 0, enemiesKilled: 0 }, waveState: new WaveState(),
    coinSystem: { drop(x, y, tier) { drops.push(tier); } }, hud: { pushHud() {} },
  };
  const combat = Object.assign(Object.create(CombatSystem.prototype), { scene });
  for (const [kind, tier] of [
    ['woolly_mammoth', 'gold'], ['basalt_knight', 'gold'], ['snow_owl', 'bronze'],
    ['cinder_imp', 'bronze'], ['bear', 'silver'], ['wild_boar', 'bronze'],
  ]) {
    const enemy = { kind, ...CFG.enemy[kind], targetable: true, x: 10, y: 10, hurt(d) { this.hp -= d; } };
    combat.applyDamageToEnemy(enemy, 1);
    assert.equal(drops.length, 0);
    combat.applyDamageToEnemy(enemy, enemy.hp);
    assert.deepEqual(drops.splice(0), [tier], kind);
  }
});

test('every campaign pack is announced once with accurate portraits, on a fixed clock with no kills', () => {
  for (const level of LEVELS) for (const size of [1, 1.25, 1.5]) {
    const quota = Math.round(level.waveSize * size);
    const waves = level.id === 5 ? 4 : level.waveCount ?? 2;
    const w = new WaveState();
    const state = new CampaignPackState(level.id, route => ({ ...route, x: 0, y: 0 }));
    let time = 0;
    w.startInitialBuildPhase(10000);
    for (let wave = 0; wave < waves; wave++) {
      let seen, warnedAt, packs = 0;
      const start = Math.max(w.waveBreakUntil, w.waveStartAt);
      for (let tick = 0; tick < 4000 && w.waveSpawned < quota; tick++, time += 100) {
        const released = state.advance(time, w, quota);
        if (state.incoming && !seen) {
          seen = state.incoming;
          warnedAt = time;
        }
        if (!released) continue;
        if (!packs) assert.equal(time, start);
        assert.equal(released, seen);
        assert.equal(time - warnedAt, 5000);
        assert.ok(released.groups.length > 0 && released.groups.length <= 3);
        assert.ok(released.members.length > 0);
        for (const { kind, count } of released.groups) {
          assert.equal(count, released.members.filter(k => k === kind).length);
        }
        assert.equal(released.groups.reduce((n, g) => n + g.count, 0), released.members.length);
        released.members.forEach(() => w.recordSpawn());
        packs++;
        seen = undefined;
      }
      assert.equal(w.waveSpawned, quota, level.name);
      assert.equal(w.waveKills, 0);
      assert.equal(state.advance(time + 20000, w, quota), undefined);
      assert.equal(state.incoming, undefined);
      w.enterWaveBreak(time, 15000);
    }
  }
});

test('authored packs retain their routes, roster, and counts across difficulty sizes', () => {
  for (const size of [1, 1.25, 1.5]) for (const wave of [0, 1]) {
    const plans = id => campaignPacks(id, wave, Math.round(LEVELS.find(l => l.id === id).waveSize * size));
    const special = (id, type) => plans(id).filter(p => p.route?.type === type);
    const bridge = special(20, 'bridge');
    assert.equal(bridge.length, wave ? 7 : 5);
    assert.equal(bridge[0].route.bank, wave);
    assert.equal(bridge.flatMap(p => p.members).length, wave ? 15 : 10);
    assert.ok(bridge.every(p => p.members.every(k => ['river_crab', 'wild_boar', 'mink'].includes(k))));
    const falls = special(21, 'falls');
    assert.equal(falls.length, wave ? 14 : 11);
    assert.equal(falls.flatMap(p => p.members).length, wave ? 46 : 32);
    assert.ok(falls.every((p, i) => p.route.lane === (i + 1) % 3));
    assert.ok(falls.every(p => p.members.every(k => ['river_otter', 'giant_salamander'].includes(k))));
    assert.equal(plans(22)[0].route.type, 'alley');
    assert.ok(plans(22).every(p => !p.members.includes('sun_jackal') || p.route.type === 'alley'));
    assert.equal(plans(18).flatMap(p => p.members).filter(k => k === 'stone_guardian').length, wave ? 6 : 4);
    assert.ok(plans(4).some(p => p.members.includes('dragonfly')));
  }
});

test('Ice and Lava formations switch flanks and preserve the collection break after each assault', () => {
  for (const level of LEVELS.filter(l => FRONTIER[l.id])) {
    const plan = FRONTIER[level.id];
    assert.equal(!!plan.assaults, ['ice', 'lava'].includes(level.chapter));
    if (!plan.assaults) continue;
    for (const size of [1, 1.25, 1.5]) {
      const quota = Math.round(level.waveSize * size);
      const state = new CampaignPackState(level.id);
      const w = new WaveState();
      let time = 0;
      w.startInitialBuildPhase(10000);
      for (let wave = 0; wave < level.waveCount; wave++) {
        let lastTime, previousBearing, gap;
        const kinds = [];
        for (let tick = 0; tick < 4000 && w.waveSpawned < quota; tick++, time += 100) {
          const pack = state.advance(time, w, quota);
          if (!pack) continue;
          if (gap) {
            assert.ok(time - lastTime >= gap);
            assert.equal(state.recovering, false);
            gap = 0;
          }
          if (state.recovering) {
            assert.equal(pack.groups.length, 1);
            if (previousBearing !== undefined) assert.ok(Math.abs(pack.angle - previousBearing) > 1);
            previousBearing = pack.angle;
            const { kind, count } = pack.groups[0];
            const heavy = kind === 'woolly_mammoth' || kind === 'basalt_knight';
            assert.equal(count, heavy ? 2 + Math.min(2, Math.floor(wave / 2)) : 4 + Math.min(3, wave));
            gap = heavy ? 9500 : 5800;
            kinds.push(kind);
          }
          lastTime = time;
          pack.members.forEach(() => w.recordSpawn());
        }
        assert.deepEqual(kinds, Array.from(plan.assaults, (_, i) => plan.assaults[(i + wave) % plan.assaults.length]));
        assert.equal(state.recovering, false);
        w.enterWaveBreak(time, 15000);
      }
    }
  }
});

test('a long frame never releases a surprise pack or catches up during the next break', () => {
  const scene = finalWave(11);
  const w = scene.waveState;
  w.reset();
  w.startInitialBuildPhase(10000);
  scene.levelWaveSize = 112;
  const releases = [];
  scene.spawn.releasePack = pack => {
    releases.push(pack);
    pack.members.forEach(() => w.recordSpawn());
  };
  const tick = t => scene.spawn.updateSpawning(t, 16);
  for (const time of [0, 5000, 10000, 10016, 30000, 30016, 34999]) tick(time);
  assert.equal(releases.length, 1);
  const pending = scene.spawn.incomingPack;
  tick(35000);
  assert.equal(releases[1], pending);
  w.enterWaveBreak(36000, 15000);
  for (const time of [36000, 46000, 50999]) tick(time);
  assert.equal(w.waveSpawned, 0);
  tick(51000);
  assert.equal(w.waveSpawned, releases[2].members.length);
  assert.equal(releases.length, 3);
});
