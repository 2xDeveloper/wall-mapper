// a video with a silent sound track says so, and nothing else changes
const { test, nap, ok, FILES, OUT } = require('./lib');

test({ port: 8794, limit: 50 }, async ({ p, E }) => {
  const note = () =>
    E(() => {
      const e = document.getElementById('vHush');
      return !!e && !e.hidden && e.offsetParent !== null;
    });
  await p.click('[data-go=wall]');
  await nap(200);
  await (await p.$('#addMedia')).uploadFile(FILES + 'hush.mp4');
  await nap(700);
  await E(() => WM.setTab('vid'));
  await nap(1200);
  ok(!(await note()), 'nothing said in the first second');
  let at = -1;
  const t = Date.now();
  for (let i = 0; i < 40; i++) {
    if (await note()) {
      at = ((Date.now() - t) / 1000 + 1.2).toFixed(1);
      break;
    }
    await nap(200);
  }
  ok(
    at > 0,
    'a silent video gets a note',
    'after about ' + at + ' s: ' + (await E(() => document.getElementById('hint').textContent)),
  );
  await p.screenshot({ path: OUT + 'h_hush.png' });
  await p.click('#vSnd');
  await nap(200);
  ok(!(await note()), 'note goes away with the sound off');
  await p.click('#vSnd');
  await nap(200);
  ok(await note(), 'and comes back with it on');
  await (await p.$('#addMedia')).uploadFile(FILES + 'tone.mp4');
  await nap(6500);
  ok(
    !(await note()) && (await E(() => WM.selL().snd && Math.max(...WM.A.spec) > 60)),
    'a video with sound never gets the note',
  );
  await (await p.$('#addMedia')).uploadFile(FILES + 'room0.jpg');
  await nap(400);
  ok(!(await note()), 'a photo never gets the note');
});
