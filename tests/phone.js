// computer + projector window + phone: the phone page is opened over the real network address
const { test, nap, ok, FILES, OUT } = require('./lib');
const http = require('http');
const os = require('os');

const PORT = 8785,
  network = Object.values(os.networkInterfaces())
    .flat()
    .find(a => a.family === 'IPv4' && !a.internal && /^(10|192\.168|172)\./.test(a.address));
if (!network) {
  console.log('skipped, this computer is not on a home network');
  process.exit(0);
}
const IP = network.address;
const get = (host, path, headers = {}) =>
  new Promise((res, rej) =>
    http
      .get({ host, port: PORT, path, headers }, r => {
        let b = Buffer.alloc(0);
        r.on('data', d => (b = Buffer.concat([b, d])));
        r.on('end', () => res({ s: r.statusCode, h: r.headers, b }));
      })
      .on('error', rej),
  );
test({ port: PORT, limit: 88, later: true }, async ({ b, p: pc, errs, watch, open, server }) => {
  const CODE = server.code();
  ok((await get(IP, '/')).s === 403, 'phone address without the code is refused');
  ok((await get(IP, '/state')).s === 403, 'wall data without the code is refused');
  ok((await get(IP, '/?k=wrongwrong')).s === 403, 'a wrong code is refused');
  ok((await get(IP, '/?k=' + CODE)).s === 200, 'the right code opens');
  ok(
    (await get('127.0.0.1', '/fetch?url=https://x.com', { 'Sec-Fetch-Site': 'cross-site' })).s === 403,
    'other websites cannot use the server',
  );
  ok(
    (await get('127.0.0.1', '/state', { Host: 'evil.com:' + PORT })).s === 403,
    'a fake host name is refused',
  );
  await open(900);
  const M = (f, ...a) => pc.evaluate(f, ...a);
  const tw = new Promise(r => b.once('targetcreated', r));
  await pc.click('#readyB');
  await nap(200);
  await pc.click('#showGrid [data-i="0"]');
  await nap(300);
  await pc.click('#openOut');
  const w = await (await tw).page();
  watch(w);
  await nap(900);
  const ctx = await b.createBrowserContext(),
    ph = await ctx.newPage();
  watch(ph);
  await ph.setViewport({ width: 390, height: 844, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
  await ph.setUserAgent(
    'Mozilla/5.0 (iPhone; CPU iPhone OS 18_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.1 Mobile/15E148 Safari/604.1',
  );
  await ph.goto(`http://${IP}:${PORT}/?k=${CODE}`, { waitUntil: 'load' });
  await nap(2200);
  const P = (f, ...a) => ph.evaluate(f, ...a),
    lay = () => JSON.stringify(WM.S.layers.map(l => [l.name, l.src, l.fx, l.p]));
  ok(
    (await M(lay)) === (await P(lay)),
    'phone shows the same wall',
    await P(() => WM.S.layers.map(l => l.name + ' ' + (l.fx || '')).join(', ')),
  );
  ok(
    /Live on the wall/.test(await P(() => document.getElementById('outStat').textContent)),
    'phone says it is live on the wall',
  );
  ok(await P(() => document.body.classList.contains('small')), 'phone layout');
  await ph.screenshot({ path: OUT + 'ph1.png' });
  // no sideways scrolling, buttons big enough
  ok(await P(() => document.documentElement.scrollWidth <= 390), 'nothing sticks out sideways');
  const tapSel = async s => {
    const h = await ph.$(s);
    if (!h) throw Error('no ' + s);
    await h.tap();
    await nap(220);
  };
  // drag a door corner with a finger
  const door = await P(() => {
    const L = WM.S.layers.find(l => /^Door/.test(l.name));
    WM.pick(L.id);
    WM.setMode('corners', true);
    WM.refresh();
    const r = document.getElementById('pv').getBoundingClientRect(),
      s = WM.toS(L.p[0]);
    return [s[0] + r.left, s[1] + r.top, L.p[0][0], L.p[0][1], r.width];
  });
  await ph.touchscreen.touchStart(door[0], door[1]);
  for (let i = 1; i <= 8; i++) {
    await ph.touchscreen.touchMove(door[0] - i * 5, door[1] + i * 3);
    await nap(16);
  }
  const during = await P(() => !!WM.drag);
  await ph.touchscreen.touchEnd();
  await nap(700);
  const d1 = await P(() => WM.S.layers.find(l => /^Door/.test(l.name)).p[0]),
    d2 = await M(() => WM.S.layers.find(l => /^Door/.test(l.name)).p[0]);
  ok(
    during && d1[0] < door[2] - 0.05,
    'finger drags the door corner',
    door.slice(2, 4).map(v => v.toFixed(3)) + ' to ' + d1.map(v => v.toFixed(3)),
  );
  ok(d1[0] === d2[0] && d1[1] === d2[1], 'and it moves on the computer');
  // arrow pad
  const n0 = await P(() => WM.S.layers.find(l => /^Door/.test(l.name)).p[0][0]);
  await tapSel('#nudge [data-n="1,0"]');
  await nap(500);
  const n1 = await P(() => WM.S.layers.find(l => /^Door/.test(l.name)).p[0][0]),
    nm = await M(() => WM.S.layers.find(l => /^Door/.test(l.name)).p[0][0]);
  ok(
    n1 > n0 && nm === n1,
    'arrow pad moves it a tiny bit, the computer follows',
    ((n1 - n0) * 1280).toFixed(2) + ' px of 1280',
  );
  // add from the phone
  await tapSel('#tabs [data-t=ly]');
  await ph.screenshot({ path: OUT + 'ph2.png' });
  await tapSel('#adds [data-add="Window"]');
  await nap(600);
  ok(
    await M(() => WM.S.layers.some(l => /^Window/.test(l.name))),
    'Window added on the phone shows on the computer',
  );
  // effect from the phone on the whole wall
  await P(() => {
    WM.pick(WM.S.layers[0].id);
    WM.refresh();
    WM.setTab('fx');
  });
  await nap(200);
  await ph.screenshot({ path: OUT + 'ph3.png' });
  await P(() => document.querySelector('#fxGrid [data-fx=snow],#fxGrid [data-fx=pile]').click());
  await nap(700);
  ok(
    (await M(() => WM.S.layers[0].fx)) === (await P(() => WM.S.layers[0].fx)) &&
      (await M(() => WM.S.layers[0].fx)) !== 'candy',
    'effect picked on the phone plays on the computer',
    await M(() => WM.S.layers[0].fx),
  );
  // slider from the phone
  await tapSel('#tabs [data-t=adj]');
  await P(() => {
    const e = document.querySelector('#p-adj input[data-k=bri]');
    e.value = 1.7;
    e.dispatchEvent(new Event('input', { bubbles: true }));
    e.dispatchEvent(new Event('change', { bubbles: true }));
  });
  await nap(600);
  ok(Math.abs((await M(() => WM.S.layers[0].bri)) - 1.7) < 0.01, 'slider on the phone works on the computer');
  await ph.screenshot({ path: OUT + 'ph4.png' });
  // computer to phone
  await M(() => {
    WM.add('shape');
  });
  await nap(700);
  ok(
    (await P(() => WM.S.layers.length)) === (await M(() => WM.S.layers.length)),
    'a shape added on the computer shows on the phone',
  );
  // upload a video from the phone
  await tapSel('#tabs [data-t=vid]');
  const up = await ph.$('#upMedia');
  await up.uploadFile(FILES + 'tone.mp4');
  await pc
    .waitForFunction(
      () => {
        const L = WM.S.layers.find(l => l.src === 'media'),
          m = L && WM.MEDIA.get(L.media);
        return m && m.el.currentTime > 0.3;
      },
      { timeout: 9000 },
    )
    .catch(() => {});
  const v = await M(() => {
    const L = WM.S.layers.find(l => l.src === 'media');
    if (!L) return null;
    const m = WM.MEDIA.get(L.media);
    return m
      ? { t: m.el.currentTime, snd: L.snd, name: m.name, src: m.src.slice(0, 40), need: WM.A.need }
      : 'no file';
  });
  ok(v && v.t > 0.2, 'a video sent from the phone plays on the computer', JSON.stringify(v));
  await ph.screenshot({ path: OUT + 'ph5.png' });
  ok(
    await P(() =>
      [...WM.MEDIA.values()].every(m => !m.el || m.type !== 'video' || m.el.muted || m.el.paused),
    ),
    'phone stays quiet',
  );
  // show and shape tabs
  await tapSel('#tabs [data-t=shp]');
  await ph.screenshot({ path: OUT + 'ph6.png' });
  await tapSel('#tabs [data-t=show]');
  await ph.screenshot({ path: OUT + 'ph7.png' });
  await tapSel('#blkB');
  await nap(900);
  ok(await M(() => WM.S.blackout), 'Blackout on the phone blacks out the wall');
  await tapSel('#blkB');
  await nap(500);
  await tapSel('#ready2');
  await nap(300);
  await ph.screenshot({ path: OUT + 'ph8.png' });
  await P(() => document.querySelector('#shows [data-x]').click());
  // wall photo from the phone
  await P(() => document.getElementById('photoB').click());
  await nap(200);
  await ph.screenshot({ path: OUT + 'ph9.png' });
  await tapSel('#phWhite');
  await nap(600);
  ok(await M(() => WM.S.photoShot), 'phone turns the wall white for the photo');
  const pf = await ph.$('#phFile');
  await pf.uploadFile(FILES + 'room0.jpg');
  await ph.waitForFunction(() => !document.getElementById('ph2').hidden, { timeout: 12000 });
  await nap(300);
  await ph.screenshot({ path: OUT + 'ph10.png' });
  await tapSel('#phOk');
  await pc.waitForFunction(() => !!WM.photoCv(), { timeout: 6000 }).catch(() => {});
  await nap(200);
  ok(
    await M(() => !!WM.photoCv() && !WM.S.photoShot),
    'the photo shows up behind the shapes on the computer too',
  );
  await P(() => {
    document.getElementById('phWand').click();
  });
  await nap(300);
  const cnt = await P(() => WM.S.layers.length),
    s = await P(() => {
      const r = document.getElementById('pv').getBoundingClientRect(),
        q = WM.toS([1060 / 1280, 560 / 720]);
      return [q[0] + r.left, q[1] + r.top];
    });
  await ph.touchscreen.tap(s[0], s[1]);
  await nap(900);
  ok(
    (await M(() => WM.S.layers.length)) === cnt + 1,
    'tap a thing in the photo on the phone, the computer gets its outline',
  );
  await ph.screenshot({ path: OUT + 'ph11.png' });
  await w.screenshot({ path: OUT + 'ph_wall.png' });
  await pc.screenshot({ path: OUT + 'ph_computer.png' });
});
