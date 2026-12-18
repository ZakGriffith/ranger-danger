const assert = require('node:assert/strict');
const fs = require('node:fs');
const { test } = require('node:test');
const ts = require('typescript');

require.extensions['.ts'] = (module, filename) => {
  const { outputText } = ts.transpileModule(fs.readFileSync(filename, 'utf8'), {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020 },
  });
  module._compile(outputText, filename);
};

const { GroundStream, chunkCenter } = require('../src/systems/GroundStream.ts');

const world = { biome: 'river', seed: 123, levelId: 20, bridgeStyle: 'triple', flow: true };
const west = { cx: -4, cy: 0 };
const north = { cx: 0, cy: -4 };
const uncached = () => false;

function fakeWorker() {
  return {
    requests: [],
    postMessage(request) { this.requests.push(request); },
    terminate() { this.stopped = true; },
  };
}

test('first movement in every direction stays inside the preloaded window', () => {
  for (const position of [-255, -1, -0.01, 0, 1, 255]) assert.equal(chunkCenter(position, 512), 0);
  assert.equal(chunkCenter(-257, 512), -1);
  assert.equal(chunkCenter(257, 512), 1);
});

test('one job at a time, with the latest travel direction taking priority', () => {
  const worker = fakeWorker();
  const stream = new GroundStream(world, worker);
  const queue = [west, north];
  assert.equal(stream.next(queue, uncached), undefined);
  assert.equal(stream.next(queue, uncached), undefined);
  assert.deepEqual(worker.requests, [{ ...world, ...west }]);
  const east = { cx: 4, cy: 0 };
  queue.unshift(east);
  const layers = { base: {} };
  worker.onmessage({ data: layers });
  assert.deepEqual(stream.next(queue, uncached), { ...west, layers });
  assert.deepEqual(worker.requests[1], { ...world, ...east });
  assert.deepEqual(queue, [north]);
});

test('cached chunks bypass painting and wait for their own upload frame', () => {
  const worker = fakeWorker();
  const stream = new GroundStream(world, worker);
  const queue = [west, north];
  stream.next(queue, uncached);
  worker.onmessage({ data: {} });
  assert.deepEqual(stream.next(queue, () => true), { ...west, layers: {} });
  assert.deepEqual(stream.next(queue, () => true), north);
  assert.equal(worker.requests.length, 1);
});

test('worker failure retries the interrupted chunk on the main thread before the next one', () => {
  const worker = fakeWorker();
  const stream = new GroundStream(world, worker);
  const queue = [west, north];
  stream.next(queue, uncached);
  worker.onerror();
  assert.ok(worker.stopped);
  assert.deepEqual(stream.next(queue, uncached), west);
  assert.deepEqual(stream.next(queue, uncached), north);
  assert.equal(stream.next(queue, uncached), undefined);
  assert.deepEqual(new GroundStream(world).next([north], uncached), north);
});

test('leaving a level terminates the worker and releases every waiting bitmap', () => {
  const worker = fakeWorker();
  const stream = new GroundStream(world, worker);
  stream.next([west], uncached);
  const closed = [];
  const layers = Object.fromEntries(['base', 'flow', 'woods', 'rocks'].map(key =>
    [key, { close: () => closed.push(key) }]));
  worker.onmessage({ data: layers });
  stream.destroy();
  assert.ok(worker.stopped);
  assert.deepEqual(closed, Object.keys(layers));
});
