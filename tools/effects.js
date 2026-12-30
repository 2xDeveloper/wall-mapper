// Draws effects on the real graphics card, without the rest of the app.
//   node tools/effects.js sheet lava,fire   one picture with these effects, and how long each one takes
//   node tools/effects.js sheet             the same with all of them
//   node tools/effects.js thumbs            the small pictures for the effect list, into thumbs/
//   node tools/effects.js thumbs hex        only one of them
const puppeteer = require('puppeteer-core');
const fs = require('fs');
const path = require('path');

const ROOT = path.join(__dirname, '..');
const OUT = path.join(__dirname, 'out');
const [what = 'sheet', only = ''] = process.argv.slice(2);

// the engine files, in the order build.py joins them
const names = fs
  .readFileSync(path.join(ROOT, 'build.py'), 'utf8')
  .match(/^ENGINE = \[(.*)\]$/m)[1]
  .match(/[\w-]+/g);
const engine = names
  .map(n => fs.readFileSync(path.join(ROOT, 'src', 'engine', n + '.js'), 'utf8'))
  .join('\n');

// seconds before the picture is taken, for effects that look best at one moment
const MOMENT = {
  shatter: 5,
  pile: 11,
  ivy: 16,
  candy: 9,
  ink: 7,
  fireworks: 7,
  santa: 5.2,
  drip: 12,
  pulse: 2.6,
  sparks: 4,
  edge: 6,
  gridscan: 5,
};

/* Runs inside the page. Draws every effect once and gives back {id: {name, ms, url}}. */
async function drawAll(ids, W, H, moments, type) {
  const { makeEngine, FXL, PALS } = window.ENGINE;
  const cv = document.querySelector('canvas');
  cv.width = W;
  cv.height = H;
  const E = makeEngine(cv, { preserveDrawingBuffer: true }),
    gl = E.gl,
    asp = W / H;
  const flipped = c => {
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, c);
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false);
  };
  // music that never changes
  E.setSpec(
    Uint8Array.from({ length: 64 }, (_, i) =>
      Math.max(0, 230 * Math.exp(-i / 26) * (0.55 + 0.45 * Math.sin(i * 1.7 + 2)) + 12),
    ),
  );
  // a door on the wall, for the effects that hit things
  const door = [
    [-0.3, -1],
    [0.3, -1],
    [0.3, 0.3],
    [-0.3, 0.3],
  ];
  const map = document.createElement('canvas');
  map.width = W;
  map.height = H;
  const x = map.getContext('2d');
  x.fillRect(0, 0, W, H);
  x.fillStyle = '#fff';
  x.beginPath();
  door.forEach(q => x.lineTo(((q[0] / asp) * 0.5 + 0.5) * W, (0.5 - q[1] * 0.5) * H));
  x.fill();
  const solid = E.target(W, H);
  E.bind(0, solid.tex);
  flipped(map);

  const small = document.createElement('canvas');
  small.width = W / 2;
  small.height = H / 2;
  const sg = small.getContext('2d');
  sg.imageSmoothingQuality = 'high';
  const COPY = `#version 300 es
precision highp float;
in vec2 vUV;
out vec4 o;
uniform sampler2D uTex;
void main() { o = vec4(texture(uTex, vUV).rgb, 1.); }`;

  const out = {};
  for (const D of FXL.filter(f => !ids.length || ids.includes(f.id))) {
    const at = moments[D.id] || (D.sim ? Math.max(4, D.warm || 6) : 14),
      set = PALS[D.pal];
    const o = {
      w: W,
      h: H,
      asp,
      t: at,
      dt: 1 / 60,
      scale: 1,
      beat: 0,
      aud: [0.6, 0.4, 0.3],
      live: true,
      pal: set ? 1 : 0,
      rain: set ? set.r : 0,
      cols: set
        ? set.c
        : [
            [1, 0.5, 0.2],
            [1, 0.8, 0.3],
            [1, 1, 1],
          ],
      obs: D.wall ? solid.tex : null,
      polys: D.wall ? [door] : [],
      k: [...(D.ks || []).map(s => s[1]), 0.5, 0.5, 0.5, 0.5].slice(0, 4),
      text: 'HELLO',
      num: 1,
    };
    // simulations need every frame on the way, shaders can jump to the moment
    const memory = {},
      frames = D.sim ? Math.round(at * 60) : 12;
    let T = E.draw(D, memory, o, true);
    const px = new Uint8Array(4),
      start = performance.now();
    for (let i = 0; i < frames; i++) {
      if (D.sim) o.t = i / 60;
      T = E.draw(D, memory, o, true) || T;
      if (i % 60 === 59) await new Promise(done => setTimeout(done));
    }
    if (!T) throw Error(D.id + ' draws nothing. ' + (E.errs.pop() || ''));
    // reading one pixel waits until the graphics card is really done
    gl.bindFramebuffer(gl.FRAMEBUFFER, T.fb);
    gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px);
    const ms = (performance.now() - start) / frames;
    E.pass('copy', COPY, null, {}, { uTex: T.tex });
    sg.drawImage(cv, 0, 0, small.width, small.height);
    out[D.id] = { name: D.n, ms, url: small.toDataURL(type, 0.8) };
    E.drop(memory);
  }
  if (E.errs.length) throw Error(E.errs.join('\n'));
  return out;
}

/* Runs inside the page. One big picture with all the small ones and their names. */
async function makeSheet(list, cols, w, h) {
  const c = document.createElement('canvas'),
    g = c.getContext('2d');
  c.width = cols * w;
  c.height = Math.ceil(list.length / cols) * (h + 22);
  g.fillRect(0, 0, c.width, c.height);
  g.font = '13px sans-serif';
  g.fillStyle = '#fff';
  for (const [i, f] of list.entries()) {
    const im = new Image();
    im.src = f.url;
    await im.decode();
    const x = (i % cols) * w,
      y = Math.floor(i / cols) * (h + 22);
    g.drawImage(im, x, y + 22);
    g.fillText(`${f.name}, ${f.ms.toFixed(1)} ms`, x + 6, y + 15);
  }
  return c.toDataURL('image/jpeg', 0.9);
}

const bytes = url => Buffer.from(url.split(',')[1], 'base64');

(async () => {
  fs.mkdirSync(OUT, { recursive: true });
  const browser = await puppeteer.launch({
    ...(process.env.CHROME_PATH ? { executablePath: process.env.CHROME_PATH } : { channel: 'chrome' }),
    headless: true,
    args: [
      '--enable-gpu',
      '--ignore-gpu-blocklist',
      ...(process.platform === 'win32' ? ['--use-angle=d3d11', '--disable-gpu-sandbox'] : []),
    ],
  });
  try {
    const page = await browser.newPage();
    await page.setContent('<canvas></canvas>');
    await page.addScriptTag({ content: engine + '\nwindow.ENGINE = { makeEngine, FXL, PALS };' });
    const ids = only ? only.split(',') : [],
      size = what === 'thumbs' ? [480, 270] : [640, 360],
      type = what === 'thumbs' ? 'image/webp' : 'image/jpeg';
    const made = await page.evaluate(drawAll, ids, ...size, MOMENT, type);
    for (const id in made) console.log(id.padEnd(12), made[id].ms.toFixed(1), 'ms per picture');
    if (what === 'thumbs')
      for (const id in made) fs.writeFileSync(path.join(ROOT, 'thumbs', id + '.webp'), bytes(made[id].url));
    else {
      const list = Object.values(made),
        cols = Math.min(6, Math.ceil(Math.sqrt(list.length)));
      const file = path.join(OUT, 'sheet.jpg');
      fs.writeFileSync(file, bytes(await page.evaluate(makeSheet, list, cols, size[0] / 2, size[1] / 2)));
      console.log('saved', path.relative(process.cwd(), file));
    }
  } finally {
    await browser.close();
  }
})().catch(e => {
  console.error(e.message);
  process.exit(1);
});
