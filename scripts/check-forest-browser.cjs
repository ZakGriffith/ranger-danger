const { spawn } = require('node:child_process');
const fs = require('node:fs');
const path = require('node:path');
const assert = require('node:assert/strict');
const out = path.resolve(__dirname, 'out/forest-browser');
fs.mkdirSync(out, { recursive: true });
const port = 9337;
const base = process.env.GAME_URL || 'http://127.0.0.1:5175';
const edge = spawn(process.env.BROWSER_EXE || 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe', [
  '--headless=new', '--no-first-run', '--disable-background-networking', '--disable-features=msEdgeSidebarV2',
  '--autoplay-policy=no-user-gesture-required', '--window-size=1280,900',
  `--remote-debugging-port=${port}`, `--user-data-dir=${path.join(out, 'profile')}`, 'about:blank',
], { windowsHide: true, stdio: 'ignore' });
const pause = ms => new Promise(resolve => setTimeout(resolve, ms));
async function until(fn, timeout = 60000) {
  const start = Date.now();
  while (Date.now() - start < timeout) {
    const result = await fn();
    if (result) return result;
    await pause(250);
  }
  throw new Error('Browser check timed out');
}
async function connect(url) {
  const ws = new WebSocket(url), pending = new Map(), errors = [];
  let id = 0;
  ws.onmessage = event => {
    const msg = JSON.parse(event.data);
    if (msg.id) {
      const task = pending.get(msg.id); pending.delete(msg.id);
      if (!task) return;
      if (msg.error) task.reject(new Error(JSON.stringify(msg.error))); else task.resolve(msg.result);
    } else if (msg.method === 'Runtime.exceptionThrown') errors.push(msg.params.exceptionDetails);
  };
  ws.onclose = () => {
    for (const task of pending.values()) task.reject(new Error('Browser connection closed'));
    pending.clear();
  };
  await new Promise((resolve, reject) => { ws.onopen = resolve; ws.onerror = reject; });
  const send = (method, params = {}) => new Promise((resolve, reject) => {
    const requestId=++id;
    const timer=setTimeout(() => { pending.delete(requestId); reject(new Error(`${method} timed out`)); }, 20000);
    pending.set(requestId, { resolve: result => { clearTimeout(timer); resolve(result); }, reject: error => { clearTimeout(timer); reject(error); } });
    ws.send(JSON.stringify({ id:requestId, method, params }));
  });
  const evaluate = async expression => {
    const result = await send('Runtime.evaluate', { expression, returnByValue: true, awaitPromise: true });
    if (result.exceptionDetails) throw new Error(JSON.stringify(result.exceptionDetails));
    return result.result.value;
  };
  return { ws, send, evaluate, errors };
}
let browser;
(async () => {
  const info = await until(async () => { try { return await (await fetch(`http://127.0.0.1:${port}/json/version`)).json(); } catch { return false; } });
  browser = await connect(info.webSocketDebuggerUrl);
  for (const levelId of [18, 19, 0]) {
    const { targetId } = await browser.send('Target.createTarget', { url: levelId ? `${base}/?level=${levelId}` : base });
    const target = await until(async () => (await (await fetch(`http://127.0.0.1:${port}/json/list`)).json()).find(t => t.id === targetId));
    const page = await connect(target.webSocketDebuggerUrl);
    await page.send('Runtime.enable'); await page.send('Page.enable');
    await until(() => page.evaluate("document.getElementById('startBtn') !== null"));
    await pause(1500);
    await page.evaluate("localStorage.setItem('td_tutorial_done','true'); document.getElementById('startBtn').click()");
    if (!levelId) {
      await until(() => page.evaluate("!!window.__rdGame?.scene.getScenes(true).find(s => s.scene.key === 'LevelSelect')"));
      await pause(1000);
      const shot = await page.send('Page.captureScreenshot', { format: 'png' });
      fs.writeFileSync(path.join(out, 'campaign-map.png'), Buffer.from(shot.data, 'base64'));
      assert.equal(page.errors.length, 0, JSON.stringify(page.errors));
      console.log('Campaign map loaded without runtime errors');
      await browser.send('Target.closeTarget', { targetId }); page.ws.close();
      continue;
    }
    await until(() => page.evaluate(`!!window.__rdGame?.scene.getScenes(true).find(s => s.scene.key === 'Game' && s.loadingDone && s.levelId === ${levelId})`));
    await pause(1500);
    const state = await page.evaluate(`(() => {
      const s = window.__rdGame.scene.getScene('Game'), ui = window.__rdGame.scene.getScene('UI');
      s.waveState.suspendInitialBuildPhase();
      return { levelId:s.levelId, walls:[...s.grid.values()].filter(v=>v===10).length, nodes:ui.progressNodes.length, waves:s.levelWaveCount,
        approaches:s.pathing.countReachableDirections(Math.floor(s.player.x/32),Math.floor(s.player.y/32)) };
    })()`);
    assert.ok(state.walls > 0);
    assert.ok(state.approaches >= 3, 'Forest landmarks and trees must preserve enemy approaches');
    assert.equal(state.nodes, state.waves + (levelId === 19 ? 1 : 0));
    const shot = await page.send('Page.captureScreenshot', { format: 'png' });
    fs.writeFileSync(path.join(out, `level-${levelId}.png`), Buffer.from(shot.data, 'base64'));
    if (levelId === 18) {
      await page.send('Input.dispatchKeyEvent', { type:'keyDown', key:'w', code:'KeyW', windowsVirtualKeyCode:87 });
      await pause(1900);
      await page.send('Input.dispatchKeyEvent', { type:'keyUp', key:'w', code:'KeyW', windowsVirtualKeyCode:87 });
      const position=await page.evaluate("window.__rdGame.scene.getScene('Game').player.y");
      assert.ok(position < -200, `The ranger must be able to walk through the gate: y=${position}`);
      const passage=await page.send('Page.captureScreenshot', { format:'png' });
      fs.writeFileSync(path.join(out,'deepwood-gate-passage.png'),Buffer.from(passage.data,'base64'));
    }
    const result = await page.evaluate(`(() => {
      const s = window.__rdGame.scene.getScene('Game');
      s.waveState.waveStartAt = 0; s.waveState.waveBreakUntil = 0;
      s.waveState.wave = s.levelWaveCount - 1;
      s.waveState.waveSpawned = s.levelWaveSize; s.waveState.waveKills = s.levelWaveSize;
      s.spawn.updateSpawning(s.vTime, 0);
      return { loot:s.endState.winDelayUntil, prep:s.waveState.bossCountdownUntil };
    })()`);
    assert.ok(levelId === 18 ? result.loot > 0 : result.prep > 0);
    const finished = await page.evaluate(`(() => {
      const s = window.__rdGame.scene.getScene('Game');
      if (s.levelId === 18) {
        s.vTime = s.endState.winDelayUntil + 1; s.end.checkEndConditions();
        return { gameOver:s.endState.gameOver, medal:JSON.parse(localStorage.getItem('td_medals'))['18'].easy };
      }
      s.spawn.updateSpawning(s.waveState.bossCountdownUntil + 1, 0);
      return { boss:s.bossState.boss?.animPrefix, spawned:s.bossState.bossSpawned };
    })()`);
    if (levelId === 18) { assert.equal(finished.gameOver, true); assert.equal(finished.medal, true); }
    else { assert.equal(finished.boss, 'fboss'); assert.equal(finished.spawned, true); }
    if (levelId === 19) {
      const lane = await page.evaluate(`(() => {
        const s = window.__rdGame.scene.getScene('Game');
        s.player.money = 1000;
        for (const worldY of [-64, 32]) {
          s.buildState.setKind('tower', 'lightning');
          s.build.handleClick({ worldX: 64, worldY, rightButtonDown: () => false });
        }
        const blocked = y => s.pathing.bodyLineBlocked(170, y, 16, y, 10, 10);
        return {
          centered: s.towers.map(t => t.body.center.x === t.x && t.body.center.y === t.y
            && t.body.halfWidth === t.body.radius && t.body.halfHeight === t.body.radius),
          throughGap: blocked(-16), throughTower: blocked(32),
        };
      })()`);
      assert.deepEqual(lane.centered, [true, true], 'Shock collision circles should match their configured radius and center');
      assert.equal(lane.throughGap, false, 'Ground enemies must fit in a one-tile lane between Shock Towers');
      assert.equal(lane.throughTower, true, 'Tower bases must still block movement');

      const recovered = await page.evaluate(`(() => {
        const s = window.__rdGame.scene.getScene('Game');
        // A winding exit leaves no straight shot to the Ranger from the spawn ring.
        for (let x = -4; x <= 4; x++) for (let y = -4; y <= 4; y++) {
          if (Math.max(Math.abs(x), Math.abs(y)) === 4 && !(x === -4 && y === 0)) s.grid.set(x + ',' + y, 1);
        }
        s.grid.set('-6,0', 1);
        const r = s.spawnDist;
        for (let x = r - 2; x <= r + 1; x++) for (let y = -2; y <= 1; y++) {
          if (x === r - 2 || x === r + 1 || y === -2 || y === 1) s.grid.set(x + ',' + y, 3);
        }
        s.gridVersion++;
        const wolf = window.debugSpawn('wolf', { dx: r * 32, dy: 0 });
        s.enemyBoss.teleportEnemyToSpawnRing(wolf, s.vTime);
        const v = s.groundNavigation.velocity(wolf, s.vTime, 16);
        return Math.hypot(v.x, v.y) > 0 && wolf.path.length > 0;
      })()`);
      assert.ok(recovered, 'A trapped wolf must recover to a route through the maze');
    }
    assert.equal(page.errors.length, 0, JSON.stringify(page.errors));
    console.log(JSON.stringify({ ...state, ...result, runtimeErrors: page.errors.length }));
    await browser.send('Target.closeTarget', { targetId }); page.ws.close();
  }
})().catch(error => { console.error(error); process.exitCode = 1; }).finally(async () => {
  if (browser) { try { await browser.send('Browser.close'); } catch {} browser.ws.close(); }
  edge.kill();
});
