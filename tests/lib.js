// Shared parts of the page tests.
// test({ port, limit, view, args }, async ({ b, p, E, ... }) => { ... }) starts a server and a hidden Chrome,
// opens the page and runs the checks. Every test has its own port, data folder and Chrome profile, so
// several can run at the same time.
const puppeteer = require('puppeteer-core');
const { spawn } = require('child_process');
const fs = require('fs');
const path = require('path');

const ROOT = path.join(__dirname, '..');
const NAME = path.basename(process.argv[1], '.js');
const FILES = path.join(__dirname, 'files') + path.sep; // test photos, videos and a song
const OUT = path.join(__dirname, 'out', NAME) + path.sep; // screenshots, for looking at by eye
const PYTHON = process.env.PYTHON || (process.platform === 'win32' ? 'python' : 'python3');

const nap = ms => new Promise(done => setTimeout(done, ms));

let count = 0,
  bad = 0;
function ok(pass, what, more = '') {
  count++;
  if (!pass) bad++;
  console.log((pass ? '  ok    ' : '  FAIL  ') + what + (more !== '' ? '  [' + more + ']' : ''));
}

async function startServer(port) {
  const url = `http://127.0.0.1:${port}/`,
    data = OUT + 'data';
  const server = spawn(PYTHON, ['server.py'], {
    cwd: ROOT,
    env: { ...process.env, WM_PORT: String(port), WM_DATA: data },
    stdio: ['ignore', 'ignore', 'inherit'],
  });
  process.on('exit', () => server.kill());
  for (let i = 0; i < 50; i++) {
    try {
      if ((await fetch(url + 'ping')).ok) break;
    } catch (e) {}
    await nap(100);
  }
  return { url, code: () => fs.readFileSync(path.join(data, 'phone_code.txt'), 'utf8').trim() };
}

function startChrome({ view, args = [] }) {
  return puppeteer.launch({
    ...(process.env.CHROME_PATH ? { executablePath: process.env.CHROME_PATH } : { channel: 'chrome' }),
    headless: true,
    userDataDir: OUT + 'profile',
    defaultViewport: view || { width: 1440, height: 900 },
    args: [
      '--mute-audio',
      '--enable-gpu',
      '--ignore-gpu-blocklist',
      ...(process.platform === 'win32' ? ['--use-angle=d3d11', '--disable-gpu-sandbox'] : []),
      '--disable-popup-blocking',
      '--autoplay-policy=user-gesture-required',
      '--use-fake-ui-for-media-stream',
      '--use-fake-device-for-media-stream',
      ...args,
    ],
  });
}

// messages that come from the test computer, not from the page
const NOISE = /favicon|fonts\.g|ERR_INTERNET|AudioContext was not allowed|GPU stall/;

async function run(o, checks) {
  fs.rmSync(OUT, { recursive: true, force: true });
  fs.mkdirSync(OUT, { recursive: true });
  const server = await startServer(o.port),
    b = await startChrome(o),
    errs = [];
  // collect everything that goes wrong on a page
  const watch = page => {
    if (page.watched) return;
    page.watched = true;
    page.on('console', m => {
      if (['error', 'warning', 'warn'].includes(m.type()) && !NOISE.test(m.text()))
        errs.push(m.type() + ': ' + m.text().slice(0, 300));
    });
    page.on('pageerror', e => errs.push('page error: ' + (e.stack || e.message).slice(0, 400)));
  };
  b.on('targetcreated', async t => {
    const page = t.type() === 'page' && (await t.page().catch(() => null));
    if (page) watch(page);
  });
  const p = (await b.pages())[0];
  watch(p);
  const open = async (wait = 800) => {
    await p.goto(server.url, { waitUntil: 'load' });
    await nap(wait);
  };
  if (!o.later) await open();
  try {
    await checks({ b, p, E: (f, ...a) => p.evaluate(f, ...a), errs, watch, open, server });
    ok(!errs.length, 'no errors in the page', errs.slice(0, 10).join('\n'));
  } finally {
    await b.close().catch(() => {});
    fs.rmSync(OUT + 'profile', { recursive: true, force: true, maxRetries: 10, retryDelay: 200 });
  }
}

function test(o, checks) {
  setTimeout(() => {
    console.log('  FAIL  took longer than ' + o.limit + ' s');
    process.exit(2);
  }, o.limit * 1000);
  run(o, checks)
    .catch(e => {
      bad++;
      console.log('  FAIL  ' + (e.stack || e));
    })
    .finally(() => {
      console.log(bad ? `${bad} of ${count} checks failed` : `all ${count} checks passed`);
      process.exit(bad ? 1 : 0);
    });
}

module.exports = { test, nap, ok, FILES, OUT };
