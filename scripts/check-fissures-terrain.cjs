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
const geometry = load('src/assets/art/fissures/quicksandGeometry.ts');
const { createFissuresGroundCanvas } = load('src/assets/art/fissures/ground.ts');
const { registerFissuresTextures } = load('src/assets/art/fissures/textures.ts');
const ctx = createCanvas(512, 512).getContext('2d');
let samples = 0, dryCorners = 0;
for (const seed of [1, 4, 7]) for (const angle of [-.65, 0, .65]) {
  const pool = { x: 144, y: 150, rx: 87, ry: 58, angle, seed };
  const contour = geometry.quicksandContour(pool), slices = geometry.quicksandCollisionSlices(contour);
  geometry.traceQuicksand(ctx, pool);
  for (let y = 65; y < 235; y += 1.7) for (let x = 35; x < 250; x += 1.7) {
    const inside = geometry.pointInContour(contour, x, y);
    const nearBank = contour.some(([px, py]) => Math.hypot(px - x, py - y) < 3);
    if (!nearBank) {
      assert.equal(ctx.isPointInPath(x, y), inside, 'Paint and sampled boundary must agree away from antialiasing');
      assert.equal(slices.some(s => Math.abs(x - s.x) < s.width / 2 && Math.abs(y - s.y) < s.height / 2), inside, 'Movement blockers must follow the bank');
    }
    if (inside) assert.ok(geometry.contourIntersectsRect(contour, Math.floor(x / 32) * 32, Math.floor(y / 32) * 32, Math.floor(x / 32) * 32 + 32, Math.floor(y / 32) * 32 + 32), 'Every wet tile must reject construction');
    else if (!nearBank && geometry.contourIntersectsRect(contour, Math.floor(x / 32) * 32, Math.floor(y / 32) * 32, Math.floor(x / 32) * 32 + 32, Math.floor(y / 32) * 32 + 32)) dryCorners++;
    samples++;
  }
}
assert.ok(dryCorners > 100, 'Dry areas inside reserved build tiles must remain walkable');
for (const [x, y, vertical] of [[0, 0, false], [-512, -512, false], [0, -512, true]]) {
  const whole = createFissuresGroundCanvas(x, y, vertical ? 256 : 512, vertical ? 512 : 256);
  const stitched = createCanvas(whole.width, whole.height), painter = stitched.getContext('2d');
  painter.drawImage(createFissuresGroundCanvas(x, y, 256), 0, 0);
  painter.drawImage(createFissuresGroundCanvas(x + (vertical ? 0 : 256), y + (vertical ? 256 : 0), 256), vertical ? 0 : 512, vertical ? 512 : 0);
  const a = whole.getContext('2d').getImageData(0, 0, whole.width, whole.height).data;
  const b = painter.getImageData(0, 0, whole.width, whole.height).data;
  let changed = 0, max = 0;
  for (let i = 0; i < a.length; i++) { const d = Math.abs(a[i] - b[i]); if (d > 2) changed++; max = Math.max(max, d); }
  assert.ok(changed / a.length < .0001 && max < 10, `Ground chunks must stitch without a visible seam: ${changed}/${a.length}, max ${max}`);
}
const textures = new Map();
registerFissuresTextures({ textures: { exists: key => textures.has(key), addCanvas(key, canvas) { textures.set(key, canvas); return { setFilter() {} }; } } });
assert.equal(textures.size, 21);
for (const [key, canvas] of textures) {
  const { data } = canvas.getContext('2d').getImageData(0, 0, canvas.width, canvas.height);
  let painted = 0;
  for (let y = 0; y < canvas.height; y++) for (let x = 0; x < canvas.width; x++) {
    const alpha = data[(y * canvas.width + x) * 4 + 3];
    if (alpha) painted++;
    if (x === 0 || y === 0 || x === canvas.width - 1 || y === canvas.height - 1) assert.equal(alpha, 0, `${key} must not clip at its texture edge`);
  }
  assert.ok(painted > 1000, `${key} must contain visible art`);
}
assert.notDeepEqual(textures.get('fissures_pool_0_0').toBuffer(), textures.get('fissures_pool_0_5').toBuffer(), 'Quicksand ripples must animate');
console.log(`Fissures checks passed: ${samples} bank samples, ${dryCorners} walkable dry tile corners, positive/negative chunk seams, all 21 unclipped textures, animated ripples.`);
