// what a tap changes when a door is picked
const { test, nap, ok, OUT } = require('./lib');

test({ port: 8797, limit: 55 }, async ({ p, E }) => {
  const st = () =>
      E(() => ({
        l: WM.S.layers
          .map(
            l =>
              (l.name || 'Shape') +
              ':' +
              (l.src === 'fx' ? l.fx : l.src) +
              (l.solid ? '*' : '') +
              (l.pal ? '/' + l.pal : ''),
          )
          .join(' '),
        sel: (WM.selL() || {}).name,
        hint: document.getElementById('hint').textContent,
      })),
    tap = async id => {
      await E(id => document.querySelector('#fxGrid [data-fx=' + id + ']').click(), id);
      await nap(120);
    },
    undo = async () => {
      await E(() => document.getElementById('undoB').click());
      await nap(120);
    },
    door = () =>
      E(() => {
        WM.pick(WM.S.layers.find(l => l.solid).id);
        WM.refresh();
      });
  await p.click('#start [data-go]:nth-of-type(2)');
  await nap(400);
  let s = await st();
  ok(
    s.l === 'Whole wall:candy Door:black*' && s.sel === 'Door',
    'Around my door: candy on the wall, the door picked',
    s.l,
  );
  const t0 = Date.now(),
    cnt = [];
  for (const t of [2000, 4000, 7000]) {
    await nap(Math.max(0, t - (Date.now() - t0)));
    const shot = await p.screenshot({
      path: OUT + 'a_c' + t / 1000 + '.png',
      clip: { x: 256, y: 240, width: 860, height: 500 },
    });
  }
  await tap('fire');
  s = await st();
  ok(
    s.l === 'Whole wall:fire Door:black*' && s.sel === 'Whole wall',
    'Real fire with the door picked goes on the wall, the door stays black',
    s.hint,
  );
  await nap(4500);
  await p.screenshot({ path: OUT + 'a_fire.png' });
  await undo();
  s = await st();
  ok(s.l === 'Whole wall:candy Door:black*', 'one undo brings the candy back', s.l);
  await door();
  await E(() => document.querySelector('#pals [data-p=ice]').click());
  await nap(100);
  s = await st();
  ok(s.l === 'Whole wall:candy/ice Door:black*', 'a color with the door picked changes the wall', s.l);
  await door();
  await tap('galaxy');
  s = await st();
  ok(
    s.l === 'Whole wall:candy/ice Door:galaxy*' && s.sel === 'Door',
    'Galaxy goes in the door, like before',
    s.l,
  );
  await tap('ivy');
  s = await st();
  ok(s.l === 'Whole wall:ivy Door:galaxy*', 'then Ivy grows on the wall, the door keeps its galaxy', s.l);
  await door();
  await E(() => document.querySelector('#pals [data-p=fire]').click());
  await nap(100);
  s = await st();
  ok(
    s.l === 'Whole wall:ivy Door:galaxy*/fire',
    'a color on a door with its own picture changes the door',
    s.l,
  );
  await E(() => {
    WM.S.layers.length = 0;
    WM.pick(null);
    WM.refresh();
  });
  await p.click('#adds [data-add=Window]');
  await nap(200);
  await tap('smoke');
  s = await st();
  ok(s.l === 'Whole wall:smoke Window:black*', 'only a window there: the wall gets made for it', s.hint);
  await undo();
  s = await st();
  ok(s.l === 'Window:black*', 'one undo takes it away', s.l);
  await E(() => {
    WM.S.layers.length = 0;
    WM.pick(null);
    WM.refresh();
  });
  await tap('lava');
  s = await st();
  ok(s.l === 'Whole wall:lava', 'nothing there: a wall gets made', s.hint);
  await undo();
  s = await st();
  ok(s.l === '', 'one undo', s.l);
  await p.click('#adds [data-add=walls]');
  await nap(200);
  await p.click('#adds [data-add=Door]');
  await nap(200);
  const w = await E(() => {
    const L = WM.selL();
    L.p = [
      [0.15, 0.4],
      [0.3, 0.4],
      [0.3, 0.9],
      [0.15, 0.9],
    ];
    WM.refresh();
    return WM.S.layers.map(l => l.name);
  });
  await tap('sparks');
  s = await st();
  ok(
    (s.l.match(/:sparks/g) || []).length === 1 && /black\*/.test(s.l),
    'in a corner: the wall the door is on',
    s.l,
  );
  await E(() => {
    WM.S.layers.length = 0;
    WM.pick(null);
    WM.refresh();
  });
  await p.click('#adds [data-add=shape]');
  await nap(150);
  await tap('fire');
  s = await st();
  ok(/:fire$/.test(s.l) && !/Whole/.test(s.l), 'a normal shape still gets the fire itself', s.hint);
});
