// Renders the four menu languages on the pause menu, victory, defeat and the
// mission panel, each over a live frame, and tiles them into one sheet per language.
const { createCanvas, loadImage, registerFont } = require('canvas');
const fs = require('fs');
const path = require('path');
globalThis.document = { createElement: () => createCanvas(1, 1) };
const FONTS = process.env.FONT_DIR || '/private/tmp/claude-501/-Users-zakgriffith-ranger-danger/19e30c46-a06a-409f-a372-3acab35a1a94/scratchpad/fonts';
registerFont(path.join(FONTS, 'Cinzel.ttf'), { family: 'Cinzel' });
registerFont(path.join(FONTS, 'CinzelDecorative-Bold.ttf'), { family: 'Cinzel Decorative', weight: '700' });
const [GAME, MAP, OUT, MOD = '/scripts/levelmap-studies/menuStudies.ts', PREFIX = 'menu'] = process.argv.slice(2);

async function main() {
  const { runnerImport } = await import('vite');
  const root = path.resolve(__dirname, '..');
  const config = { root, logLevel: 'error', plugins: [{ name: 'phaser-stub', resolveId: id => id === 'phaser' ? '\0phaser-stub' : null, load: id => id === '\0phaser-stub' ? 'export default {};' : null }] };
  const load = async p => (await runnerImport(p, config)).module;
  const { MENU_IMPL, drawPause, drawEnd, drawMission } = await load(MOD);
  const game = await loadImage(GAME), map = await loadImage(MAP);
  const S = 2, W = 1024, H = 640;
  fs.mkdirSync(OUT, { recursive: true });
  const jpg = (name, c) => fs.writeFileSync(path.join(OUT, name), c.toBuffer('image/jpeg', { quality: 0.88 }));
  const render = (frame, draw) => { const c = createCanvas(W * S, H * S), ctx = c.getContext('2d'); ctx.drawImage(frame, 0, 0, W * S, H * S); ctx.scale(S, S); draw(ctx); return c; };
  for (const id of Object.keys(MENU_IMPL)) {
    const M = MENU_IMPL[id];
    const shots = [
      { c: render(game, ctx => drawPause(ctx, W, H, M)), w: 440, h: 400 },
      { c: render(game, ctx => drawEnd(ctx, W, H, M, true)), w: 440, h: 480 },
      { c: render(game, ctx => drawEnd(ctx, W, H, M, false)), w: 440, h: 320 },
      { c: render(map, ctx => drawMission(ctx, W, H, M)), w: 360, h: 520 },
    ];
    const gap = 8, totalW = shots.reduce((a, s) => a + s.w, 0) * S + gap * 3, totalH = 520 * S;
    const sheet = createCanvas(totalW, totalH), sc = sheet.getContext('2d');
    sc.fillStyle = '#15161c'; sc.fillRect(0, 0, totalW, totalH);
    let x = 0;
    for (const s of shots) { sc.drawImage(s.c, (W / 2 - s.w / 2) * S, (H / 2 - s.h / 2) * S, s.w * S, s.h * S, x, 0, s.w * S, s.h * S); x += s.w * S + gap; }
    jpg(`${PREFIX}-${id}.jpg`, sheet);
    jpg(`${PREFIX}-${id}-full.jpg`, shots[1].c);
    console.log(id);
  }
}
main().catch(e => { console.error(e); process.exit(1); });
