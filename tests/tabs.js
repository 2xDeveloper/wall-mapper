// every tab and window opens: no errors, and pictures in tests/out to look at
const { test, nap, OUT } = require('./lib');

test({ port: 8784, limit: 80, view: { width: 1440, height: 810 } }, async ({ p, E }) => {
  const shot = n => p.screenshot({ path: OUT + n + '.png' });
  await E(() => {
    WM.makeShow(3);
  });
  await nap(2500);
  await E(() => WM.add('words'));
  await nap(1200);
  await E(() => {
    WM.applyFx('lava');
    WM.setTab('shp');
  });
  await nap(1200);
  await shot('u_shape');
  await E(() => {
    document.getElementById('p-shp').scrollTop = 9999;
  });
  await nap(100);
  await shot('u_shape2');
  await p.click('#tabs [data-t=adj]');
  await E(() => document.querySelector('#filts [data-fl=kal]').click());
  await nap(900);
  await shot('u_adj');
  await E(() => {
    document.getElementById('p-adj').scrollTop = 9999;
  });
  await nap(100);
  await shot('u_adj2');
  await p.click('#tabs [data-t=show]');
  await nap(200);
  await shot('u_show');
  await E(() => {
    document.getElementById('p-show').scrollTop = 9999;
  });
  await nap(100);
  await shot('u_show2');
  await p.click('#readyB');
  await nap(300);
  await shot('u_ready');
  await p.click('#shows [data-x]');
  await p.click('#moreB');
  await nap(100);
  await shot('u_more');
  await E(() =>
    [...document.querySelectorAll('#menu button')].find(b => /phone/.test(b.textContent)).click(),
  );
  await nap(500);
  await shot('u_phone');
  await p.click('#phoneM [data-x]');
  await p.click('#moreB');
  await E(() =>
    [...document.querySelectorAll('#menu button')].find(b => /Fit my/.test(b.textContent)).click(),
  );
  await p.type('#cDist', '14');
  await p.type('#cPicW', '10');
  await p.type('#cWantW', '8');
  await p.type('#cWantH', '5');
  await nap(900);
  await shot('u_coach');
  await p.click('#coachX');
  await p.click('#tabs [data-t=fx]');
  await p.type('#fxFind', 'snow');
  await nap(200);
  await p.hover('#fxGrid .fx:not([hidden])');
  await nap(1500);
  await shot('u_find');
});
