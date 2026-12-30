// which shape a new video or photo goes into
const { test, nap, ok, FILES, OUT } = require('./lib');

test({ port: 8795, limit: 50 }, async ({ p, E }) => {
  const st = () =>
      E(() => {
        const r = document.getElementById('vidTo'),
          b = [...r.querySelectorAll('button')].find(x => x.getAttribute('aria-pressed') === 'true');
        return {
          row: !r.hidden && r.offsetParent !== null,
          to: b && b.dataset.vt,
          n: WM.S.layers.length,
          sel: WM.selL() && [WM.selL().src, (WM.MEDIA.get(WM.selL().media) || {}).name].join(':'),
          hint: document.getElementById('hint').textContent,
        };
      }),
    up = async (...f) => {
      await (await p.$('#upMedia')).uploadFile(...f.map(x => FILES + x));
      await nap(900);
    };
  await p.click('#start [data-go=wall]');
  await nap(200);
  await p.click('#adds [data-add=shape]');
  await nap(200);
  const looks = () =>
    E(() =>
      WM.S.layers
        .filter(l => l.src === 'fx')
        .map(l => l.fx)
        .join(),
    );
  ok((await looks()) === 'lava,oil', 'a new shape on a lava wall gets a look you can see', await looks());
  await p.click('#adds [data-add=shape]');
  await nap(150);
  ok((await looks()) === 'lava,oil,oil', 'the next one matches the last one', await looks());
  await E(() => WM.S.layers.pop() && WM.pick(WM.S.layers[1].id));
  await E(() => WM.setTab('vid'));
  await nap(200);
  let s = await st();
  ok(
    s.row && s.to === 'this' && s.n === 2,
    'a shape with an effect: the video goes in it',
    JSON.stringify(s),
  );
  await p.screenshot({ path: OUT + 'v_to.png' });
  await up('mute.mp4');
  s = await st();
  ok(s.n === 2 && s.sel === 'media:mute.mp4', 'uploaded into the picked shape', s.hint);
  ok(s.to === 'new', 'now it says a new shape');
  await up('tone.mp4');
  s = await st();
  ok(s.n === 3 && s.sel === 'media:tone.mp4', 'the next video gets its own shape, the first one stays');
  await p.click('[data-vt=this]');
  s = await st();
  ok(s.to === 'this', 'tap This shape');
  await up('hush.mp4');
  s = await st();
  ok(s.n === 3 && s.sel === 'media:hush.mp4', 'then it swaps', s.hint);
  await p.keyboard.down('Control');
  await p.mouse.click(700, 820);
  await p.keyboard.press('z');
  await p.keyboard.up('Control');
  await nap(300);
  ok(
    await E(() => WM.S.layers.some(l => (WM.MEDIA.get(l.media) || {}).name === 'tone.mp4')),
    'undo brings the old one back',
  );
  await p.click('#adds [data-add=Door]');
  await nap(250);
  await E(() => WM.setTab('vid'));
  await nap(150);
  s = await st();
  ok(!s.row, 'a door: nothing to choose, it stays black');
  const n0 = s.n;
  await up('room0.jpg');
  s = await st();
  ok(
    s.n === n0 + 1 && (await E(() => WM.S.layers.some(l => l.solid && l.src === 'black'))),
    'so the photo gets its own shape',
  );
  await E(() => {
    WM.pick(WM.S.layers[0].id);
    WM.refresh();
  });
  await nap(150);
  const n1 = (await st()).n;
  await up('mute.mp4', 'tone.mp4');
  s = await st();
  ok(s.n === n1 + 1, 'two files at once: one in the shape, one new', s.sel);
  await E(() => {
    WM.pick(null);
    WM.refresh();
  });
  await nap(150);
  s = await st();
  ok(!s.row, 'nothing picked: no choice to make');
  // the library follows the same switch
  const lib = async n => {
    await E(n => {
      WM.refresh();
      [...document.querySelectorAll('#lib .it')]
        .find(x => x.textContent.includes(n))
        .querySelector('.pk')
        .click();
    }, n);
    await nap(250);
  };
  await E(() => {
    WM.S.layers.length = 0;
    WM.pick(null);
    WM.refresh();
  });
  await p.click('#adds [data-add=shape]');
  await nap(150);
  await E(() => WM.setTab('vid'));
  await nap(150);
  await lib('mute.mp4');
  s = await st();
  ok(
    s.n === 1 && s.sel === 'media:mute.mp4' && s.to === 'this',
    'library: tap a video and it goes in the shape',
  );
  await lib('tone.mp4');
  s = await st();
  ok(s.n === 1 && s.sel === 'media:tone.mp4', 'library: tap another one and it swaps');
  await p.click('[data-vt=new]');
  await lib('hush.mp4');
  s = await st();
  ok(s.n === 2 && s.sel === 'media:hush.mp4', 'library: A new shape adds one', s.hint);
  await E(() => {
    WM.pick(null);
    WM.refresh();
  });
  await lib('mute.mp4');
  s = await st();
  ok(s.n === 3, 'library: nothing picked adds one');
});
