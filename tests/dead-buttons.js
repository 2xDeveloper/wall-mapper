// every tab with a black door picked: is there anything that does nothing?
const { test, nap, ok, OUT } = require('./lib');

test({ port: 8798, limit: 50 }, async ({ p, E }) => {
  await p.click('#start [data-go]:nth-of-type(2)');
  await nap(500);
  for (const t of ['vid', 'adj', 'shp', 'show']) {
    await E(t => WM.setTab(t), t);
    await nap(250);
    await p.screenshot({ path: OUT + 'd_' + t + '.png', clip: { x: 1112, y: 56, width: 328, height: 844 } });
  }
  await E(() => {
    WM.setTab('adj');
    const P = [...document.querySelectorAll('.pane')].find(x => !x.hidden);
    let q = P;
    while (q && q.scrollHeight <= q.clientHeight + 2) q = q.parentElement;
    if (q) q.scrollTop = 9999;
  });
  await nap(200);
  await p.screenshot({ path: OUT + 'd_adj2.png', clip: { x: 1112, y: 56, width: 328, height: 844 } });
  const see = () =>
    E(() => {
      const v = e => e && e.offsetParent !== null;
      return {
        note: v(document.getElementById('adjBare'))
          ? document.getElementById('bareTx').textContent +
            ' [' +
            document.getElementById('bareB').textContent +
            ']'
          : '',
        bri: v(document.querySelector('[data-k=bri]')),
        op: v(document.querySelector('[data-k=op]')),
        soft: v(document.querySelector('[data-k=soft]')),
        beat: v(document.getElementById('beatL')),
        filts: v(document.getElementById('filts')),
        sel: WM.selL().name || WM.selL().kind,
        tab: [...document.querySelectorAll('.pane')].find(x => !x.hidden).id,
      };
    });
  let s = await see();
  ok(
    /stays black/.test(s.note) &&
      /Change the wall/.test(s.note) &&
      !s.bri &&
      !s.filts &&
      !s.beat &&
      s.op &&
      s.soft,
    'a black door: one line, one button, only what works',
    JSON.stringify(s),
  );
  await p.click('#bareB');
  await nap(150);
  s = await see();
  ok(
    s.sel === 'Whole wall' && s.bri && s.filts && s.beat && !s.note,
    'the button goes to the wall and its settings',
    JSON.stringify(s),
  );
  await E(() => {
    const L = WM.S.layers.find(l => l.solid);
    WM.pick(L.id);
    L.bd = { st: 'neon', c: '#7fd6ff', w: 1, sp: 1 };
    WM.refresh();
  });
  s = await see();
  ok(s.beat, 'a door with an edge light can still move with the music');
  await E(() => {
    WM.S.layers = WM.S.layers.filter(l => l.solid);
    WM.pick(WM.S.layers[0].id);
    WM.refresh();
  });
  s = await see();
  ok(/Light up the wall/.test(s.note), 'no wall yet: the button makes one', s.note);
  await p.click('#bareB');
  await nap(200);
  s = await see();
  ok(s.sel === 'Whole wall' && s.tab === 'p-fx', 'and opens the effects', JSON.stringify(s));
  await E(() => {
    const L = WM.S.layers[0];
    WM.S.layers.push({
      ...JSON.parse(JSON.stringify(L)),
      id: 'ln1',
      kind: 'line',
      name: '',
      src: 'none',
      solid: false,
      p: [
        [0.2, 0.2],
        [0.7, 0.3],
      ],
      bd: { st: 'comet', c: '#7fd6ff', w: 1, sp: 1 },
    });
    WM.pick('ln1');
    WM.setTab('adj');
    WM.refresh();
  });
  await nap(150);
  s = await see();
  ok(
    /light line/.test(s.note) && !s.bri && !s.soft && s.op,
    'a light line: points to Shape',
    JSON.stringify(s),
  );
  await p.click('#bareB');
  await nap(100);
  s = await see();
  ok(s.tab === 'p-shp', 'and opens it');
});
