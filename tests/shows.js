// ready-made shows with words, and words as a thing
const { test, nap, ok, OUT } = require('./lib');

test({ port: 8801, limit: 55 }, async ({ p, E }) => {
  const st = () =>
    E(() =>
      WM.S.layers
        .map(
          l =>
            (l.name || (l.ol && l.ol.t === 'text' ? '"' + l.ol.text + '"' : 'Shape')) +
            ':' +
            (l.src === 'fx' ? l.fx : l.src) +
            (l.solid ? '*' : ''),
        )
        .join(' '),
    );
  await p.click('#start [data-go=shows]').catch(() => p.click('#readyB'));
  await nap(500);
  await p.screenshot({ path: OUT + 'sh_0.png' });
  const n = await E(() => document.querySelectorAll('#showGrid .fx').length);
  ok(n === 19, '19 ready-made shows', n);
  ok(
    await E(() => [...document.querySelectorAll('#showGrid img')].every(i => i.naturalWidth > 0)),
    'every one has a picture',
  );
  await E(() =>
    [...document.querySelectorAll('#showGrid .fx')].find(x => /Your name/.test(x.textContent)).click(),
  );
  await nap(400);
  let s = await st();
  ok(s === 'Whole wall:fire "YOUR NAME":lava*', 'Your name on fire', s);
  ok(await E(() => document.activeElement.id === 'olText'), 'the text box is ready to type in');
  await p.keyboard.type('PARTY');
  await nap(300);
  ok(/PARTY/.test(await st()), 'typing changes the words', await st());
  await nap(6500);
  await p.screenshot({ path: OUT + 'sh_1.png' });
  await E(() => document.activeElement.blur());
  await p.click('#readyB');
  await nap(200);
  await E(() =>
    [...document.querySelectorAll('#showGrid .fx')].find(x => /Merry/.test(x.textContent)).click(),
  );
  await nap(300);
  s = await st();
  ok(s === 'Whole wall:pile "PARTY":cane*', 'the snow show keeps your words', s);
  await E(() => document.activeElement.blur());
  await p.click('#readyB');
  await nap(200);
  await E(() =>
    [...document.querySelectorAll('#showGrid .fx')].find(x => /Candy door/.test(x.textContent)).click(),
  );
  await nap(300);
  s = await st();
  ok(s === 'Whole wall:candy "PARTY":cane*', 'a door show uses your words as the thing', s);
  // with things on the wall already, the words go beside them and not across them
  const place = async (objs, how) =>
    E(
      ({ objs, how }) => {
        WM.S.layers.length = 0;
        WM.pick(null);
        WM.refresh();
        for (const o of objs) WM.addObj(o, true);
        if (how === 'show') WM.makeShow(2);
        else document.querySelector('[data-add=words]').click();
        const bb = L => {
            const x = L.p.map(p => p[0]),
              y = L.p.map(p => p[1]);
            return [Math.min(...x), Math.min(...y), Math.max(...x), Math.max(...y)];
          },
          T = bb(WM.S.layers.find(l => l.ol && l.ol.t === 'text')),
          O = WM.S.layers.filter(l => l.solid && l.src === 'black').map(bb);
        return {
          T: T.map(v => +v.toFixed(3)),
          cross: O.some(o => T[0] < o[2] && T[2] > o[0] && T[1] < o[3] && T[3] > o[1]),
          inside: T.every(v => v >= 0 && v <= 1),
          w: +(T[2] - T[0]).toFixed(2),
          n: O.length,
        };
      },
      { objs, how },
    );
  for (const [objs, how] of [
    [[], 'show'],
    [['Door'], 'show'],
    [['Door'], 'button'],
    [['Door', 'Window'], 'show'],
    [['Door', 'Speaker or TV', 'Window'], 'show'],
    [['Door', 'Door'], 'button'],
    [['Speaker or TV'], 'show'],
  ]) {
    const r = await place(objs, how);
    await nap((objs.length === 1 && how === 'show') || objs.length === 3 ? 3500 : 250);
    if (how === 'show')
      await p.screenshot({ path: OUT + 'sh_p' + objs.length + objs.join('').replace(/ /g, '') + '.png' });
    ok(
      !r.cross && r.inside && r.n === objs.length && r.w > 0.25,
      (how === 'show' ? 'name on fire' : 'Words button') + ' with ' + (objs.join(' + ') || 'an empty wall'),
      r.T.join(' ') + ' width ' + r.w,
    );
  }
  await E(() => {
    WM.S.layers.length = 0;
    WM.pick(null);
    WM.makeShow(3);
  });
  await nap(200);
  // turn the reaction off again
  await E(() => {
    WM.pick(WM.S.layers[1].id);
    WM.setTab('shp');
    WM.refresh();
  });
  await nap(100);
  await p.click('#solidT');
  await nap(100);
  ok(!/\*/.test(await st()), 'the switch turns it off', await st());
  // every font, odd text and very long text: none of it may cause an error in the page
  for (const [t, f] of [
    ['A', 'tall'],
    ['i', 'fancy'],
    ['...', 'old'],
    ['Happy New Year 2027!!', 'hand'],
    ['ÑÖé & 8%', 'type'],
    ['WWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWW', 'block'],
    ['\u{1F600} hi', 'block'],
    [' ', 'block'],
    ['', 'block'],
  ])
    await E(
      (t, f) => {
        const L = WM.S.layers[1];
        L.solid = true;
        L.ol = { t: 'text', text: t, font: f };
        L.bd = { st: 'neon', c: '#7fd6ff', w: 1, sp: 1 };
        WM.refresh();
      },
      t,
      f,
    ).then(() => nap(260));
});
