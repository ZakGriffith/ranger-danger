const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const ts = require('typescript');
const { createCanvas } = require('canvas');
const root = path.resolve(__dirname, '..');
const cache = new Map();
const phaser = { Math: { Clamp: (n, min, max) => Math.max(min, Math.min(max, n)), Between: (min, max) => Math.floor((min + max) / 2) } };

function graphic() {
  const object = {};
  for (const method of ['setDepth', 'setOrigin', 'setVisible', 'setText', 'setPosition', 'clear', 'lineStyle', 'fillStyle', 'fillCircle', 'strokeCircle', 'fillEllipse', 'strokeEllipse', 'lineBetween', 'fillRoundedRect', 'destroy']) object[method] = () => object;
  return object;
}

class TestEnemy {
  constructor(scene, x, y, kind) {
    const { CFG } = load('src/config.ts');
    Object.assign(this, CFG.enemy[kind]);
    Object.assign(this, { scene, x, y, kind, active: true, dying: false, flying: kind === 'sun_mote', maxHp: this.hp,
      desertChampion: null, path: [], pathIdx: 0, lastPath: 0, scaleX: .5, scaleY: .5, displayHeight: 48, texture: { key: '' }, anims: { currentAnim: { key: '' } } });
    this.body = { width: 14, height: 14, velocity: { x: 0, y: 0 }, center: { x, y }, position: { x, y },
      prevFrame: { copy(position) { this.x = position.x; this.y = position.y; } },
      setSize: (w, h) => { this.body.width = w * this.scaleX; this.body.height = h * this.scaleY; return this.body; },
      setOffset: () => this.body, updateFromGameObject: () => {
        this.body.center = { x: this.x, y: this.y };
        this.body.position = { x: this.x - this.body.width / 2, y: this.y - this.body.height / 2 };
      },
      reset: (x, y) => { this.setPosition(x, y); this.setVelocity(0, 0); } };
  }
  destroy() { this.active = false; }
  setPosition(x, y) { this.x = x; this.y = y; return this; }
  setVelocity(x, y) { this.body.velocity = { x, y }; return this; }
  setScale(scale) { this.scaleX = this.scaleY = scale; return this; }
  setTint() { return this; }
  setAlpha() { return this; }
  setFlipX() { return this; }
  rotateToward() {}
  dirPrefix() { return this.kind; }
  play(key) { this.anims.currentAnim = { key }; return this; }
}

function load(relative) {
  const file = path.resolve(root, relative);
  if (cache.has(file)) return cache.get(file);
  const exports = {}; cache.set(file, exports);
  const code = ts.transpileModule(fs.readFileSync(file, 'utf8'), { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022, esModuleInterop: true } }).outputText;
  vm.runInNewContext(code, { exports, document: { createElement: () => createCanvas(96, 96) }, require(id) {
    if (id === 'phaser') return phaser;
    if (id === '../entities/Enemy') return { Enemy: TestEnemy };
    if (id === '../entities/Coin') return { Coin: class { constructor(_scene, x, y) { this.x = x; this.y = y; this.value = 3; } } };
    if (id === '../entities/Shadow') return { Shadow: { fromSprite: () => ({ destroy() {} }) } };
    return load(path.relative(root, path.resolve(path.dirname(file), id + '.ts')));
  } });
  return exports;
}

const { PathingSystem } = load('src/systems/PathingSystem.ts');
const { GroundNavigationSystem } = load('src/systems/GroundNavigationSystem.ts');
const { DesertTerrainSystem } = load('src/systems/DesertTerrainSystem.ts');
const { DesertCombatSystem } = load('src/systems/DesertCombatSystem.ts');
const { DesertEncounterSystem } = load('src/systems/DesertEncounterSystem.ts');

function scene(level = 6, playerX = 60) {
  const enemies = [], coins = [], blockers = [];
  const scene = { biome: 'desert', levelId: level, vTime: 0, grid: new Map(), gridVersion: 0,
    enemyHpMult: 1, enemySpeedMult: 1, waveState: { wave: 0 },
    player: { x: playerX, y: 16, hp: 100, body: { width: 14, height: 14, center: { x: playerX, y: 16 } }, hurt(amount) { this.hp -= amount; } },
    cameras: { main: { worldView: { left: -480, right: 480, top: -320, bottom: 320 } } },
    add: { graphics: graphic, text: graphic, zone: (x, y, w, h) => ({ x, y, w, h }) },
    physics: { add: { staticGroup: () => ({ add: zone => blockers.push(zone) }), existing() {} } },
    hud: { syncCountdown() {}, pushHud() {} }, endState: {}, end: { lose() {} },
    enemies: { getChildren: () => enemies, add: enemy => enemies.push(enemy) }, coins: { add: coin => coins.push(coin) },
    spawn: { applyEnemyDifficulty() {} },
    towers: [],
  };
  scene.pathing = new PathingSystem(scene);
  scene.groundNavigation = new GroundNavigationSystem(scene);
  scene.desertTerrain = new DesertTerrainSystem(scene);
  scene.desertCombat = new DesertCombatSystem(scene);
  return { scene, enemies, coins, blockers };
}

{
  const { scene: s, blockers } = scene(7, 112);
  s.grid.set('1,0', 8); s.grid.set('2,0', 8);
  const e = new TestEnemy(s, 16, 16, 'scarab');
  assert.ok(s.desertTerrain.clear(16, 16, 112, 16, 7), 'Quicksand must be traversable by ground enemies');
  assert.ok(s.desertTerrain.velocity(e, 0, 16).x > 0);
  s.grid.set('1,0', 9); s.gridVersion++;
  assert.equal(s.desertTerrain.clear(16, 16, 112, 16, 7), false);
  const velocity = s.desertTerrain.velocity(e, 1000, 16);
  assert.notEqual(velocity.y, 0, 'The enemy must route around solid temple terrain');
}

function enemyTick(s, e, time, delta) { s.vTime = time; s.desertCombat.updateEnemy(e, time, delta); }

for (const dodge of [false, true]) {
  const { scene: s } = scene();
  const e = new TestEnemy(s, 16, 16, 'scorpion');
  enemyTick(s, e, 0, 16);
  enemyTick(s, e, 1400, 16);
  assert.equal(s.player.hp, 100, 'Windup must not damage the ranger');
  if (dodge) { s.player.y = 120; s.player.body.center.y = 120; }
  enemyTick(s, e, 2100, 16);
  assert.equal(s.player.hp, dodge ? 100 : 92, 'The locked tail strike must be dodgeable');
  enemyTick(s, e, 2150, 16);
  assert.equal(s.player.hp, dodge ? 100 : 92, 'One tail strike must only hit once');
}

for (const [width, height, offsetY] of [[14, 14, 6], [28, 24, 9]]) {
  const { scene: s } = scene(7, 208);
  for (let y = -8; y <= 8; y++) s.grid.set('2,' + y, y === 4 || y === 5 ? 8 : 9);
  const e = new TestEnemy(s, 16, 16, 'scarab');
  e.body.width = width; e.body.height = height;
  e.body.updateFromGameObject = () => { e.body.center = { x: e.x, y: e.y + offsetY }; };
  s.desertTerrain.alignSpawn(e);
  let arrived = false;
  for (let time = 16; time <= 30000; time += 16) {
    const v = s.desertTerrain.velocity(e, time, 16);
    e.x += v.x * .016; e.y += v.y * .016; e.body.updateFromGameObject();
    const { x, y } = e.body.center;
    for (let ty = Math.floor((y - height / 2) / 32); ty <= Math.floor((y + height / 2) / 32); ty++) {
      for (let tx = Math.floor((x - width / 2) / 32); tx <= Math.floor((x + width / 2) / 32); tx++) assert.notEqual(s.grid.get(tx + ',' + ty), 9, 'A walking body clipped temple terrain');
    }
    if (Math.hypot(x - s.player.body.center.x, y - s.player.body.center.y) < 1) { arrived = true; break; }
  }
  assert.ok(arrived, 'Ground enemies and wide guardians must reach the ranger through a quicksand opening');
}

{
  const { scene: s } = scene(6, 98);
  s.player.y = s.player.body.center.y = 2;
  s.grid.set('1,0', 7); s.grid.set('3,0', 2);
  s.towers.push({ tileX: 3, tileY: 0, size: 1, body: { left: 106, right: 118, top: 10, bottom: 22 } });
  const e = new TestEnemy(s, 16, 16, 'scarab');
  let arrived = false;
  for (let time = 16; time <= 20000; time += 16) {
    const v = s.desertTerrain.velocity(e, time, 16);
    e.x += v.x * .016; e.y += v.y * .016; e.body.updateFromGameObject();
    if (Math.hypot(e.x - 98, e.y - 2) < 1) { arrived = true; break; }
  }
  assert.ok(arrived, 'A ranger standing in the free corner of a tower footprint must remain reachable');
}

for (const level of [6, 7, 8]) {
  const { scene: s } = scene(level, 160);
  const e = new TestEnemy(s, 16, 16, 'cactus_hopper');
  enemyTick(s, e, 0, 16);
  enemyTick(s, e, 1400, 16);
  enemyTick(s, e, 2300, 16);
  enemyTick(s, e, 2700, 16);
  assert.equal(s.desertCombat.shots.length, level - 3, 'Later deserts must increase needle fan pressure');
  s.grid.set('1,0', 8);
  s.desertCombat.update(2800, 100);
  assert.ok(s.desertCombat.shots.length > 0, 'Needles must cross quicksand');
  s.desertCombat.update(10000, 16);
  assert.equal(s.desertCombat.shots.length, 0, 'Shots must expire');
}

for (const outcome of ['hit', 'track', 'dodge', 'wall', 'tower']) {
  const { scene: s } = scene(8, 176), e = new TestEnemy(s, 16, 16, 'sand_wraith');
  enemyTick(s, e, 0, 16);
  enemyTick(s, e, 1400, 16);
  enemyTick(s, e, 2060, 16);
  assert.equal(s.player.hp, 100, 'The spell must travel before the hand can hit');
  if (outcome === 'wall') s.grid.set('3,0', 9);
  if (outcome === 'tower') {
    s.grid.set('3,0', 2);
    s.towers.push({ active: true, tileX: 3, tileY: 0, size: 1, body: { enable: true, left: 102, right: 122, top: 6, bottom: 26 } });
  }
  for (let time = 2076; time <= 3600; time += 16) {
    if (outcome === 'track' && time === 2236) s.player.body.center.y = s.player.y = 64;
    if (outcome === 'dodge' && s.desertCombat.attacks.get(e).trail?.arrived !== undefined) s.player.body.center.y = s.player.y = 60;
    enemyTick(s, e, time, 16);
  }
  assert.equal(s.player.hp, outcome === 'hit' || outcome === 'track' ? 88 : 100,
    `Sand hand scenario ${outcome} must respect tracking, committed eruptions, and cover`);
  assert.equal(e.x, 16, 'Casting must leave the wraith in place');
}

for (const kind of ['scarab', 'dune_strider', 'sand_wraith', 'temple_guardian', 'sun_mote', 'dune_behemoth']) {
  const { scene: s } = scene(8, 60);
  const e = new TestEnemy(s, 16, 16, kind);
  enemyTick(s, e, 0, 16);
  enemyTick(s, e, 1400, 16);
  assert.equal(s.player.hp, 100, `${kind} must telegraph before damaging the ranger`);
  assert.equal(s.desertCombat.isActing(e), true);
  enemyTick(s, e, 2600, 16);
  assert.ok(Number.isFinite(e.body.velocity.x) && Number.isFinite(e.body.velocity.y));
  enemyTick(s, e, 3400, 16);
  enemyTick(s, e, 4000, 16);
  if (kind === 'sand_wraith') enemyTick(s, e, 4500, 16);
  assert.equal(s.desertCombat.attacks.get(e).state.phase, 'pursuit', `${kind} must return to pursuit after attacking`);
  if (kind === 'sun_mote') assert.equal(s.desertCombat.isActing(e), true, 'A ranged enemy waiting for its cooldown must be exempt from stuck recovery');
  e.active = false;
  s.desertCombat.update(4600, 16);
  assert.equal(s.desertCombat.attacks.size, 0, 'Dead enemies must release their telegraph graphics');
}

{
  const { scene: s, enemies, coins } = scene();
  const finale = new DesertEncounterSystem(s);
  const kinds = [];
  for (const wave of [0, 1, 3, 4]) {
    s.waveState.wave = wave;
    assert.equal(finale.holdWaveEnd(), true);
    const enemy = enemies.at(-1); kinds.push(enemy.kind);
    assert.ok(enemy.maxHp >= 240 && enemy.speed <= 30 && enemy.noCoinDrop);
    assert.equal(enemy.anims.currentAnim.key, `${enemy.desertChampionPrefix}-move`, 'Guardians must use their own painted animation set');
    assert.equal(finale.holdWaveEnd(), true, 'A living champion must hold the wave open');
    enemy.hp = 0; enemy.active = false; enemy.dying = true;
    if (wave === 3) s.grid.set(Math.floor(enemy.x / 32) + ',' + Math.floor(enemy.y / 32), 8);
    const previousGold = coins.reduce((n, c) => n + c.value, 0);
    assert.equal(finale.holdWaveEnd(), false);
    assert.equal(coins.reduce((n, c) => n + c.value, 0) - previousGold, 30 + wave * 6);
    if (wave === 3) assert.ok(coins.slice(-10).every(coin => Math.hypot(coin.x - s.player.x, coin.y - s.player.y) <= 18.01), 'A guardian killed on quicksand must still award collectible loot');
    const count = coins.length;
    assert.equal(finale.holdWaveEnd(), false);
    assert.equal(coins.length, count, 'Loot must be awarded only once');
  }
  assert.ok(kinds.includes('dune_behemoth'), 'The first desert must introduce the new behemoth');
  finale.destroy();
}

{
  const { scene: s, enemies, coins } = scene(7, 16);
  const finale = new DesertEncounterSystem(s);
  s.waveState.wave = 1;
  s.cameras.main.worldView = { left: -150, right: 150, top: -100, bottom: 100 };
  for (let y = -4; y <= 4; y++) s.grid.set(`-2,${y}`, 7);
  const inView = enemy => enemy.x >= -118 && enemy.x <= 118 && enemy.y >= -68 && enemy.y <= 68;
  assert.equal(finale.holdWaveEnd(), true);
  const [enemy] = enemies;
  assert.equal(enemy.kind, 'dune_behemoth');
  assert.ok(inView(enemy), 'The guardian must enter in view even when its preferred side is blocked');
  assert.ok(enemy.x > -32, 'The guardian must favor a clear approach on the ranger’s side of the cacti');

  enemy.hp -= 25;
  const injuredHp = enemy.hp;
  enemy.setPosition(-304, 16).setVelocity(0, 22);
  enemy.body.updateFromGameObject();
  enemy.path = [{ x: -10, y: 0 }];
  enemy.pathIdx = 1;
  for (let y = -1; y <= 1; y++) for (let x = -11; x <= -9; x++) {
    if (x !== -10 || y !== 0) s.grid.set(`${x},${y}`, 7);
  }
  s.vTime = 5999;
  finale.update();
  assert.equal(enemy.x, -304, 'The guardian should have time to follow a normal off-screen route');
  s.vTime = 6000;
  finale.update();
  assert.ok(inView(enemy) && enemy.x > -32, 'A stranded guardian must come back in view on a clear approach');
  assert.equal(enemy.hp, injuredHp, 'Recovery must preserve guardian damage');
  assert.equal(enemy.path.length, 0);
  assert.equal(enemy.pathIdx, 0);
  assert.equal(enemy.body.velocity.y, 0);
  assert.equal(enemy.body.prevFrame.x, enemy.body.position.x);
  assert.equal(enemy.body.prevFrame.y, enemy.body.position.y);
  assert.equal(enemies.length, 1, 'Recovery must move the same guardian');
  assert.equal(finale.holdWaveEnd(), true);
  enemy.hp = 0;
  enemy.dying = true;
  assert.equal(finale.holdWaveEnd(), false, 'The recovered guardian must release the wave when defeated');
  assert.equal(coins.reduce((sum, coin) => sum + coin.value, 0), 48);
  finale.destroy();
}

{
  const { scene: s, enemies } = scene(7, 16);
  const finale = new DesertEncounterSystem(s);
  s.waveState.wave = 1;
  s.cameras.main.worldView = { left: -100, right: 132, top: -100, bottom: 132 };
  for (let y = -2; y <= 2; y++) for (let x = -2; x <= 2; x++) {
    if (x !== 0 || y !== 0) s.grid.set(`${x},${y}`, 9);
  }
  assert.equal(finale.holdWaveEnd(), true);
  assert.equal(enemies.length, 0, 'The guardian must wait when every safe entry point is blocked');
  s.grid.clear();
  s.vTime = 750;
  assert.equal(finale.holdWaveEnd(), true);
  assert.equal(enemies.length, 1, 'The guardian must spawn once open ground becomes available');
  finale.destroy();
}

{
  const { generateDesertEnemyTextures, registerDesertEnemyAnimations } = load('src/assets/art/desertEnemies.ts');
  const textures = new Map(), animations = new Map();
  const s = { textures: { exists: key => textures.has(key), remove: key => textures.delete(key), addCanvas: (key, canvas) => textures.set(key, canvas) },
    anims: { exists: key => animations.has(key), remove: key => animations.delete(key), create: spec => animations.set(spec.key, spec) } };
  generateDesertEnemyTextures(s); registerDesertEnemyAnimations(s);
  assert.equal(animations.size, 50);
  for (const animation of animations.values()) for (const { key } of animation.frames) assert.ok(textures.has(key), 'Missing animation texture: ' + key);
  for (const [key, canvas] of textures) {
    const pixels = canvas.getContext('2d').getImageData(0, 0, 96, 96).data;
    assert.ok(pixels.some((value, index) => index % 4 === 3 && value > 0), 'Empty enemy texture: ' + key);
    for (let i = 0; i < 96; i++) {
      for (const offset of [i * 4 + 3, (95 * 96 + i) * 4 + 3, (i * 96) * 4 + 3, (i * 96 + 95) * 4 + 3]) assert.equal(pixels[offset], 0, 'Clipped sprite: ' + key);
    }
  }
}

console.log('Desert checks passed: quicksand navigation, dodgeable windups, single-hit strikes, attack escalation, projectile expiry, guardian rotation, wave gates, one-time loot, and complete unclipped animation frames.');
