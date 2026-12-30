// everything else: keys, filters, words, edge lights, song, microphone, camera, auto-play, copy and paste, lock, small windows
const { test, nap, ok, FILES, OUT } = require('./lib');

test({ port: 8788, limit: 80 }, async ({ p, E }) => {
  const L = k =>
      E(k => {
        const l = WM.selL();
        return k ? l && l[k] : l;
      }, k),
    chip = (id, sel) => E((id, sel) => document.querySelector('#' + id + ' ' + sel).click(), id, sel);
  // words typed by hand
  await p.click('[data-go=wall]');
  await nap(200);
  await p.click('#adds [data-add=words]');
  await nap(250);
  await p.keyboard.type('Happy birthday');
  await nap(250);
  let o = await L('ol');
  ok(o.text === 'Happy birthday', 'typing right after Words changes the words', o.text);
  ok(await E(() => WM.S.layers.indexOf(WM.selL()) === WM.S.layers.length - 1), 'new words go on top');
  await chip('fonts', '[data-fo=fancy]');
  ok((await L('ol')).font === 'fancy', 'font button');
  // edge light with own color, thickness
  await chip('bords', '[data-bd=neon]');
  await nap(100);
  ok((await L('bd')).st === 'neon', 'edge light button');
  await E(() => {
    const i = document.getElementById('bdOwn');
    i.value = '#ff8800';
    i.dispatchEvent(new Event('input', { bubbles: true }));
  });
  ok((await L('bd')).c === '#ff8800', 'edge light any color');
  await chip('bords', '[data-bd=""]');
  ok(!(await L('bd')), 'edge light off');
  // filters on and off, reset
  await p.click('#tabs [data-t=adj]');
  await chip('filts', '[data-fl=kal]');
  await chip('filts', '[data-fl=rgb]');
  await nap(150);
  let f = await L('fl');
  ok(f && f.kal === 6 && f.rgb === 0.5, 'two filters at once', JSON.stringify(f));
  await chip('filts', '[data-fl=kal]');
  f = await L('fl');
  ok(!f.kal && f.rgb === 0.5, 'tap again turns one off');
  await E(() => document.getElementById('copyLook').click());
  await E(() => {
    WM.pick(WM.S.layers[0].id);
    WM.refresh();
    document.getElementById('pasteLook').click();
  });
  await nap(200);
  ok(await E(() => WM.S.layers[0].fl && WM.S.layers[0].fl.rgb === 0.5), 'copy look, paste look');
  await E(() => document.getElementById('resetLook').click());
  ok(await E(() => !WM.S.layers[0].fl || !WM.S.layers[0].fl.rgb), 'reset look');
  // effect search, colors, own colors
  await p.click('#tabs [data-t=fx]');
  await p.type('#fxFind', 'smoke');
  const found = await E(() =>
    [...document.querySelectorAll('#fxGrid .fx')]
      .filter(b => !b.hidden)
      .map(b => b.textContent)
      .join(', '),
  );
  ok(/Color smoke/.test(found) && !/Lava/.test(found), 'search finds effects', found);
  await E(() => {
    const i = document.getElementById('fxFind');
    i.value = 'zzz';
    i.dispatchEvent(new Event('input', { bubbles: true }));
  });
  await nap(60);
  await p.screenshot({ path: OUT + 'x_none.png' });
  await E(() => {
    const i = document.getElementById('fxFind');
    i.value = '';
    i.dispatchEvent(new Event('input', { bubbles: true }));
  });
  await E(() =>
    [...document.querySelectorAll('#pals button')].find(b => /My own/.test(b.textContent)).click(),
  );
  await E(() => {
    const i = document.querySelector('[data-mc="0"]');
    i.value = '#00ff00';
    i.dispatchEvent(new Event('input', { bubbles: true }));
  });
  ok(await E(() => WM.S.layers[0].pal === 'mine' && WM.S.layers[0].cols[0] === '#00ff00'), 'my own colors');
  // every effect tile can be clicked; no errors; each one really draws
  const dead = await E(async () => {
    const bad = [],
      px = new Uint8Array(64 * 36 * 4),
      e = WM.O.E,
      gl = e.gl;
    for (const f of WM.FXL) {
      WM.applyFx(f.id);
      let P,
        t0 = performance.now();
      for (;;) {
        await new Promise(r => setTimeout(r, 6));
        P = WM.PIC.get(WM.S.layers[0].id);
        if (P && P.fx === f.id && P.T && (!f.sim || performance.now() - t0 > 350)) break;
        if (performance.now() - t0 > 4000) break;
      }
      if (!P || !P.T) bad.push(f.id);
    }
    return bad;
  });
  ok(!dead.length, 'every effect starts when tapped', dead.join(' '));
  // keys
  await p.mouse.click(700, 560);
  await E(() => document.activeElement && document.activeElement.blur());
  const key = async (k, g) => {
    await p.keyboard.press(k);
    await nap(120);
    return E(g);
  };
  ok(await key('h', () => WM.S.show), 'H = show time');
  await p.keyboard.press('h');
  ok(!(await key('o', () => WM.S.outl)), 'O = outlines off');
  await p.keyboard.press('o');
  ok(await key('t', () => WM.S.test), 'T = test picture');
  await p.keyboard.press('t');
  ok(await key('b', () => WM.S.blackout), 'B = blackout');
  await p.keyboard.press('b');
  ok(await key('f', () => document.body.classList.contains('big')), 'F = big view');
  await p.screenshot({ path: OUT + 'x_big.png' });
  await p.keyboard.press('f');
  ok(await key('p', () => WM.S.auto.on), 'P = auto-play');
  await p.keyboard.press('p');
  await E(() => {
    WM.pick(WM.S.layers[1].id);
    WM.refresh();
  });
  const n0 = await E(() => WM.S.layers.length);
  await key('d', () => 0);
  ok((await E(() => WM.S.layers.length)) === n0 + 1, 'D = duplicate');
  await key('Delete', () => 0);
  ok((await E(() => WM.S.layers.length)) === n0, 'Delete removes it');
  await p.keyboard.down('Control');
  await p.keyboard.press('z');
  await p.keyboard.up('Control');
  await nap(80);
  ok((await E(() => WM.S.layers.length)) === n0 + 1, 'undo brings it back');
  // lock
  await E(() => document.getElementById('lockB').click());
  const pb = JSON.stringify(await L('p'));
  const c = await E(() => {
    const r = document.getElementById('pv').getBoundingClientRect(),
      P = WM.selL().p,
      q = WM.toS([(P[0][0] + P[2][0]) / 2, (P[0][1] + P[2][1]) / 2]);
    return [q[0] + r.left, q[1] + r.top];
  });
  await p.mouse.move(...c);
  await p.mouse.down();
  await p.mouse.move(c[0] + 60, c[1] + 40, { steps: 4 });
  await p.mouse.up();
  ok(
    JSON.stringify(await E(() => WM.S.layers[WM.S.layers.length - 1].p)) === pb ||
      JSON.stringify(await L('p')) === pb,
    'a locked shape does not move',
  );
  // auto-play changes the look by itself
  await E(() => {
    WM.S.auto.on = true;
    WM.S.auto.sec = 2;
    WM.refresh();
  });
  const fx0 = await E(() => WM.S.layers.map(l => l.fx).join());
  await nap(2700);
  ok((await E(() => WM.S.layers.map(l => l.fx).join())) !== fx0, 'auto-play changes effects by itself');
  await E(() => {
    WM.S.auto.on = false;
    WM.refresh();
  });
  // song, beat, microphone
  await p.click('#tabs [data-t=show]');
  await (await p.$('#song')).uploadFile(FILES + 'song.mp3');
  await nap(1500);
  let s = await E(() => {
    let m = 0;
    return new Promise(r => {
      let i = 0;
      const t = setInterval(() => {
        m = Math.max(m, WM.A.beat);
        if (++i > 30) {
          clearInterval(t);
          r({
            on: WM.S.song.on,
            live: WM.A.live,
            beat: +m.toFixed(2),
            nm: document.getElementById('songNm').textContent,
          });
        }
      }, 50);
    });
  });
  ok(s.on && s.live && s.beat > 0.2, 'a song plays and the wall feels the beat', JSON.stringify(s));
  await p.click('#songP');
  await nap(300);
  ok(!(await E(() => WM.S.song.on)), 'song stops');
  await p.click('#micT');
  await nap(1200);
  ok(await E(() => WM.S.mic && !!WM.A.mic), 'microphone turns on');
  await p.click('#micT');
  await nap(300);
  ok(await E(() => !WM.S.mic && !WM.A.mic), 'microphone turns off again');
  // camera
  await E(() => {
    WM.pick(WM.S.layers[1].id);
    WM.S.layers[1].lock = false;
    WM.refresh();
    WM.setTab('vid');
  });
  await p.click('#camB');
  await nap(1500);
  ok((await L('src')) === 'cam', 'live camera on a shape');
  // copy and paste a wall
  await E(() => [...document.querySelectorAll('.menu,#moreB')].pop());
  await p.click('#moreB');
  await E(() =>
    [...document.querySelectorAll('#menu button')].find(b => /Copy or paste/.test(b.textContent)).click(),
  );
  await nap(150);
  await p.click('#jCopy').catch(() => {});
  await nap(150);
  const js = await E(() => document.getElementById('json').value);
  await E(() => {
    WM.S.layers.length = 0;
    WM.refresh();
  });
  await E(v => {
    document.getElementById('json').value = v;
  }, js);
  await p.click('#jOpen');
  await nap(300);
  ok(
    js.length > 300 && (await E(() => WM.S.layers.length)) >= 2,
    'copy a wall and open it again',
    js.length + ' letters',
  );
  await E(() => {
    document.getElementById('json').value = 'garbage {';
  });
  await E(() => document.getElementById('jOpen').click());
  await nap(200);
  ok(
    (await E(() => WM.S.layers.length)) >= 2,
    'bad text does not break the wall',
    await E(() => document.getElementById('hint').textContent),
  );
  await E(() => document.querySelectorAll('.ovl').forEach(o => (o.hidden = true)));
  // touch the water
  await E(() => {
    WM.S.layers.length = 0;
    WM.makeShow(10);
  });
  await nap(900);
  await p.click('#tabs [data-t=show]');
  await p.click('#touchB');
  await p.mouse.move(600, 480);
  await p.mouse.down();
  await p.mouse.move(800, 520, { steps: 12 });
  const tc = await E(() => !!WM.S.touch);
  await p.screenshot({ path: OUT + 'x_touch.png' });
  await p.mouse.up();
  ok(tc, 'touch the water');
  await p.click('#toolDone');
  // small windows
  for (const [w, h] of [
    [1280, 720],
    [1024, 700],
    [860, 620],
  ]) {
    await p.setViewport({ width: w, height: h });
    await nap(350);
    const bad = await E(() => {
      const o = [];
      document.querySelectorAll('#top>*,.bar>*').forEach(e => {
        const r = e.getBoundingClientRect();
        if (r.width && (r.right > innerWidth + 1 || r.left < -1)) o.push(e.id || e.className);
      });
      return o;
    });
    ok(!bad.length, `fits a ${w}x${h} window`, bad.join(' '));
    await p.screenshot({ path: OUT + `x_${w}.png` });
  }
});
