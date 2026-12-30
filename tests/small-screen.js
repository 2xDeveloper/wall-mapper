// windows of every size on the computer: nothing cut off, the projector button always there
const { test, nap, ok, OUT } = require('./lib');

test({ port: 8792, limit: 60 }, async ({ p, E }) => {
  await E(() => WM.makeShow(1));
  await nap(500);
  for (const [w, h] of [
    [1728, 1000],
    [1440, 790],
    [1280, 720],
    [1180, 740],
    [1024, 700],
    [1010, 700],
    [1009, 700],
    [860, 620],
    [720, 800],
    [560, 760],
  ]) {
    await p.setViewport({ width: w, height: h });
    await nap(450);
    const r = await E(() => {
      const o = [],
        vis = e => {
          const r = e.getBoundingClientRect();
          return r.width > 0 && r.height > 0 ? r : null;
        };
      document.querySelectorAll('#top>*,.bar>*,#modes button').forEach(e => {
        const r = vis(e);
        if (r && (r.right > innerWidth + 1 || r.left < -1)) o.push('off ' + (e.id || e.className));
        if (r && e.tagName === 'BUTTON' && e.scrollWidth > e.clientWidth + 2)
          o.push('cut ' + (e.id || e.textContent));
      });
      const bar = [...document.querySelectorAll('.bar>button,.bar>.seg')].map(vis).filter(Boolean),
        rows = new Set(bar.map(r => Math.round(r.top / 20)));
      const op = vis(document.getElementById('openOut')),
        st = vis(document.getElementById('pv'));
      return {
        o,
        rows: rows.size,
        open: !!op,
        song:
          !document.querySelector('#song').closest('.file') ||
          getComputedStyle(document.querySelector('#song').closest('.file')).display !== 'none',
        pic: st ? Math.round(st.width) + 'x' + Math.round(st.height) : '-',
      };
    });
    ok(
      !r.o.length && r.open && r.rows === 1 && r.song,
      `${w}x${h}`,
      (r.o.join(' ') || 'fine') + ', tool rows ' + r.rows + ', stage ' + r.pic,
    );
    await p.screenshot({ path: OUT + `w_${w}.png` });
  }
  await p.setViewport({ width: 1440, height: 790 });
  await nap(300);
  await p.click('#bigB');
  await nap(500);
  await p.screenshot({ path: OUT + 'w_big.png' });
  await p.click('#moreB');
  await E(() =>
    [...document.querySelectorAll('#menu button')].find(b => /Fit my projector/.test(b.textContent)).click(),
  );
  await nap(300);
  for (const [id, v] of [
    ['cDist', '14'],
    ['cPicW', '10'],
    ['cWantW', '12'],
    ['cWantH', '6'],
    ['cMax', '16'],
  ]) {
    await p.click('#' + id);
    await p.keyboard.type(v);
  }
  await nap(900);
  const co = await E(() => document.getElementById('coachOut').textContent);
  ok(
    /From 14 ft your picture is 10 ft wide and about 5.6 ft tall/.test(co) &&
      /about 17.6 ft/.test(co) &&
      /only go back 16 ft/.test(co),
    'Fit my projector gives real advice',
    co.slice(0, 330),
  );
  await p.screenshot({ path: OUT + 'w_coach.png' });
  await p.click('#coachX');
  await nap(200);
  ok(await E(() => document.getElementById('coach').hidden), 'and closes');
});
