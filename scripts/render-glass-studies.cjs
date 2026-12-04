// Renders the three glassier HUD variants over a live meadow frame, full frame
// and as a top-strip plus hotbar detail sheet.
const { createCanvas, loadImage, registerFont } = require('canvas');
const fs = require('fs');
const path = require('path');
const { sprites } = require('./render-hud-studies.cjs');
globalThis.document = { createElement: () => createCanvas(1, 1) };
const FONTS = process.env.FONT_DIR || '/private/tmp/claude-501/-Users-zakgriffith-ranger-danger/19e30c46-a06a-409f-a372-3acab35a1a94/scratchpad/fonts';
registerFont(path.join(FONTS, 'Cinzel.ttf'), { family: 'Cinzel' });
registerFont(path.join(FONTS, 'CinzelDecorative-Bold.ttf'), { family: 'Cinzel Decorative', weight: '700' });
const FRAME = process.argv[2];
const OUT = process.argv[3];

async function main() {
  const { runnerImport } = await import('vite');
  const root = path.resolve(__dirname, '..');
  const config = { root, logLevel: 'error', plugins: [{ name: 'phaser-stub', resolveId: id => id === 'phaser' ? '\0phaser-stub' : null, load: id => id === '\0phaser-stub' ? 'export default {};' : null }] };
  const load = async p => (await runnerImport(p, config)).module;
  const { GLASS_IMPL, drawGlassHud } = await load('/scripts/levelmap-studies/glassStudies.ts');
  const sp = await sprites(load);
  const frame = await loadImage(FRAME);
  const S = 2, W = 1024, H = 640;
  const st = { name: 'Ranger', hp: 0.78, money: 130, wave: 2, nodes: 6, waveProgress: 0.45 };
  fs.mkdirSync(OUT, { recursive: true });
  const jpg = (name, c) => fs.writeFileSync(path.join(OUT, name), c.toBuffer('image/jpeg', { quality: 0.88 }));
  for (const id of Object.keys(GLASS_IMPL)) {
    const c = createCanvas(W * S, H * S), ctx = c.getContext('2d');
    ctx.drawImage(frame, 0, 0, W * S, H * S);
    ctx.scale(S, S);
    drawGlassHud(ctx, W, H, st, sp, id);
    jpg(`glass-${id}-hud.jpg`, c);
    const d = createCanvas(W * S, 200 * S + 8 + 240 * S), dc = d.getContext('2d');
    dc.fillStyle = '#15161c'; dc.fillRect(0, 0, d.width, d.height);
    dc.drawImage(c, 0, 0, W * S, 100 * S, 0, 0, W * S, 200 * S);
    dc.drawImage(c, (W / 2 - 256) * S, (H - 120) * S, 512 * S, 120 * S, 0, 200 * S + 8, 1024 * S, 240 * S);
    jpg(`glass-${id}-detail.jpg`, d);
    console.log(id);
  }
}
main().catch(e => { console.error(e); process.exit(1); });
