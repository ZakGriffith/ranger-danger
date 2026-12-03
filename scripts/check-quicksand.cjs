const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const ts = require('typescript');
const root = path.resolve(__dirname, '..'), cache = new Map();
function load(relative) {
  const file = path.resolve(root, relative);
  if (cache.has(file)) return cache.get(file);
  const exports = {}; cache.set(file, exports);
  const code = ts.transpileModule(fs.readFileSync(file, 'utf8'), { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 } }).outputText;
  vm.runInNewContext(code, { exports, require(id) {
    return load(path.relative(root, path.resolve(path.dirname(file), id + '.ts')));
  } });
  return exports;
}
const { QuicksandState, QUICKSAND } = load('src/state/QuicksandState.ts');
const { QuicksandSystem } = load('src/systems/QuicksandSystem.ts');
const { quicksandContour } = load('src/assets/art/fissures/quicksandGeometry.ts');
for (const step of [10, 16, 50, 1000]) {
  const state = new QuicksandState();
  for (let elapsed = 0; elapsed < QUICKSAND.sinkMs - step; elapsed += step) assert.equal(state.advance(true, step), false);
  assert.ok(state.progress < 1);
  assert.ok(state.advance(true, step + .001), 'Nine simulated seconds must be fatal independently of frame size');
  assert.equal(state.speedMultiplier, .35);
}
{
  const state = new QuicksandState();
  state.advance(true, 6000); state.advance(false, 500);
  assert.equal(state.speedMultiplier, 1, 'Dry land restores movement immediately');
  const remaining = state.progress;
  assert.ok(remaining > 0 && remaining < 2 / 3);
  state.advance(true, 100);
  assert.ok(state.progress > remaining, 'Re-entry must retain unrecovered sinking');
  state.advance(false, QUICKSAND.recoverMs);
  assert.equal(state.progress, 0);
  assert.equal(state.secondsLeft, 9);
}
function visual() {
  const object = {};
  for (const key of ['setDepth', 'setVisible', 'setOrigin', 'clear', 'lineStyle', 'fillStyle', 'fillRoundedRect', 'strokeEllipse', 'setPosition', 'setText']) object[key] = () => object;
  return object;
}
function fixture() {
  const deaths = [], scene = { biome: 'desert', vTime: 0, physics: { world: { isPaused: false } },
    endState: { dying: false, gameOver: false }, player: { x: 0, y: -12.5, hp: 100, sinkDepth: 0, invuln: Infinity, paintPose() {} },
    hud: { pushHud() {} }, add: { graphics: visual, text: visual },
    end: { lose(cause) { deaths.push(cause); scene.endState.dying = true; } } };
  const system = new QuicksandSystem(scene);
  return { scene, system, deaths };
}
for (const variant of [1, 4, 7]) {
  const { scene, system, deaths } = fixture();
  system.addSurface(quicksandContour({ x: 0, y: 0, rx: 76, ry: 52, angle: .4, seed: variant }));
  assert.ok(system.contains(0, 0)); assert.equal(system.contains(76, 52), false);
  system.update(3000); assert.equal(system.state.progress, 1 / 3);
  scene.physics.world.isPaused = true; system.update(9000); assert.equal(system.state.progress, 1 / 3, 'Menus and build pause must stop sinking');
  scene.physics.world.isPaused = false; scene.player.x = 200; system.update(500);
  assert.equal(scene.player.sinkDepth, 0, 'Ranger stands normally on dry ground while recovering');
  system.update(1500); assert.equal(system.state.progress, 0);
  scene.player.x = 0; system.update(8999); assert.equal(deaths.length, 0);
  system.update(2); assert.equal(deaths[0], 'quicksand'); assert.equal(scene.player.hp, 0, 'Submersion bypasses remaining HP and hit invulnerability');
  system.update(10000); assert.equal(deaths.length, 1, 'Death must happen once');
}
{
  const { system } = fixture();
  system.addRoundedSurface(-80, 120, 48, 44, 10);
  assert.ok(system.contains(-80, 120)); assert.ok(system.contains(-103, 120));
  assert.equal(system.contains(-103, 99), false, 'Later desert pools must preserve dry rounded corners');
  assert.equal(system.contains(-80, 97), false);
}
{
  const { createCanvas } = require('canvas');
  const { paintRangerTexture } = load('src/assets/art/ranger/textures.ts');
  const canvas = createCanvas(128, 144), texture = { context: canvas.getContext('2d'), refresh() {} };
  const painted = () => { const pixels = texture.context.getImageData(0, 0, 128, 144).data; let count = 0;
    for (let i = 3; i < pixels.length; i += 4) if (pixels[i]) count++; return count; };
  for (const view of ['east', 'west', 'north', 'south']) for (const bob of [-3, 1]) {
    const pose = { view, bob, draw: 1, recoil: 0, phase: 0, run: 1, angle: 0, loaded: true };
    paintRangerTexture(texture, pose, 0); const full = painted();
    paintRangerTexture(texture, pose, .5); const halfway = painted();
    assert.ok(halfway > full * .2 && halfway < full * .8, 'Halfway sinking must leave a readable upper body');
    paintRangerTexture(texture, pose, 1); assert.equal(painted(), 0, 'Full submersion must hide the entire ranger in every facing');
  }
}
console.log('Quicksand checks passed: nine-second timer, 35% movement, escape/re-entry recovery, paused simulation, curved/rounded banks, invulnerability-independent death, single defeat transition.');
