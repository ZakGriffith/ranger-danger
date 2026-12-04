// Renders the HUD studies over a HUD-free frame of the meadow, at the canvas
// size the game uses on a 1440-wide desktop (2048 x 1280, sf 2).
const { createCanvas, loadImage, registerFont } = require('canvas');
const fs = require('fs');
const path = require('path');
globalThis.document = { createElement: () => createCanvas(1, 1) };
const FONTS = process.env.FONT_DIR || '/private/tmp/claude-501/-Users-zakgriffith-ranger-danger/19e30c46-a06a-409f-a372-3acab35a1a94/scratchpad/fonts';
registerFont(path.join(FONTS, 'Cinzel.ttf'), { family: 'Cinzel' });
registerFont(path.join(FONTS, 'CinzelDecorative-Bold.ttf'), { family: 'Cinzel Decorative', weight: '700' });
const FRAME = process.argv[2];
const OUT = process.argv[3];

async function sprites(load) {
  const abase = await load('/src/assets/art/arrowTower/base.ts');
  const archer = await load('/src/assets/art/arrowTower/archer.ts');
  const foundry = await load('/src/assets/art/cannonTower/foundry.ts');
  const gun = await load('/src/assets/art/cannonTower/gun.ts');
  const cbase = await load('/src/assets/art/cannonTower/base.ts');
  const stone = await load('/src/assets/art/fieldstone.ts');
  const D = 4;
  const arrow = createCanvas(80 * D, 100 * D); { const c = arrow.getContext('2d'); c.translate(40 * D, 88 * D); c.save(); c.scale(0.4 * D, 0.4 * D); abase.drawArrowTowerBase(c, 0); c.restore(); c.translate(0, -33.6 * D); c.scale(0.4 * D, 0.4 * D); archer.drawArrowTowerArcher(c, 0, -Math.PI / 2, 0, 0); }
  const cannon = createCanvas(80 * D, 100 * D); { const c = cannon.getContext('2d'); c.translate(40 * D, 90 * D); c.scale(0.4 * D, 0.4 * D); foundry.drawFoundryBase(c, 0); c.translate(0, cbase.CANNON_TOWER_DECK_Y); c.scale(cbase.CANNON_TOWER_WEAPON_SIZE_MULTIPLIER, cbase.CANNON_TOWER_WEAPON_SIZE_MULTIPLIER); gun.drawCannonTowerGun(c, 0, -Math.PI / 2, 0); }
  const wall = createCanvas(stone.WALL_TEXTURE_SIZE * D, stone.WALL_TEXTURE_SIZE * D); { const c = wall.getContext('2d'); c.scale(D, D); c.translate((stone.WALL_TEXTURE_SIZE - 32) / 2, (stone.WALL_TEXTURE_SIZE - 32) / 2); stone.drawFieldstoneWall(c, 0, false); }
  return { arrow: trim(arrow), cannon: trim(cannon), wall: trim(wall) };
}

function trim(c) {
  const ctx = c.getContext('2d'), d = ctx.getImageData(0, 0, c.width, c.height).data;
  let x0 = c.width, y0 = c.height, x1 = 0, y1 = 0;
  for (let y = 0; y < c.height; y++) for (let x = 0; x < c.width; x++) if (d[(y * c.width + x) * 4 + 3] > 8) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
  const t = createCanvas(x1 - x0 + 1, y1 - y0 + 1);
  t.getContext('2d').drawImage(c, x0, y0, t.width, t.height, 0, 0, t.width, t.height);
  return t;
}

async function main() {
  const { runnerImport } = await import('vite');
  const root = path.resolve(__dirname, '..');
  const config = { root, logLevel: 'error', plugins: [{ name: 'phaser-stub', resolveId: id => id === 'phaser' ? '\0phaser-stub' : null, load: id => id === '\0phaser-stub' ? 'export default {};' : null }] };
  const load = async p => (await runnerImport(p, config)).module;
  const { DRAW } = await load('/scripts/levelmap-studies/hudStudies.ts');
  const sp = await sprites(load);
  const frame = await loadImage(FRAME);
  const S = 2, W = 1024, H = 640;
  const st = { name: 'Ranger', hp: 0.78, money: 130, wave: 2, nodes: 6, waveProgress: 0.45 };
  fs.mkdirSync(OUT, { recursive: true });
  for (const id of Object.keys(DRAW)) {
    const c = createCanvas(W * S, H * S), ctx = c.getContext('2d');
    ctx.drawImage(frame, 0, 0, W * S, H * S);
    ctx.scale(S, S);
    DRAW[id](ctx, W, H, st, sp);
    fs.writeFileSync(path.join(OUT, `hud-${id}.png`), c.toBuffer('image/png'));
    const d = createCanvas(W * S, 200 * S + 8 + 240 * S), dc = d.getContext('2d');
    dc.fillStyle = '#15161c'; dc.fillRect(0, 0, d.width, d.height);
    dc.drawImage(c, 0, 0, W * S, 100 * S, 0, 0, W * S, 200 * S);
    dc.drawImage(c, (W / 2 - 256) * S, (H - 120) * S, 512 * S, 120 * S, 0, 200 * S + 8, 1024 * S, 240 * S);
    fs.writeFileSync(path.join(OUT, `hud-${id}-detail.png`), d.toBuffer('image/png'));
    console.log(id);
  }
  const sheet = createCanvas(3 * 80 * 4 + 20, 100 * 4), sc = sheet.getContext('2d');
  sc.fillStyle = '#15161c'; sc.fillRect(0, 0, sheet.width, sheet.height);
  [sp.arrow, sp.cannon, sp.wall].forEach((s, i) => sc.drawImage(s, i * (80 * 4 + 10), 0));
  fs.writeFileSync(path.join(OUT, 'sprites.png'), sheet.toBuffer('image/png'));
}
module.exports = { sprites, trim };
if (require.main === module) main().catch(e => { console.error(e); process.exit(1); });
