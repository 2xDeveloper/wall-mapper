// a photo of the wall: finds the white picture, makes it flat, and gives things an outline when they are tapped
const { test, nap, ok, FILES, OUT } = require('./lib');
const fs = require('fs');

test({ port: 8782, limit: 85 }, async ({ p, E }) => {
  const T = JSON.parse(fs.readFileSync(FILES + 'room.json'));
  for (const k of [0, 1]) {
    await p.click('#photoB');
    await nap(100);
    if (k === 0) {
      await p.click('#phWhite');
      await nap(200);
      ok(await E(() => WM.S.photoShot === true), 'wall turns white');
    } else await p.click('#phNew');
    const f = await p.$('#phFile');
    await f.uploadFile(FILES + 'room' + k + '.jpg');
    await p.waitForFunction(() => !document.getElementById('ph2').hidden, { timeout: 15000 });
    await nap(200);
    const c = await E(async () => {
      return JSON.parse(
        JSON.stringify(
          WM.findWhite(
            await (async () => {
              const m = WM.MEDIA.get(WM.S.photo.id);
              await m.el.decode();
              return m.el;
            })(),
          ),
        ),
      );
    });
    const err = c
      ? Math.max(...c.map((q, i) => Math.hypot((q[0] - T[k].q[i][0]) * 2400, (q[1] - T[k].q[i][1]) * 1800)))
      : 999;
    ok(
      err < 12,
      `photo ${k + 1}: finds the white picture by itself`,
      'worst corner ' + err.toFixed(1) + ' of 2400 px',
    );
    await p.screenshot({ path: OUT + `p${k}a.png` });
    await p.click('#phOk');
    await nap(500);
    ok(await E(() => !!WM.photoCv() && !WM.S.photoShot), 'photo is flattened behind the shapes');
    await p.click('#phWand');
    await nap(200);
    const box = await E(() => {
        const r = document.getElementById('pv').getBoundingClientRect();
        return [r.left, r.top];
      }),
      tap = async (x, y) => {
        const s = await E(q => WM.toS(q), [x / 1280, y / 720]);
        await p.mouse.click(s[0] + box[0], s[1] + box[1]);
        await nap(150);
      };
    for (const [nm, x, y] of [
      ['door', 600, 440],
      ['window', 150, 220],
      ['clock', 930, 250],
      ['speaker', 1060, 560],
    ]) {
      const n0 = await E(() => WM.S.layers.length);
      let r = null,
        best = 0,
        tries = 0;
      for (; tries < 4; tries++) {
        await tap(x, y);
        r = await E(() => {
          const L = WM.selL();
          return L
            ? {
                n: WM.S.layers.length,
                k: L.ol ? L.ol.t : '4 corners',
                pts: L.ol && L.ol.pts ? L.ol.pts.length : 4,
                P: WM.wallLoops(L, 1280, 720)[0],
              }
            : null;
        });
        if (!r) continue;
        const t = T[k][nm],
          G =
            t.length === 3
              ? Array.from({ length: 48 }, (_, i) => [
                  t[0] + t[2] * Math.cos((i / 48) * 6.2832),
                  t[1] + t[2] * Math.sin((i / 48) * 6.2832),
                ])
              : t;
        const iou = ((A, B) => {
          const inn = (q, P) => {
            let c = false;
            for (let i = 0, j = P.length - 1; i < P.length; j = i++) {
              const a = P[i],
                b = P[j];
              if (
                a[1] > q[1] !== b[1] > q[1] &&
                q[0] < ((b[0] - a[0]) * (q[1] - a[1])) / (b[1] - a[1]) + a[0]
              )
                c = !c;
            }
            return c;
          };
          let I = 0,
            U = 0;
          for (let y = 0; y < 720; y += 4)
            for (let x = 0; x < 1280; x += 4) {
              const a = inn([x, y], A),
                b = inn([x, y], B);
              if (a && b) I++;
              if (a || b) U++;
            }
          return I / U;
        })(r.P, G);
        if (iou > best) best = iou;
        r.iou = iou;
        if (iou > 0.9) break;
      }
      ok(
        r && r.iou > 0.9,
        `photo ${k + 1}: tap the ${nm}, get its outline`,
        r
          ? `${r.k}, ${r.pts} points, match ${(best * 100).toFixed(0)}%, taps ${Math.min(4, tries + 1)}`
          : 'nothing',
      );
    }
    await nap(900);
    await p.screenshot({ path: OUT + `p${k}b.png` });
    await p.click('#toolDone');
    await E(() => {
      WM.S.layers.length = 0;
      WM.pick(null);
      WM.refresh();
      WM.save();
    });
    await E(() => (document.getElementById('start').hidden = true));
  }
});
