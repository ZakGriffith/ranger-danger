const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const ts = require('typescript');
const { createCanvas } = require('canvas');
const root = path.resolve(__dirname, '..'), cache = new Map();
function load(relative) {
  const file = path.resolve(root, relative);
  if (cache.has(file)) return cache.get(file);
  const exports = {}; cache.set(file, exports);
  const code = ts.transpileModule(fs.readFileSync(file, 'utf8'), { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022, esModuleInterop: true } }).outputText;
  vm.runInNewContext(code, { exports, document: { createElement: () => createCanvas(1, 1) }, require(id) {
    if (id === 'phaser') return { Math: { Between: (a, b) => Math.floor((a + b) / 2) }, Textures: { FilterMode: { LINEAR: 1 } } };
    if (['../entities/Enemy', '../entities/Boss', '../entities/Projectile'].includes(id)) return { [path.basename(id)]: class {} };
    if (id === '../entities/Coin') return { Coin: class { constructor(_scene, x, y, tier) { Object.assign(this, { x, y, tier }); } } };
    if (id === '../audio/sfx') return { SFX: { play() {} } };
    return load(path.relative(root, path.resolve(path.dirname(file), id + '.ts')));
  } });
  return exports;
}
const { DesertTempleSystem } = load('src/systems/DesertTempleSystem.ts');
const { TempleHazardSystem } = load('src/systems/TempleHazardSystem.ts');
const { TempleHazardState, TEMPLE_HAZARDS } = load('src/state/TempleHazardState.ts');
const { TempleBeamSystem, templeBeamReach, templeBeamRectHit } = load('src/systems/TempleBeamSystem.ts');
const { CoinSystem } = load('src/systems/CoinSystem.ts');
const { CombatSystem } = load('src/systems/CombatSystem.ts');
const { TempleDartSystem, templeDartHits, templeDartAdvance } = load('src/systems/TempleDartSystem.ts');
const { createTempleGroundCanvas } = load('src/assets/art/desertTemple/ground.ts');
const { templeRoom } = load('src/assets/art/desertTemple/layout.ts');
const { PathingSystem } = load('src/systems/PathingSystem.ts');
const { GroundNavigationSystem } = load('src/systems/GroundNavigationSystem.ts');
const { canReachFromSpawnDirections } = load('src/systems/Pathfinding.ts');
const textures = new Map();
function graphics() {
  const g = {};
  for (const method of ['setDepth', 'setOrigin', 'setVisible', 'setText', 'setScale', 'play', 'once', 'destroy', 'clear', 'lineStyle', 'lineBetween', 'beginPath', 'moveTo', 'lineTo', 'arc', 'strokePath', 'fillStyle', 'fillCircle']) g[method] = () => g;
  return g;
}
function fixture(seed) {
  const image = (x, y, key) => ({ x, y, key, active: true, texture: { key }, scaleX: 1, scaleY: 1,
    setDisplaySize() { return this; }, setOrigin() { return this; }, setDepth() { return this; }, setVisible() { return this; },
    setTexture(key) { this.texture.key = key; return this; }, setScale(x, y = x) { this.scaleX = x; this.scaleY = y; return this; }, setRotation() { return this; },
    setPosition(x, y) { this.x = x; this.y = y; return this; }, destroy() { this.active = false; } });
  const scene = { treeSeed: seed, grid: new Map(), spawnDist: 18, gridVersion: 0, _wallCheckCache: new Map(), templeBlockSprites: [], quicksandSprites: [], towers: [],
    enemies: { list: [], getChildren() { return this.list; } }, bossState: { boss: null, midBoss: null },
    endState: { dying: false, gameOver: false }, physics: { world: { isPaused: false }, add: { existing() {} } },
    player: { x: 0, y: 0, hp: 100, body: { width: 14, center: { x: 0, y: 0 }, left: -7, right: 7, top: -7, bottom: 7 }, hurt(amount) { this.hp -= amount; } },
    quicksand: { addSurface() {} }, hud: { pushHud() {} }, end: { lose() { scene.endState.dying = true; } },
    cameras: { main: { worldView: { left: -800, right: 800, top: -800, bottom: 800 } } },
    textures: { exists: key => textures.has(key), addCanvas(key, canvas) { textures.set(key, canvas); return { setFilter() {} }; } },
    add: { image, graphics, sprite: graphics, text: graphics, zone: (x, y, width, height) => ({ x, y, width, height }) }, wallGroup: { add() {} },
  };
  const pathing = new PathingSystem(scene); pathing.syncWallTile = () => {}; scene.pathing = pathing;
  scene.player.kills = 0;
  scene.runStats = { damageDealt: 0, enemiesKilled: 0, bossesKilled: 0, bossesByKind: {} };
  scene.waveState = { killed: 0, recordKill() { this.killed++; } };
  scene.coins = { list: [], add(coin) { this.list.push(coin); } };
  scene.game = { registry: { get() { return false; }, set() {} }, events: { emit() {} } };
  scene.coinSystem = new CoinSystem(scene);
  scene.combat = new CombatSystem(scene);
  return scene;
}
for (const kind of ['vent', 'beam', 'dart']) {
  const state = new TempleHazardState(kind, 0), timing = TEMPLE_HAZARDS[kind];
  assert.equal(state.sample(100000).phase, 'dormant', 'Unseen hazards must not activate');
  state.reveal(1000); state.reveal(100000);
  assert.equal(state.sample(2799).phase, 'dormant');
  assert.equal(state.sample(2800).phase, 'warning');
  assert.equal(state.sample(2800 + timing.warning - 1).phase, 'warning');
  assert.equal(state.sample(2800 + timing.warning).phase, 'active');
  assert.equal(state.sample(2800 + timing.warning + timing.active).phase, 'dormant');
  assert.equal(state.sample(2800 + timing.warning + timing.active + timing.rest).phase, 'warning');
}
assert.ok(templeBeamRectHit(0, 0, 0, 100, {left:73,right:87,top:0,bottom:14}));
assert.equal(templeBeamRectHit(0, 0, 0, 100, {left:73,right:87,top:13,bottom:27}), false);
const reach = templeBeamReach(0, 0, 0, (x, y) => x >= 64 && y >= -16 && y <= 16);
assert.ok(reach < 64 && reach >= 61, 'Beams must stop at solid cover');
assert.equal(templeBeamRectHit(0, 0, 0, reach, {left:83,right:97,top:-7,bottom:7}), false, 'Cover must protect the ranger');
assert.equal(TEMPLE_HAZARDS.beam.warning + TEMPLE_HAZARDS.beam.active + TEMPLE_HAZARDS.beam.rest, 10000);
assert.equal(TEMPLE_HAZARDS.beam.active, 1500);
for (const direction of [-1, 1]) {
  const s = fixture(1), beams = new TempleBeamSystem(s), g = graphics();
  const image = s.add.image(0, 16, 'emitter');
  let styles = [], core = [], width;
  g.clear = () => { styles = []; core = []; return g; };
  g.lineStyle = (size, _color, alpha) => { width = size; styles.push(alpha); return g; };
  g.lineBetween = (...line) => { if (width === 3) core.push(line); return g; };
  s.add.graphics = () => g;
  s.add.text = () => assert.fail('The beam warning must not create a countdown label');
  beams.addEmitter(0, 0, 0, direction, 0, image);
  beams.update(0, 0);
  beams.update(1800, 1800);
  const bright = styles[0];
  beams.update(2030, 230);
  assert.ok(bright - styles[0] > .5, 'The warning line must visibly flash');
  assert.equal(core.length, 0, 'The warning must not draw an active beam');
  for (let eighth = 0; eighth <= 8; eighth++) {
    beams.update(3800 + 1450 * eighth / 8, eighth === 0 ? 1770 : 1450 / 8);
    const angle = direction * eighth * Math.PI / 4;
    const dx = Math.cos(angle), dy = Math.sin(angle);
    assert.equal(core.length, 1, 'The active beam must be one straight segment');
    const expected = [dx * 19, dy * 19 - 9, dx * 150, dy * 150 - 9];
    for (const [index, value] of expected.entries()) assert.ok(Math.abs(core[0][index] - value) < 1e-6);
    assert.equal(image.texture.key, `temple_rotor_${(64 + direction * eighth * 8) % 64}`);
  }
  beams.update(5300, 50);
  assert.equal(core.length, 0, 'The beam must turn off after 1.5 seconds');
}
function target(x, y, hp, width = 14, height = width) {
  return { x, y, hp, maxHp: hp, active: true, dying: false, kind: 'scarab', noCoinDrop: false,
    get targetable() { return this.active && !this.dying; },
    body: { left: x - width / 2, right: x + width / 2, top: y - height / 2, bottom: y + height / 2 },
    hurt(amount) { this.hp -= amount; if (this.hp <= 0) { this.active = false; this.dying = true; } } };
}
{
  const s = fixture(1), beams = new TempleBeamSystem(s), regular = target(70, 35, 50, 40), weak = target(90, 15, 5);
  const minion = target(80, 25, 5), champion = target(80, 35, 50), boss = target(70, 20, 5);
  minion.noCoinDrop = true; champion.desertChampion = 'WAVE GUARDIAN'; champion.noCoinDrop = true;
  boss.bossKind = 'temple_construct'; s.bossState.boss = s.bossState.midBoss = boss;
  s.enemies.list.push(regular, weak, minion, champion);
  beams.addEmitter(0, 0, 0, 1, 0, s.add.image(0, 0, 'emitter'));
  beams.update(16, 16); beams.update(3815, 3799);
  assert.equal(regular.hp, 50, 'Warning and charge-up must not damage enemies');
  beams.update(4116, 301);
  assert.equal(regular.hp, 40); assert.equal(champion.hp, 44, 'Guardians take modest chip damage');
  assert.equal(s.player.kills, 2); assert.equal(s.runStats.enemiesKilled, 2); assert.equal(s.waveState.killed, 2);
  assert.equal(s.coins.list.filter(c => c.tier === 'bronze').length, 1, 'Regular kills award normal loot; no-drop minions retain their reward rules');
  assert.equal(s.runStats.bossesKilled, 1); assert.equal(s.runStats.bossesByKind.templeConstruct, 1);
  assert.equal(s.coins.list.filter(c => c.tier === 'gold').length, 12, 'Boss aliases must award their normal loot once');
  assert.equal(s.runStats.damageDealt, 31);
  beams.update(4216, 100); assert.equal(regular.hp, 40, 'A target spanning consecutive sweep frames can only be hit once');
  assert.equal(s.player.kills, 2); assert.equal(s.coins.list.length, 13);
  beams.update(14116, 9900); assert.equal(regular.hp, 30, 'The next activation starts on the same heading and can hit the target again');
}
{
  const s = fixture(1), beams = new TempleBeamSystem(s);
  const quadrants = [[80, 80], [-80, 80], [-80, -80], [80, -80]].map(([x, y]) => target(x, y, 50));
  const seam = target(100, 0, 50), outside = target(170, 0, 50);
  s.enemies.list.push(...quadrants, seam, outside);
  beams.addEmitter(0, 0, 0, 1, 0, s.add.image(0, 0, 'emitter'));
  beams.update(16, 16); beams.update(6000, 5984);
  for (const enemy of quadrants) assert.equal(enemy.hp, 40, 'A slow frame must register the sweep in every quadrant');
  assert.equal(seam.hp, 40, 'The overlapping start and end directions must only hit once');
  assert.equal(outside.hp, 50, 'The beam must only hit targets in range');
}
{
  const s = fixture(1), beams = new TempleBeamSystem(s), covered = target(80, 16, 50);
  s.grid.set('1,0', 9); s.enemies.list.push(covered); beams.addEmitter(0, 0, 0, 1, 0, s.add.image(0, 0, 'emitter'));
  beams.update(16, 16); beams.update(6000, 5984); assert.equal(covered.hp, 50, 'Stone cover must protect enemies as well as the ranger');
}
{
  const s = fixture(1), hazards = new TempleHazardSystem(s);
  Object.assign(s.player.body, { left: 50, right: 90, top: 15, bottom: 55 });
  hazards.addEmitter(0, 0, 0, 1, 0, s.add.image(0, 0, 'emitter'));
  hazards.update(16); hazards.update(4100); assert.equal(s.player.hp, 88);
  Object.assign(s.player.body, { left: -67, right: -53, top: 33, bottom: 47 });
  hazards.update(900); assert.equal(s.player.hp, 88, 'Following the beam after invulnerability expires must not permit a second hit in one sweep');
}
{
  const s = fixture(1), boss = target(100, 0, 6); boss.bossKind = 'temple_construct'; s.bossState.boss = boss;
  const projectile = { active: true, x: 100, y: 0, damage: 6, groundTarget: false, destroy() { this.active = false; } };
  s.combat.projectileHitsBoss(projectile, boss); s.combat.projectileHitsBoss(projectile, boss);
  assert.equal(s.runStats.bossesKilled, 1); assert.equal(s.coins.list.length, 12);
  assert.equal(projectile.active, false, 'Existing projectile boss damage must retain its reward behavior');
}
{
  const s = fixture(1), boss = target(100, 0, 5); boss._mirageActive = true; s.bossState.boss = boss;
  let resolved = 0; s.enemyBoss = { resolveMirageDeath() { resolved++; } };
  s.combat.applyDamageToBoss(boss, 6); assert.equal(resolved, 1); assert.equal(s.runStats.bossesKilled, 0);
  assert.equal(s.coins.list.length, 0, 'Mirage deaths must use their existing reward gate');
}
for (const seed of [17, 93417, 59321]) {
  const s = fixture(seed), temple = new DesertTempleSystem(s);
  for (let cy = -3; cy <= 3; cy++) for (let cx = -3; cx <= 3; cx++) temple.generateChunk(cx, cy);
  const point = (x, y) => `${x},${y}`;
  const vents = new Set(temple.hazards.vents.map(({ x, y }) => point(x, y)));
  const beams = new Set(temple.hazards.beams.emitters.map(({ x, y }) => point(x, y)));
  const darts = new Set(temple.hazards.darts.launchers.map(({ x, y }) => point(x, y)));
  let quietRooms = 0, decorativeStars = 0;
  for (let cy = -3; cy <= 3; cy++) for (let cx = -3; cx <= 3; cx++) {
    const room = templeRoom(cx, cy);
    const at = (x, y) => point(cx * 512 + (x + .5) * 32, cy * 512 + (y + .5) * 32);
    if (room.kind === 'quiet') quietRooms++;
    if (room.mosaic && !room.beam) decorativeStars++;
    if (room.beam) assert.ok(beams.delete(at(8, 8)), 'A beam must sit at the star center');
    for (const vent of room.vents) {
      assert.ok(vents.delete(at(vent.x, vent.y)));
      assert.ok(room.kind === 'burial' ? vent.y === 12 : room.kind === 'shrine' && vent.x === 3, 'Vents belong at important thresholds');
    }
    for (const wall of room.walls.filter(wall => wall.dart !== undefined)) {
      assert.ok(darts.delete(at(wall.x, wall.y)));
      assert.equal(s.grid.get(`${cx * 16 + wall.x},${cy * 16 + wall.y}`), 9, 'Darts belong inside solid corridor walls');
    }
  }
  assert.equal(vents.size + beams.size + darts.size, 0, 'All hazards must belong to a room plan');
  assert.ok(quietRooms >= 12 && decorativeStars > 0);
  assert.equal(s.quicksandSprites.length, 0, 'Indoor temple must not generate quicksand');
  assert.equal([...s.grid.values()].includes(8), false, 'Removed quicksand must leave dry, unreserved floor');
  assert.ok(canReachFromSpawnDirections(s.grid, 0, 0, 18, 3));
  for (let cy = -3; cy <= 3; cy++) for (let cx = -3; cx <= 3; cx++) for (let i = 0; i < 16; i++) {
    for (const [x, y] of [[cx * 16, cy * 16 + i], [cx * 16 + 15, cy * 16 + i], [cx * 16 + i, cy * 16], [cx * 16 + i, cy * 16 + 15]])
      assert.equal(s.grid.get(`${x},${y}`), undefined, 'Dry chunk borders must connect across the whole streamed world');
  }
  for (const vent of temple.hazards.vents) {
    assert.equal(s.grid.get(`${Math.floor(vent.x / 32)},${Math.floor(vent.y / 32)}`), 5, 'Vents must reserve construction without blocking movement');
    assert.equal(s.pathing.bodyLineBlocked(vent.x, vent.y, vent.x, vent.y, 7, 7), false);
  }
  const before = s.templeBlockSprites.length; temple.generateChunk(1, -1); assert.equal(s.templeBlockSprites.length, before);
  if (seed === 17) {
    const navigation = new GroundNavigationSystem(s);
    for (const width of [14, 28, 40]) for (const [sx, sy] of [[-1380, -800], [1450, 650], [600, -1380], [-600, 1430]]) {
      let start;
      for (let radius = 0; radius < 8 && !start; radius++) for (let y = -radius; y <= radius && !start; y++) for (let x = -radius; x <= radius; x++) {
        const px = (Math.floor(sx / 32) + x + .5) * 32, py = (Math.floor(sy / 32) + y + .5) * 32;
        if (!s.pathing.bodyLineBlocked(px, py, px, py, width / 2 + .5, width / 2 + .5)) { start = { x: px, y: py }; break; }
      }
      assert.ok(start);
      const actor = { flying: false, speed: 120, lastPath: -1000, path: [], pathIdx: 0, body: { width, height: width, center: start } };
      for (let time = 50; time < 90000 && Math.hypot(start.x, start.y) > 1; time += 50) {
        const v = navigation.velocity(actor, time, 50); start.x += v.x * .05; start.y += v.y * .05;
        assert.equal(s.pathing.bodyLineBlocked(start.x, start.y, start.x, start.y, width / 2, width / 2), false);
      }
      assert.ok(Math.hypot(start.x, start.y) <= 1, `${width}px enemy must reach the ranger through temple courtyards`);
    }
  }
  console.log(`Temple seed ${seed}: ${s.templeBlockSprites.length} solid pieces, ${temple.hazards.vents.length} vents, ${temple.hazards.beams.emitters.length} beams, ${temple.hazards.darts.launchers.length} dart launchers; no quicksand, connected dry routes.`);
}
{
  const s = fixture(1), hazards = new TempleHazardSystem(s); hazards.addVent(0, 0, 0);
  hazards.update(16); const hp = s.player.hp; hazards.update(1800); assert.equal(s.player.hp, hp);
  hazards.update(1599); assert.equal(s.player.hp, hp, 'Warning must not damage the ranger');
  hazards.update(1); assert.equal(s.player.hp, hp - 14);
  hazards.update(100); assert.equal(s.player.hp, hp - 14, 'Overlapping frames must respect the damage interval');
  s.physics.world.isPaused = true; const elapsed = hazards.elapsed; hazards.update(9000); assert.equal(hazards.elapsed, elapsed);
  s.physics.world.isPaused = false; s.player.body.left = s.player.body.right = 100; hazards.update(900); assert.equal(s.player.hp, hp - 14, 'Stepping off the grate must avoid damage');
}
{
  const s = fixture(1), hazards = new TempleHazardSystem(s), image = s.add.image(0, 0, 'emitter');
  s.player.body.center.x = 90;
  hazards.addEmitter(0, 0, 0, 1, 0, image);
  hazards.update(16); hazards.update(1800); hazards.update(1999); assert.equal(s.player.hp, 100, 'Beam warning must be harmless');
  hazards.update(1); assert.equal(s.player.hp, 88, 'The active beam must damage the ranger');
  image.active = false; hazards.update(1000); assert.equal(s.player.hp, 88, 'Destroyed pedestals must stop emitting');
}
assert.ok(templeDartHits(24, 0, 200, 0, 90, 0, 7), 'Swept dart collision must catch a ranger between frames');
assert.equal(templeDartHits(24, 0, 200, 0, 90, 16, 7), false, 'Stepping out of the firing lane must avoid darts');
assert.equal(templeDartAdvance(24, 0, 0, 0, 200, x => x >= 64).blocked, true);
{
  const s = fixture(1), darts = new TempleDartSystem(s), image = s.add.image(0, 0, 'launcher');
  s.player.body.center.x = 90; darts.addLauncher(0, 0, 0, 0, image);
  assert.equal(darts.update(16, 16), 0); assert.equal(darts.update(1816, 1800), 0);
  assert.equal(darts.update(3515, 1699), 0, 'Dart warning must remain harmless');
  assert.equal(darts.update(3516, 1), 0); assert.equal(darts.darts.length, 1);
  assert.equal(darts.update(3816, 300), 10, 'Darts must move and hit rather than damaging the whole lane instantly');
  darts.update(3936, 120); assert.equal(darts.darts.length, 1);
  assert.equal(darts.update(4236, 300), 10);
  darts.update(4356, 120); assert.equal(darts.update(4656, 300), 10);
  darts.update(4700, 44); assert.equal(darts.darts.length, 0, 'One burst must contain exactly three darts');
  image.active = false; darts.update(17000, 12300); assert.equal(darts.darts.length, 0, 'Destroyed launchers must stop firing');
}
{
  const s = fixture(1), darts = new TempleDartSystem(s); s.player.body.center.x = 112; s.grid.set('2,0', 9);
  darts.addLauncher(0, 0, 0, 0, s.add.image(0, 0, 'launcher')); darts.update(16, 16);
  assert.equal(darts.update(4516, 4500), 0, 'Cover must stop fast-moving darts before they hit the ranger');
  assert.equal(darts.update(4816, 300), 0);
  assert.equal(darts.darts.length, 0);
}
{
  const s = fixture(1), darts = new TempleDartSystem(s); s.player.body.center.x = 1000;
  darts.addLauncher(0, 0, 0, 0, s.add.image(0, 0, 'launcher')); darts.update(16, 16); darts.update(3516, 3500);
  darts.update(4600, 1084); darts.update(5700, 1100); assert.equal(darts.darts.length, 0, 'Missed darts must expire at their range limit');
}
{
  const s = fixture(1), hazards = new TempleHazardSystem(s); s.player.body.center.x = 1000;
  hazards.addLauncher(0, 0, 0, 0, s.add.image(0, 0, 'launcher'));
  hazards.update(16); hazards.update(3500); hazards.update(100);
  const dart = hazards.darts.darts[0], x = dart.image.x, elapsed = hazards.elapsed;
  s.physics.world.isPaused = true; hazards.update(5000);
  assert.equal(dart.image.x, x, 'Build/menu pause must freeze darts already in flight'); assert.equal(hazards.elapsed, elapsed);
  s.physics.world.isPaused = false; hazards.update(100); assert.ok(dart.image.x > x, 'Darts resume after pause');
}
for (const [x, y, vertical] of [[0, 0, false], [-512, -512, false], [0, -512, true]]) {
  const whole = createTempleGroundCanvas(x, y, vertical ? 256 : 512, vertical ? 512 : 256);
  const joined = createCanvas(whole.width, whole.height), ctx = joined.getContext('2d');
  ctx.drawImage(createTempleGroundCanvas(x, y, 256), 0, 0);
  ctx.drawImage(createTempleGroundCanvas(x + (vertical ? 0 : 256), y + (vertical ? 256 : 0), 256), vertical ? 0 : 512, vertical ? 512 : 0);
  const a = whole.getContext('2d').getImageData(0, 0, whole.width, whole.height).data, b = ctx.getImageData(0, 0, joined.width, joined.height).data;
  let bad = 0, max = 0;
  for (let i = 0; i < a.length; i++) { const difference = Math.abs(a[i] - b[i]); if (difference > 2) bad++; max = Math.max(max, difference); }
  assert.ok(bad / a.length < .0001 && max < 10, `Temple ground seams: ${bad} channels, max ${max}`);
}
for (const [key, canvas] of textures) {
  const { data } = canvas.getContext('2d').getImageData(0, 0, canvas.width, canvas.height);
  for (let y = 0; y < canvas.height; y++) for (let x = 0; x < canvas.width; x++) if (x === 0 || y === 0 || x === canvas.width - 1 || y === canvas.height - 1)
    assert.equal(data[(y * canvas.width + x) * 4 + 3], 0, `${key} must not clip`);
}
console.log('Temple checks passed: timed full-circle sweeps, once-per-target damage, normal enemy/boss loot and kill credit, slow-frame collision, warned volleys, cover, projectile expiry, pause, dry routes, 12 off-screen ground-enemy approaches, chunk seams, unclipped art.');
