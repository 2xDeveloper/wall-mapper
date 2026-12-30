// the button that makes the projector window fill its screen
const { test, nap, ok, OUT } = require('./lib');

test({ port: 8796, limit: 40 }, async ({ b, p, E, watch }) => {
  const vis = id =>
    E(id => {
      const e = document.getElementById(id);
      return !e.hidden && e.offsetParent !== null;
    }, id);
  await p.click('#start [data-go=wall]');
  await nap(300);
  ok(!(await vis('fillB')), 'no Fill button before the window is open');
  const tw = new Promise(r => b.once('targetcreated', r));
  await p.click('#openOut');
  const w = await (await tw).page();
  watch(w);
  await w.setViewport({ width: 640, height: 360 });
  await nap(1500);
  const sz = () =>
    w.evaluate(() => [
      innerWidth + 'x' + innerHeight,
      screen.width + 'x' + screen.height,
      !!document.fullscreenElement,
      document.body.innerText.trim().replace(/\n/g, ' ').slice(0, 90),
    ]);
  ok(
    (await vis('fillB')) && !(await vis('openOut')),
    'then the button is there',
    await E(() => document.getElementById('hint').textContent),
  );
  await p.screenshot({ path: OUT + 'f1.png', clip: { x: 0, y: 0, width: 1440, height: 60 } });
  await p.click('#fillB');
  await nap(1900);
  const s = await sz();
  ok(s[2], 'one press on the computer and the projector window fills its screen', JSON.stringify(s));
  ok(!(await vis('fillB')), 'the button goes away when it is full');
  ok(!/Drag this|Almost/.test(s[3]), 'and so does the box on the wall');
  await w.evaluate(() => document.exitFullscreen());
  await nap(900);
  ok(await vis('fillB'), 'it comes back if you leave full screen');
  await w.evaluate(() => 1);
  await w.mouse.click(300, 300);
  await nap(900);
  ok((await sz())[2], 'clicking the picture on the wall also fills it');
  await p.reload({ waitUntil: 'load' });
  await nap(2500);
  ok(
    !(await vis('openOut')) && !(await vis('fillB')) && (await sz())[2],
    'after a reload it is still full and connected',
  );
});
