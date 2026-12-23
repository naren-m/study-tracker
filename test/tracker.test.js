// Drives the real server over HTTP, plus the page's own helpers, against the
// invariants in CLAUDE.md. Losing or truncating data.json is the worst failure.
const { test, beforeEach, afterEach } = require('node:test');
const assert = require('node:assert/strict');
const { spawn } = require('node:child_process');
const fs = require('node:fs');
const net = require('node:net');
const os = require('node:os');
const path = require('node:path');
const vm = require('node:vm');

const ROOT = path.join(__dirname, '..');
const PAGE = fs.readFileSync(path.join(ROOT, 'transition-tracker.html'), 'utf8');
const EMPTY = { learning: [], systemDesign: [], coding: [], leadership: [] };

let dir, server, base;

function freePort() {
  return new Promise((resolve, reject) => {
    const probe = net.createServer().once('error', reject);
    probe.listen(0, '127.0.0.1', () => {
      const { port } = probe.address();
      probe.close(() => resolve(port));
    });
  });
}

async function start() {
  const port = await freePort();
  base = `http://127.0.0.1:${port}`;
  server = spawn(process.execPath, ['server.js'], {
    cwd: ROOT, env: { ...process.env, PORT: String(port), DATA_DIR: dir }, stdio: 'ignore',
  });
  for (let i = 0; i < 100; i++) {
    try {
      if ((await fetch(`${base}/healthz`)).ok) return;
    } catch { /* not listening yet */ }
    await new Promise(r => setTimeout(r, 50));
  }
  throw new Error('server did not start');
}

function stop() {
  return new Promise(resolve => { server.once('exit', resolve); server.kill(); });
}

const get = async () => (await fetch(`${base}/api/data`)).json();
const put = body => fetch(`${base}/api/data`, {
  method: 'PUT', headers: { 'Content-Type': 'application/json' }, body,
});
const onDisk = name => JSON.parse(fs.readFileSync(path.join(dir, name), 'utf8'));

// The page has no modules, so take one function or constant out of its script.
function fromPage(start, end) {
  const from = PAGE.indexOf(start);
  assert.notEqual(from, -1, `${start} is not in the page`);
  return PAGE.slice(from, PAGE.indexOf(end, from) + end.length);
}

beforeEach(async () => {
  dir = fs.mkdtempSync(path.join(os.tmpdir(), 'tracker-'));
  await start();
});
afterEach(async () => {
  await stop();
  fs.rmSync(dir, { recursive: true, force: true });
});

test('a saved item survives a restart, and the old file is kept as .bak', async () => {
  const before = await get();
  const saved = { ...EMPTY, coding: [{ id: 'c1', title: 'Two Sum', status: 'done', subItems: [] }] };
  assert.equal((await put(JSON.stringify(saved))).status, 200);
  await stop();
  await start();
  assert.deepEqual(await get(), saved);
  assert.deepEqual(onDisk('data.json.bak'), before);
  assert.equal(fs.existsSync(path.join(dir, 'data.json.tmp')), false);
});

test('a bad blob is refused and the file stays as it was', async () => {
  const before = await get();
  const { leadership, ...missingOne } = EMPTY;
  for (const body of ['[]', '{}', '{"learning":', JSON.stringify(missingOne),
    JSON.stringify({ ...EMPTY, coding: 'none' })]) {
    assert.equal((await put(body)).status, 400, body);
  }
  assert.deepEqual(onDisk('data.json'), before);
});

test('the page and the server list the same categories', async () => {
  assert.equal((await fetch(base)).status, 200);
  const page = vm.runInNewContext(`${fromPage('const CATEGORY_META = {', '\n};')} Object.keys(CATEGORY_META)`);
  assert.deepEqual([...page].sort(), Object.keys(await get()).sort());
});

test('safeUrl drops every scheme but http and https', () => {
  const safeUrl = vm.runInNewContext(`${fromPage('function safeUrl(', '\n}')} safeUrl`,
    { escapeHtml: s => s });
  for (const [url, expected] of [
    ['https://a.dev/x', 'https://a.dev/x'], ['/notes', '/notes'], ['', ''], [undefined, ''],
    ['javascript:alert(1)', ''], [' JavaScript:alert(1)', ''], ['data:text/html,x', ''],
  ]) assert.equal(safeUrl(url), expected, String(url));
});

test('sub-items decide the status, not the stored field', () => {
  const computedStatus = vm.runInNewContext(`${fromPage('function computedStatus(', '\n}')} computedStatus`);
  for (const [item, expected] of [
    [{ status: 'done' }, 'done'], [{ status: 'done', subItems: [] }, 'done'],
    [{ status: 'done', subItems: [{ done: false }] }, 'not_started'],
    [{ status: 'not_started', subItems: [{ done: true }, { done: false }] }, 'in_progress'],
    [{ status: 'not_started', subItems: [{ done: true }] }, 'done'],
  ]) assert.equal(computedStatus(item), expected);
});
