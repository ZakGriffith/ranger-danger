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
    if (id === 'phaser') return { Textures: { FilterMode: { LINEAR: 1 } } };
    return load(path.relative(root, path.resolve(path.dirname(file), id + '.ts')));
  } });
  return exports;
}
const { SandDunesSystem } = load('src/systems/SandDunesSystem.ts');
const { FissuresTerrainSystem } = load('src/systems/FissuresTerrainSystem.ts');
const { canReachFromSpawnDirections } = load('src/systems/Pathfinding.ts');
const { createDunesGroundCanvas } = load('src/assets/art/sandDunes/ground.ts');
const { PathingSystem } = load('src/systems/PathingSystem.ts');
const { GroundNavigationSystem } = load('src/systems/GroundNavigationSystem.ts');
const textures = new Map();
function scene(seed) {
  const solids = [];
  const image = (x, y, key) => ({ x, y, key, scaleX: 1, scaleY: 1,
    setDisplaySize() { return this; }, setOrigin() { return this; }, setDepth() { return this; },
    setScale(x, y = x) { this.scaleX = x; this.scaleY = y; return this; }, setRotation() { return this; } });
  return { treeSeed: seed, spawnDist: 18, grid: new Map(), gridVersion: 0, _wallCheckCache: new Map(),
    player: { x: 0, y: 0 }, cactusSprites: [], templeBlockSprites: [], quicksandSprites: [],
    quicksand: { surfaces: [], addSurface(c) { this.surfaces.push(c); } },
    textures: { exists: key => textures.has(key), addCanvas(key, canvas) { textures.set(key, canvas); return { setFilter() {} }; } },
    add: { image, zone: (x, y, width, height) => ({ x, y, width, height }) },
    physics: { add: { existing() {} } }, wallGroup: { add: z => solids.push(z) }, pathing: { syncWallTile() {} }, solids };
}
for (const seed of [17, 93417, 59321]) {
  const dunes = scene(seed), fissures = scene(seed), ds = new SandDunesSystem(dunes), fs = new FissuresTerrainSystem(fissures);
  for (let y = -3; y <= 3; y++) for (let x = -3; x <= 3; x++) { ds.generateChunk(x, y); fs.generateChunk(x, y); }
  assert.ok(fissures.quicksandSprites.length < 40, 'Fissures must have fewer than one pool per chunk on average');
  assert.ok(dunes.quicksandSprites.length > 80, 'Dunes must have a denser pool layout');
  const averageArea = s => s.quicksandSprites.reduce((sum, image) => sum + image.scaleX * image.scaleY, 0) / s.quicksandSprites.length;
  assert.ok(averageArea(dunes) > averageArea(fissures) * 4, 'Dunes pools must be substantially larger');
  assert.ok(dunes.templeBlockSprites.some(image => image.key === 'dunes_prop_3'), 'Broken pillars must appear');
  assert.ok(dunes.templeBlockSprites.some(image => image.key === 'dunes_prop_0'), 'Sandstone must appear');
  assert.ok(dunes.cactusSprites.length > 20, 'Sparse cacti must remain');
  for (let cy = -3; cy <= 3; cy++) for (let cx = -3; cx <= 3; cx++) for (let i = 0; i < 16; i++) {
    for (const [x, y] of [[cx * 16, cy * 16 + i], [cx * 16 + 15, cy * 16 + i], [cx * 16 + i, cy * 16], [cx * 16 + i, cy * 16 + 15]])
      assert.equal(dunes.grid.get(`${x},${y}`), undefined, 'Dry routes must connect every chunk, including off-screen terrain');
  }
  assert.ok(canReachFromSpawnDirections(dunes.grid, 0, 0, 18, 3), 'The ranger must retain dry routes from spawn');
  const count = dunes.quicksandSprites.length; ds.generateChunk(1, -1); assert.equal(dunes.quicksandSprites.length, count);
  if (seed === 17) {
    dunes.towers = []; dunes.player.body = { center: { x: 0, y: 0 } };
    dunes.pathing = new PathingSystem(dunes);
    const navigation = new GroundNavigationSystem(dunes);
    for (const width of [14, 28, 40]) for (const [sx, sy] of [[-1380, -800], [1450, 650], [600, -1380], [-600, 1430]]) {
      let start;
      for (let radius = 0; radius < 8 && !start; radius++) for (let y = -radius; y <= radius && !start; y++) for (let x = -radius; x <= radius; x++) {
        const px = (Math.floor(sx / 32) + x + .5) * 32, py = (Math.floor(sy / 32) + y + .5) * 32;
        if (!dunes.pathing.bodyLineBlocked(px, py, px, py, width / 2 + .5, width / 2 + .5)) { start = { x: px, y: py }; break; }
      }
      assert.ok(start);
      const actor = { flying: false, speed: 120, lastPath: -1000, path: [], pathIdx: 0, body: { width, height: width, center: start } };
      for (let time = 50; time < 90000 && Math.hypot(start.x, start.y) > 1; time += 50) {
        const velocity = navigation.velocity(actor, time, 50); start.x += velocity.x * .05; start.y += velocity.y * .05;
        assert.equal(dunes.pathing.bodyLineBlocked(start.x, start.y, start.x, start.y, width / 2, width / 2), false, 'Ground enemies must walk around rock and ruin collision bodies');
      }
      assert.ok(Math.hypot(start.x, start.y) <= 1, `${width}px ground enemy must reach the ranger from off-screen`);
    }
  }
  console.log(`Seed ${seed}: Fissures ${fissures.quicksandSprites.length} small pools; Dunes ${count} larger pools, ${dunes.templeBlockSprites.length} sandstone/ruin pieces; connected dry routes.`);
}
for (const [x, y, vertical] of [[0, 0, false], [-512, -512, false], [0, -512, true]]) {
  const whole = createDunesGroundCanvas(x, y, vertical ? 256 : 512, vertical ? 512 : 256);
  const combined = createCanvas(whole.width, whole.height), ctx = combined.getContext('2d');
  ctx.drawImage(createDunesGroundCanvas(x, y, 256), 0, 0);
  ctx.drawImage(createDunesGroundCanvas(x + (vertical ? 0 : 256), y + (vertical ? 256 : 0), 256), vertical ? 0 : 512, vertical ? 512 : 0);
  const a = whole.getContext('2d').getImageData(0, 0, whole.width, whole.height).data, b = ctx.getImageData(0, 0, whole.width, whole.height).data;
  let bad = 0, max = 0;
  for (let i = 0; i < a.length; i++) { const difference = Math.abs(a[i] - b[i]); if (difference > 2) bad++; max = Math.max(max, difference); }
  assert.ok(bad / a.length < .0001 && max < 10, `Dune chunks must stitch: ${bad} pixels, max difference ${max}`);
}
for (const [key, canvas] of textures) {
  const { data } = canvas.getContext('2d').getImageData(0, 0, canvas.width, canvas.height);
  let painted = 0;
  for (let y = 0; y < canvas.height; y++) for (let x = 0; x < canvas.width; x++) {
    const alpha = data[(y * canvas.width + x) * 4 + 3]; if (alpha) painted++;
    if (x === 0 || y === 0 || x === canvas.width - 1 || y === canvas.height - 1) assert.equal(alpha, 0, `${key} must not clip`);
  }
  assert.ok(painted > 500);
}
console.log('Sand Dunes checks passed: pool progression, terrain/ruin generation, off-screen dry routes, 12 ground-enemy approaches (14–40px bodies), chunk seams, unclipped art.');
