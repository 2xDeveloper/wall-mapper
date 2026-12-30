// every edge light, filter, font and outline on the projector window: no errors, and pictures in tests/out to look at
const { test, nap, FILES, OUT } = require('./lib');

test({ port: 8786, limit: 70 }, async ({ b, p, E, watch }) => {
  await p.click('[data-go=wall]');
  const tw = new Promise(r => b.once('targetcreated', r));
  await p.click('#openOut');
  const w = await (await tw).page();
  watch(w);
  await w.setViewport({ width: 1600, height: 900 });
  await nap(600);
  await w.evaluate(() => {
    const d = [...document.querySelectorAll('div')].find(
      x => /Drag this window/.test(x.textContent) && x.style.cursor === 'pointer',
    );
    if (d) {
      d.click();
    }
  });
  await (await p.$('#addMedia')).uploadFile(FILES + 'room0.jpg');
  await nap(700);
  const media = await E(() => WM.selL().media);
  const cell = (i, c, r) => {
    const x = (i % c) / c + 0.012,
      y = Math.floor(i / c) / r + 0.02,
      W = 1 / c - 0.024,
      H = 1 / r - 0.04;
    return [
      [x, y],
      [x + W, y],
      [x + W, y + H],
      [x, y + H],
    ];
  };
  const put = async (list, c, r, name, ms) => {
    await E(
      (l, c, r) => {
        const cell = i => {
          const m = c === 3 ? 0.05 : 0.02,
            x = (i % c) / c + m,
            y = Math.floor(i / c) / r + m * 2.2,
            W = 1 / c - m * 2,
            H = 1 / r - m * 3;
          return [
            [x, y],
            [x + W, y],
            [x + W, y + H],
            [x, y + H],
          ];
        };
        WM.S.layers.length = 0;
        WM.S.layers = WM.fix({ v: 1, layers: l.map((o, i) => WM.layer(cell(i), o)) }).layers;
        WM.pick(null);
        WM.S.show = true;
        WM.refresh();
        WM.save();
      },
      list,
      c,
      r,
    );
    await nap(ms);
    await w.screenshot({ path: OUT + name + '.png' });
  };
  await put(
    ['neon', 'comet', 'chase', 'led', 'xmas', 'zap', 'fire', 'echo', 'music', 'draw', 'spark'].map(
      (s, i) => ({
        src: 'black',
        bd: { st: s, c: ['#ff3cc8', '#7fd6ff', '#78ff5a', '#ffbe32'][i % 4], w: 1.2, sp: 1 },
        ol: i % 3 === 1 ? { t: 'ell' } : null,
      }),
    ),
    4,
    3,
    'k_edge',
    2600,
  );
  await put(
    [
      ['neon', '#ff3cc8', null],
      ['fire', 'rainbow', null],
      ['fire', 'rainbow', { t: 'heart' }],
      ['draw', '#7fd6ff', null],
      ['comet', '#ffd24a', { t: 'ell' }],
      ['chase', 'rainbow', null],
    ].map(([st, c, ol]) => ({ src: 'black', bd: { st, c, w: 1, sp: 1 }, ol })),
    3,
    2,
    'k_edge2',
    2600,
  );
  const F = [
    ['kal', 6],
    ['tile', 3],
    ['mir', 1],
    ['spin', 0.3],
    ['sx', 0.12],
    ['sy', 0.12],
    ['wob', 0.4],
    ['pix', 0.4],
    ['rgb', 0.5],
    ['cyc', 0.4],
    ['blur', 0.25],
    ['blink', 0.3],
    ['edge', 1],
    ['post', 0.6],
    ['mono', 1],
    ['inv', 1],
  ];
  await put(
    F.map(([k, v]) => ({ src: 'media', media, fl: { [k]: v } })),
    4,
    4,
    'k_filt',
    1500,
  );
  const fonts = await E(() =>
    [...document.querySelectorAll('#fonts button')].map(b => b.dataset.f || b.dataset.fo || b.textContent),
  );
  await put(
    [
      ...fonts.map((f, i) => ({
        fx: ['lava', 'oil', 'galaxy', 'fire', 'cubes', 'mirror'][i % 6],
        spread: false,
        ol: { t: 'text', text: 'Party', font: f },
      })),
      ...['ell', 'arch', 'tri', 'dia', 'hex', 'star', 'heart', 'house', 'tree', 'frame'].map((t, i) => ({
        fx: 'lava',
        ol: { t, w: 0.14 },
      })),
    ],
    4,
    4,
    'k_font',
    2200,
  );
  await put(
    [
      { fx: 'lava', bri: 2 },
      { fx: 'lava', con: 2.2 },
      { fx: 'lava', sat: 0 },
      { fx: 'lava', hue: 0.5 },
      { fx: 'lava', soft: 0.3 },
      { fx: 'lava', op: 0.3 },
      { src: 'white' },
      { src: 'cam' },
    ],
    4,
    2,
    'k_adj',
    2500,
  );
});
