// every mapping tool, with real mouse moves
const { test, nap, ok, OUT } = require('./lib');

test({ port: 8781, limit: 85 }, async ({ p, E }) => {
  const near = (a, b, t = 0.006) => Math.hypot(a[0] - b[0], a[1] - b[1]) < t;
  const box = await E(() => {
    const r = document.getElementById('pv').getBoundingClientRect();
    return [r.left, r.top];
  });
  const scr = async q => {
    const s = await E(q => WM.toS(q), q);
    return [s[0] + box[0], s[1] + box[1]];
  };
  const drag = async (a, b, o = {}) => {
    const A = await scr(a),
      B = await scr(b);
    await p.mouse.move(...A);
    await p.mouse.down();
    for (let i = 1; i <= 8; i++)
      await p.mouse.move(A[0] + ((B[0] - A[0]) * i) / 8, A[1] + ((B[1] - A[1]) * i) / 8);
    if (o.shot) {
      await nap(120);
      await p.screenshot({ path: OUT + o.shot });
    }
    await p.mouse.up();
    await nap(60);
  };
  const L = (i = 0) => E(i => JSON.parse(JSON.stringify(WM.S.layers[i])), i),
    H = (k, i, s) =>
      E(
        (k, i, s) => {
          const h = WM.handles(WM.selL()).find(
            h => h.k === k && (i === undefined || h.i === i) && (!s || h.s === s),
          );
          return h && h.q;
        },
        k,
        i,
        s,
      );
  await p.click('[data-add=shape]');
  await nap(300);
  let l = await L();
  ok(l && l.p.length === 4, 'Shape button adds a shape');
  await drag(l.p[0], [0.2, 0.15], { shot: 'm1.png' });
  l = await L();
  ok(near(l.p[0], [0.2, 0.15]), 'corner drags where I drop it', l.p[0].map(v => v.toFixed(3)).join());
  // no nonsense shapes: pulling a corner across the others stops
  await drag(l.p[0], [0.9, 0.9]);
  l = await L();
  ok(!near(l.p[0], [0.9, 0.9]), 'a corner cannot be pulled inside out');
  await E(() => {
    WM.selL().p = [
      [0.25, 0.2],
      [0.65, 0.2],
      [0.65, 0.7],
      [0.25, 0.7],
    ];
    WM.refresh();
    WM.save();
  });
  await drag([0.45, 0.45], [0.5, 0.5]);
  l = await L();
  ok(
    near(l.p[0], [0.3, 0.25], 0.02),
    'dragging inside moves the whole shape',
    l.p[0].map(v => v.toFixed(3)).join(),
  );
  let q = await H('e', 1);
  await drag(q, [q[0] + 0.1, q[1]]);
  let m = await L();
  ok(
    Math.abs(m.p[1][0] - l.p[1][0] - 0.1) < 0.012 && near(m.p[0], l.p[0], 0.002),
    'side bar moves one whole side',
    (m.p[1][0] - l.p[1][0]).toFixed(3),
  );
  q = await H('r');
  await drag(q, [q[0] + 0.2, q[1] + 0.1]);
  l = await L();
  ok(Math.abs(l.p[0][1] - l.p[1][1]) > 0.05, 'turn handle turns it');
  await p.keyboard.down('Control');
  await p.keyboard.press('z');
  await p.keyboard.up('Control');
  await nap(80);
  l = await L();
  ok(Math.abs(l.p[0][1] - l.p[1][1]) < 0.01, 'undo puts it back');
  await p.keyboard.down('Control');
  await p.keyboard.down('Shift');
  await p.keyboard.press('z');
  await p.keyboard.up('Shift');
  await p.keyboard.up('Control');
  await nap(80);
  l = await L();
  ok(Math.abs(l.p[0][1] - l.p[1][1]) > 0.05, 'redo brings it again');
  await E(() => WM.undo());
  // bend
  await p.click('#modes [data-m=bend]');
  await nap(80);
  q = await H('b', 0, 't');
  await drag(q, [q[0], q[1] - 0.12], { shot: 'm2.png' });
  l = await L();
  ok(l.bend && l.bend.t[1] < -0.1, 'bend handle curves the top', l.bend && l.bend.t[1].toFixed(3));
  q = await H('b', 0, 't');
  ok(Math.abs(q[1] - (l.p[0][1] - 0.12)) < 0.02, 'handle sits on the curve');
  // grid
  await p.click('#bendReset');
  await p.click('#modes [data-m=grid]');
  await nap(80);
  await p.click('#gridOpts [data-g="4"]');
  await nap(60);
  l = await L();
  ok(l.grid && l.grid.n === 4, 'grid 4x4');
  q = await E(() => WM.handles(WM.selL()).find(h => h.k === 'g' && h.i === 2 && h.j === 2).q);
  await drag(q, [q[0] + 0.05, q[1] + 0.05], { shot: 'm3.png' });
  l = await L();
  const q2 = await E(() => WM.handles(WM.selL()).find(h => h.k === 'g' && h.i === 2 && h.j === 2).q);
  ok(near(q2, [q[0] + 0.05, q[1] + 0.05], 0.008), 'grid point lands where dropped');
  await p.click('#gridOpts [data-g="8"]');
  await nap(60);
  const q3 = await E(() => WM.handles(WM.selL()).find(h => h.k === 'g' && h.i === 4 && h.j === 4).q);
  ok(near(q3, q2, 0.004), 'more grid points keep the warp');
  await p.click('#gridReset');
  // outline points
  await E(() => {
    const L = WM.selL();
    L.grid = null;
    L.bend = null;
    WM.refresh();
  });
  await p.click('#modes [data-m=points]');
  await nap(80);
  l = await L();
  ok(l.ol && l.ol.pts && l.ol.pts.length === 4, 'outline mode gives 4 points');
  q = await H('m', 0);
  await drag(q, [q[0], q[1] - 0.1], { shot: 'm4.png' });
  l = await L();
  ok(l.ol.pts.length === 5, 'dragging a + adds a point');
  const top = Math.min(...l.p.map(z => z[1]));
  ok(
    Math.abs(top - (q[1] - 0.1)) < 0.01,
    'picture box grows with the outline',
    top.toFixed(3) + ' vs ' + (q[1] - 0.1).toFixed(3),
  );
  q = await H('p', 1);
  let s = await scr(q);
  await p.mouse.click(s[0], s[1], { clickCount: 2 });
  await nap(80);
  l = await L();
  ok(
    l.ol.pts.some(z => z[2] === 1),
    'double click makes a point round',
  );
  s = await scr(await H('p', 1));
  await p.mouse.click(...s);
  await p.keyboard.press('Delete');
  await nap(60);
  l = await L();
  ok(l.ol.pts.length === 4, 'Delete removes only that point');
  // arrows
  const a0 = await L();
  await p.click('#modes [data-m=corners]');
  s = await scr(a0.p[2]);
  await p.mouse.click(...s);
  await p.keyboard.press('ArrowRight');
  await p.keyboard.press('ArrowDown');
  await nap(50);
  l = await L();
  ok(
    Math.abs((l.p[2][0] - a0.p[2][0]) * 1280 - 1) < 0.05 &&
      Math.abs((l.p[2][1] - a0.p[2][1]) * 720 - 1) < 0.05 &&
      near(l.p[0], a0.p[0], 0.0001),
    'arrow keys move the picked corner exactly 1 pixel',
  );
  // snap to another shape
  await E(() => {
    WM.S.layers.length = 0;
    WM.S.layers.push(
      WM.layer(
        [
          [0.1, 0.1],
          [0.4, 0.1],
          [0.4, 0.5],
          [0.1, 0.5],
        ],
        { fx: 'lava' },
      ),
      WM.layer(
        [
          [0.5, 0.55],
          [0.8, 0.55],
          [0.8, 0.9],
          [0.5, 0.9],
        ],
        { fx: 'oil' },
      ),
    );
    WM.pick(WM.S.layers[1].id);
    WM.setMode('corners');
  });
  await nap(80);
  await drag([0.5, 0.55], [0.404, 0.506], { shot: 'm5.png' });
  l = await L(1);
  ok(near(l.p[0], [0.4, 0.5], 0.0002), 'a corner snaps exactly onto the next shape');
  // box: shared corners
  await E(() => {
    WM.S.layers.length = 0;
    WM.add('box');
  });
  await nap(200);
  const b0 = await L(0),
    all0 = await E(() => WM.S.layers.map(l => l.p));
  const shared = await E(() => {
    const c = WM.S.layers[0].p[3];
    return WM.S.layers.flatMap(l => l.p.filter(q => Math.hypot(q[0] - c[0], q[1] - c[1]) < 0.001)).length;
  });
  ok(shared === 3, 'box: three sides share the front corner', shared);
  await E(() => {
    WM.pick(WM.S.layers[0].id);
    WM.refresh();
  });
  const c0 = await E(() => WM.S.layers[0].p[3]);
  await drag(c0, [c0[0] + 0.03, c0[1] + 0.05], { shot: 'm6.png' });
  const sh2 = await E(() => {
    const c = WM.S.layers[0].p[3];
    return [
      c,
      WM.S.layers.flatMap(l => l.p.filter(q => Math.hypot(q[0] - c[0], q[1] - c[1]) < 0.001)).length,
    ];
  });
  ok(sh2[1] === 3 && !near(sh2[0], c0, 0.01), 'all three sides follow the shared corner', sh2[1]);
  // draw an outline by clicking, and by hand
  await E(() => {
    WM.S.layers.length = 0;
    WM.refresh();
  });
  await E(() => (document.getElementById('start').hidden = true));
  await p.click('[data-add=draw]');
  await nap(80);
  for (const q of [
    [0.2, 0.2],
    [0.5, 0.15],
    [0.6, 0.5],
    [0.4, 0.7],
    [0.2, 0.55],
  ]) {
    const s = await scr(q);
    await p.mouse.click(...s);
    await nap(20);
  }
  await p.screenshot({ path: OUT + 'm7.png' });
  await p.click('#toolDone');
  await nap(150);
  l = await L();
  ok(
    l && l.ol && l.ol.pts.length === 5,
    'draw by clicking makes a 5 point outline',
    l && l.ol && l.ol.pts.length,
  );
  await p.click('[data-add=draw]');
  await nap(60);
  {
    let s = await scr([0.8 + 0.12, 0.5]);
    await p.mouse.move(...s);
    await p.mouse.down();
    for (let i = 1; i <= 60; i++) {
      const a = (i / 60) * Math.PI * 2;
      s = await scr([0.8 + 0.12 * Math.cos(a), 0.5 + 0.2 * Math.sin(a)]);
      await p.mouse.move(...s);
    }
    await p.mouse.up();
  }
  await nap(200);
  const n = await E(() => WM.S.layers.length);
  l = await E(() => JSON.parse(JSON.stringify(WM.selL())));
  ok(
    n === 2 && l.ol && l.ol.pts.every(z => z[2]),
    'drawing a circle by hand gives a smooth outline',
    l && l.ol && l.ol.pts.length + ' points',
  );
  await p.click('[data-add=line]');
  await nap(60);
  for (const q of [
    [0.1, 0.9],
    [0.5, 0.85],
    [0.9, 0.9],
  ]) {
    const s = await scr(q);
    await p.mouse.click(...s);
  }
  await p.keyboard.press('Enter');
  await nap(150);
  l = await E(() => JSON.parse(JSON.stringify(WM.selL())));
  ok(l.kind === 'line' && l.p.length === 3, 'light line with 3 points');
  await nap(900);
  await p.screenshot({ path: OUT + 'm8.png' });
});
