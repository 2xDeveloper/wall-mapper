// projector window, videos and sound, scenes, saved walls, undo, recording
const { test, nap, ok, FILES, OUT } = require('./lib');
const fs = require('fs');

test({ port: 8783, limit: 85 }, async ({ b, p, E, watch }) => {
  await p.click('[data-go=wall]');
  await nap(400);
  const wait = new Promise(r => b.once('targetcreated', r));
  await p.click('#openOut');
  const t = await wait,
    w = await t.page();
  watch(w);
  await w.setViewport({ width: 1280, height: 720 });
  await nap(1800);
  ok(
    await E(
      () =>
        document.getElementById('openOut').hidden &&
        /1280/.test(document.getElementById('outStat').textContent),
    ),
    'projector window opens',
    await E(() => document.getElementById('outStat').textContent),
  );
  await w.screenshot({ path: OUT + 'w1.png' });
  // click on the box in the projector window hides it
  await w.evaluate(() => {
    const d = [...document.querySelectorAll('div')].find(
      x => /Drag this window/.test(x.textContent) && x.style.cursor === 'pointer',
    );
    if (d) {
      d.click();
    }
  });
  await nap(300);
  ok(
    await w.evaluate(() => !/Drag this window/.test(document.body.textContent)),
    'its message goes away on click',
  );
  // video with sound
  let f = await p.$('#addMedia');
  await f.uploadFile(FILES + 'tone.mp4');
  await nap(1800);
  const snd = await E(() => {
    const L = WM.selL(),
      M = WM.MEDIA.get(L.media);
    return {
      src: L.src,
      snd: L.snd,
      muted: M.el.muted,
      paused: M.el.paused,
      t: M.el.currentTime,
      ctx: WM.A.ctx && WM.A.ctx.state,
      lv: Math.max(...WM.A.spec),
      live: WM.A.live,
      gain: M.gain && M.gain.gain.value,
      asp: ((L.p[1][0] - L.p[0][0]) * 1280) / ((L.p[2][1] - L.p[1][1]) * 720),
    };
  });
  ok(
    snd.src === 'media' && snd.snd && !snd.muted && !snd.paused && snd.ctx === 'running',
    'a new video plays with sound on',
    JSON.stringify(snd),
  );
  ok(snd.lv > 60, 'sound really comes out (level ' + snd.lv.toFixed(0) + ')');
  ok(Math.abs(snd.asp - 16 / 9) < 0.02, 'its shape matches the video, not stretched', snd.asp.toFixed(3));
  await w.screenshot({ path: OUT + 'w2.png' });
  // second video: sound moves to it, first goes quiet
  f = await p.$('#addMedia');
  await f.uploadFile(FILES + 'mute.mp4');
  await nap(2300);
  const two = await E(() =>
    WM.S.layers
      .filter(l => l.src === 'media')
      .map(l => [l.snd, WM.MEDIA.get(l.media).gain ? WM.MEDIA.get(l.media).gain.gain.value.toFixed(2) : '-']),
  );
  ok(two[0][0] === false && two[1][0] === true, 'only one video has sound at a time', JSON.stringify(two));
  // sound button
  await E(() => {
    const L = WM.S.layers.find(l => l.src === 'media');
    WM.pick(L.id);
    WM.refresh();
  });
  await p.click('#tabs [data-t=vid]');
  await nap(200);
  await p.click('#vSnd');
  await nap(700);
  ok(
    await E(() => {
      const L = WM.selL();
      return L.snd && WM.MEDIA.get(L.media).gain.gain.value > 0.6;
    }),
    'sound button turns it on',
  );
  await p.screenshot({ path: OUT + 't_vid.png' });
  await p.$eval('input[data-k=vol]', e => {
    e.value = 0.2;
    e.dispatchEvent(new Event('input', { bubbles: true }));
  });
  await nap(900);
  ok(
    await E(() => Math.abs(WM.MEDIA.get(WM.selL().media).gain.gain.value - 0.2) < 0.05),
    'volume slider works',
  );
  // picture mode: drag inside
  await p.click('#modes [data-m=pic]');
  const bx = await E(() => {
    const r = document.getElementById('pv').getBoundingClientRect(),
      s = WM.toS([0.5, 0.45]);
    return [s[0] + r.left, s[1] + r.top];
  });
  await p.mouse.move(...bx);
  await p.mouse.down();
  await p.mouse.move(bx[0] + 40, bx[1] + 20, { steps: 5 });
  await p.mouse.up();
  ok(
    await E(() => Math.abs(WM.selL().px) > 0.01),
    'video slides inside its shape',
    await E(() => WM.selL().px.toFixed(3)),
  );
  await p.mouse.wheel({ deltaY: -240 });
  await nap(100);
  ok(await E(() => WM.selL().zoom > 1.2), 'scroll zooms the video', await E(() => WM.selL().zoom.toFixed(2)));
  // scenes
  await p.click('#scAdd');
  await nap(200);
  await E(() => {
    WM.pick(WM.S.layers[0].id);
    WM.applyFx('galaxy');
  });
  await nap(1200);
  const s2 = await E(() => [WM.S.scenes.length, WM.S.layers[0].fx]);
  await p.click('#scenes .sc');
  await nap(300);
  const mid = await E(() => WM.RT.get(WM.S.layers[0].id).mix);
  await nap(1500);
  const s1 = await E(() => WM.S.layers[0].fx);
  ok(
    s2[0] === 2 && s2[1] === 'galaxy' && s1 !== 'galaxy',
    'scenes remember their own look',
    s1 + ' / ' + s2[1],
  );
  ok(mid < 1, 'looks fade into each other', mid.toFixed(2));
  await E(() => {
    WM.S.layers[0].p[0] = [0.1, 0.1];
    WM.save();
  });
  await p.evaluate(() => [...document.querySelectorAll('#scenes .sc')][1].click());
  await nap(1600);
  ok(
    await E(() => WM.S.layers[0].p[0][0] === 0.1 && WM.S.layers[0].fx === 'galaxy'),
    'mapping stays the same in every scene',
  );
  ok(await E(() => WM.S.scenes.every(s => s.th && s.th.length > 500)), 'scene buttons have pictures');
  await p.screenshot({ path: OUT + 't_scene.png' });
  // show time hides outlines, blackout really is black
  const px = async () => {
    const s = await w.screenshot({ encoding: 'base64' });
    return await E(async s => {
      const i = new Image();
      i.src = 'data:image/png;base64,' + s;
      await i.decode();
      const c = document.createElement('canvas');
      c.width = 128;
      c.height = 72;
      const g = c.getContext('2d');
      g.drawImage(i, 0, 0, 128, 72);
      const d = g.getImageData(0, 0, 128, 72).data;
      let m = 0;
      for (let k = 0; k < d.length; k += 4) m = Math.max(m, d[k], d[k + 1], d[k + 2]);
      return m;
    }, s);
  };
  await p.click('#showB');
  await nap(300);
  await w.screenshot({ path: OUT + 'w3.png' });
  await p.click('#blkB');
  await nap(1000);
  const bk = await px();
  ok(bk < 4, 'blackout makes the wall fully black', bk);
  await p.click('#blkB');
  await nap(900);
  ok((await px()) > 60, 'and it comes back');
  await p.click('#showB');
  // saved walls
  await p.click('#projBtn');
  await nap(100);
  await p.type('#menu input', ' night');
  await E(() => {
    const i = document.querySelector('#menu input');
    i.value = 'Night wall';
  });
  await p.click('#menu .pri');
  await nap(150);
  await p.click('#projBtn');
  await nap(100);
  await p.screenshot({ path: OUT + 't_menu.png' });
  await E(() =>
    [...document.querySelectorAll('#menu>button')].find(b => /New empty/.test(b.textContent)).click(),
  );
  await nap(300);
  ok(await E(() => WM.S.layers.length === 0), 'new empty wall');
  await p.click('#projBtn');
  await nap(80);
  await E(() =>
    [...document.querySelectorAll('#menu .sv button')].find(b => /Night wall/.test(b.textContent)).click(),
  );
  await nap(400);
  ok(
    await E(() => WM.S.layers.length === 3 && WM.S.scenes.length === 2 && WM.S.name === 'Night wall'),
    'saved wall opens with its scenes',
  );
  // record
  await p
    ._client()
    .send('Browser.setDownloadBehavior', { behavior: 'allow', downloadPath: OUT })
    .catch(() => {});
  await p.click('#tabs [data-t=show]');
  await nap(100);
  await p.click('#recBtn');
  await nap(2600);
  ok(await E(() => !document.getElementById('recDot').hidden), 'recording is on');
  await p.click('#recBtn');
  await nap(1500);
  const rec = fs
    .readdirSync(OUT)
    .filter(f => /My wall show/.test(f))
    .map(f => [f, fs.statSync(OUT + f).size]);
  ok(rec.length && rec[0][1] > 50000, 'recording saved as a video', JSON.stringify(rec));
  // reload: everything comes back and the projector window reconnects
  await p.reload({ waitUntil: 'load' });
  await nap(2600);
  const re = await E(() => ({
    n: WM.S.layers.length,
    out: document.getElementById('openOut').hidden,
    name: WM.S.name,
  }));
  ok(re.n === 3 && re.name === 'Night wall', 'after a reload the wall is still there');
  ok(re.out, 'and the projector window reconnects by itself');
  await nap(600);
  ok((await px()) > 60, 'with a picture on it');
});
