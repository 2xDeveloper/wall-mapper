/* =============== scenes, auto-play, ready-made shows, recording =============== */
const sceneBy = id => S.scenes.find(s => s.id === id) || null;
const sameLook = (a, b) =>
  LK.every(
    k =>
      k === 'vis' ||
      JSON.stringify(a[k] === undefined ? null : a[k]) === JSON.stringify(b[k] === undefined ? null : b[k]),
  );
/* the scene you are in always remembers what the wall looks like now */
function stash() {
  const s = sceneBy(S.cur);
  if (!s) return;
  s.looks = {};
  S.layers.forEach(L => (s.looks[L.id] = lookOf(L)));
  wantTh = s.id;
}
let wantTh = null;
function snapTh() {
  // small picture of the wall for the scene button
  const id = wantTh;
  if (!id || !O || !O.gl || S.blackout) return;
  wantTh = null;
  const s = sceneBy(id);
  if (!s) return;
  const c = document.createElement('canvas');
  c.width = 160;
  c.height = 90;
  c.getContext('2d').drawImage(O.glc, 0, 0, 160, 90);
  try {
    s.th = c.toDataURL('image/jpeg', 0.6);
  } catch (e) {}
  renderScenes();
  clearTimeout(saveT);
  saveT = setTimeout(saveNow, 250);
}
function addScene() {
  pushUndo();
  if (!S.scenes.length) {
    const a = { id: uid('S'), name: 'Scene 1', looks: {} };
    S.scenes.push(a);
    S.cur = a.id;
  }
  stash();
  const b = {
    id: uid('S'),
    name: 'Scene ' + (S.scenes.length + 1),
    looks: {},
    th: (sceneBy(S.cur) || {}).th,
  };
  S.scenes.push(b);
  S.cur = b.id;
  S.layers.forEach(L => (b.looks[L.id] = lookOf(L)));
  refresh();
  save();
  hint(b.name + ' starts as a copy. Change the effects, then tap between your scenes.', 5000);
}
function goScene(id) {
  if (id === S.cur) return;
  const s = sceneBy(id);
  if (!s) return;
  stash();
  S.cur = id;
  S.layers.forEach(L => {
    const k = s.looks[L.id];
    if (!k) return;
    if (!sameLook(L, k) && L.vis && k.vis !== false && L.kind === 'shape') startMix(L);
    LK.forEach(f => {
      if (k[f] !== undefined) L[f] = J(k[f]);
    });
  });
  showT = 0;
  refresh();
  save();
}
function delScene(id) {
  pushUndo();
  const i = S.scenes.findIndex(s => s.id === id);
  if (i < 0) return;
  if (S.cur === id && S.scenes.length > 1) goScene(S.scenes[(i + 1) % S.scenes.length].id);
  S.scenes = S.scenes.filter(s => s.id !== id);
  if (S.scenes.length < 2 && S.cur && !sceneBy(S.cur)) S.cur = S.scenes[0] ? S.scenes[0].id : null;
  if (!S.scenes.length) S.cur = null;
  refresh();
  save();
}
const nextScene = () => {
  if (S.scenes.length < 2) return;
  const i = S.scenes.findIndex(s => s.id === S.cur);
  goScene(S.scenes[(i + 1) % S.scenes.length].id);
};

const PLAY = [
    'lava',
    'cubes',
    'oil',
    'tunnel',
    'marble',
    'galaxy',
    'hex',
    'water',
    'chrome',
    'mirror',
    'sun',
    'lasers',
    'storm',
    'waves',
    'boxes',
    'silk',
    'planet',
    'disco',
    'stained',
    'gears',
  ],
  PLAYW = ['fire', 'candy', 'smoke', 'sparks', 'shadow', 'ivy', 'splash', 'pile'],
  PALC = ['', 'rainbow', 'neon', 'fire', 'ice', '', 'sunset', 'toxic', 'sea', 'purple'];
let showT = 0,
  lookI = Math.floor(Math.random() * PLAY.length),
  palI = 0;
function nextLook() {
  lookI++;
  palI++;
  const t = S.layers.filter(L => L.kind === 'shape' && L.src === 'fx' && L.vis),
    hits = S.layers.some(l => l.solid && l.vis);
  t.forEach(L => {
    const D = FX.get(L.fx),
      W = D && D.wall && hits ? PLAYW : PLAY;
    let f = W[lookI % W.length];
    if (f === L.fx) f = W[(lookI + 1) % W.length];
    startMix(L);
    L.fx = f;
    L.k = null;
    L.spread = null;
    if (S.auto.pal) L.pal = PALC[palI % PALC.length];
  });
  if (!t.length) hint('Put an effect on a shape first.');
  showT = 0;
  refresh();
  save();
}
function stepShow(dt) {
  // keep the picture on the scene button fresh
  thAge += dt;
  if (S.cur && thAge > 4 && dirty !== thAt) {
    thAge = 0;
    thAt = dirty;
    if (!wantTh) wantTh = S.cur;
  }
  if (!S.auto.on || REMOTE) return;
  showT += dt;
  const s = sceneBy(S.cur),
    sec = Math.max(2, (s && s.sec) || S.auto.sec);
  if (showT >= sec && (!S.auto.beat || !A.live || A.hit || showT > sec + 4)) {
    showT = 0;
    if (S.auto.what === 'scenes' && S.scenes.length > 1) nextScene();
    else nextLook();
  }
}
let thAge = 0,
  thAt = -1;

/* ---------- objects and quick shapes ---------- */
const OBJ = {
  Door: [0.4, 0.3, 0.6, 0.98],
  Window: [0.12, 0.2, 0.32, 0.56],
  'Speaker or TV': [0.7, 0.55, 0.86, 0.86],
  Frame: [0.38, 0.2, 0.62, 0.52],
};
function addObj(kind, quiet) {
  const n = S.layers.filter(l => l.solid && (l.name || '').startsWith(kind)).length,
    b = OBJ[kind] || OBJ.Door,
    ox = kind === 'Door' ? [0, 0.24, -0.24, -0.36][n % 4] : (n % 4) * 0.09,
    oy = kind === 'Door' ? 0 : (n % 4) * 0.07;
  const L = layer(
    [
      [b[0] + ox, b[1] + oy],
      [b[2] + ox, b[1] + oy],
      [b[2] + ox, b[3] + oy],
      [b[0] + ox, b[3] + oy],
    ],
    { name: kind + (n ? ' ' + (n + 1) : ''), src: 'black', solid: true },
  );
  S.layers.push(L);
  pick(L.id);
  act = { id: L.id, k: null, i: 0 };
  if (!quiet) {
    editing();
    hint(
      'Drag the 4 corners onto your real ' + kind.toLowerCase() + '. Then fire, candy and snow go around it.',
      6000,
    );
  }
  return L;
}
/* a new shape looks like the last one. On a wall that already has that effect you would not see it, so then it gets a different one */
function newLook() {
  const fx = S.layers.filter(l => l.kind === 'shape' && l.src === 'fx'),
    wall = fx.filter(l => l.vis && isWall(l)),
    p = [...fx].reverse().find(l => !isWall(l) && !wall.some(w => w.fx === l.fx));
  return p
    ? { fx: p.fx, pal: p.pal, cols: p.cols }
    : {
        fx:
          ['lava', 'oil', 'galaxy', 'mirror', 'cubes'].find(f => !wall.some(w => w.fx === f)) ||
          'marble',
      };
}
/* words go where nothing else is: the biggest free place, as close to the middle as it gets. Returns the 4 corners */
function openSpot([l, t, r, b]) {
  const w = r - l,
    h = b - t,
    my = (t + b) / 2,
    B = S.layers
      .filter(L => L.vis && L.kind === 'shape' && !isWall(L) && !isText(L))
      .map(L => {
        const x = L.p.map(p => p[0]),
          y = L.p.map(p => p[1]);
        return [
          Math.min(...x) - 0.015,
          Math.min(...y) - 0.025,
          Math.max(...x) + 0.015,
          Math.max(...y) + 0.025,
        ];
      });
  const hit = (x, y, a, c) => B.some(q => x < q[2] && x + a > q[0] && y < q[3] && y + c > q[1]),
    box = (x, y, a, c) => [
      [x, y],
      [x + a, y],
      [x + a, y + c],
      [x, y + c],
    ];
  if (hit(l, t, w, h))
    for (const k of [1, 0.85, 0.7, 0.58, 0.47]) {
      const a = w * k,
        c = h * k;
      let best = null,
        bd = 9;
      for (let y = 0.09; y + c <= 0.96; y += 0.02)
        for (let i = -1, x; (x = i < 0 ? 0.5 - a / 2 : 0.03 + i * 0.03) + a <= 0.971; i++) {
          if (hit(x, y, a, c)) continue;
          const d = Math.hypot(x + a / 2 - 0.5, (y + c / 2 - my) * 0.8);
          if (d < bd) {
            bd = d;
            best = box(x, y, a, c);
          }
        }
      if (best) return best;
    }
  return box(l, t, w, h);
}
function addShape(o = {}, p) {
  const n = (S.layers.filter(l => l.kind === 'shape' && !l.solid).length % 6) * 0.035,
    L = layer(
      p || [
        [0.3 + n, 0.28 + n],
        [0.6 + n, 0.28 + n],
        [0.6 + n, 0.6 + n],
        [0.3 + n, 0.6 + n],
      ],
      { ...newLook(), ...o },
    );
  S.layers.splice(topShape(), 0, L);
  pick(L.id);
  act = { id: L.id, k: null, i: 0 };
  editing();
  return L;
}
const FULL = () => [
  [0.02, 0.03],
  [0.98, 0.03],
  [0.98, 0.97],
  [0.02, 0.97],
];
/* a box seen from its corner: three faces that share corners and move together */
function addBox(kind) {
  const g = uid('G'),
    base = { fx: 'lava', spread: false },
    f = (p, name, o) => layer(p, { ...base, group: g, name, ...o });
  let L;
  if (kind === 'walls') {
    const a = [0.18, 0.16],
      b = [0.5, 0.26],
      c = [0.82, 0.16],
      d = [0.82, 0.86],
      e = [0.5, 0.76],
      h = [0.18, 0.86];
    L = [
      f([a, b, e, h], 'Left wall', { fx: 'cubes' }),
      f([b, c, d, e], 'Right wall', { fx: 'cubes', pal: 'neon' }),
    ];
  } else {
    const a = [0.5, 0.2],
      b = [0.72, 0.3],
      c = [0.5, 0.4],
      d = [0.28, 0.3],
      e = [0.28, 0.66],
      h = [0.5, 0.79],
      i = [0.72, 0.66];
    L = [
      f([d, a, b, c], 'Box top', { fx: 'mirror' }),
      f([d, c, h, e], 'Box left', { fx: 'lava' }),
      f([c, b, i, h], 'Box right', { fx: 'oil' }),
    ];
  }
  L.forEach(l => S.layers.splice(topShape(), 0, l));
  pick(L[0].id);
  S.multi = [];
  act = { id: L[0].id, k: null, i: 0 };
  editing();
  hint(
    kind === 'walls'
      ? 'Drag the shared corners onto the corner of your room. Both walls move together.'
      : 'Drag the corners onto your box, shelf or speaker. Sides that touch stay stuck together.',
    6000,
  );
}
/* ready-made shows: one tap builds everything */
const SHOWS = [
  ['candy', 'Candy door', 'Door'],
  ['fire', 'Burning doorway', 'Door'],
  [
    'fire',
    'Your name on fire',
    'Words',
    { t: 'YOUR NAME', fx: 'lava', th: 'show_name', p: [0.12, 0.36, 0.88, 0.66] },
  ],
  [
    'pile',
    'Merry Christmas in the snow',
    'Words',
    { t: 'MERRY CHRISTMAS', fx: 'cane', th: 'show_merry', p: [0.07, 0.4, 0.93, 0.62] },
  ],
  ['shatter', 'Wall breaks open'],
  ['ivy', 'Ivy around the door', 'Door'],
  ['pile', 'Snowed in', 'Door'],
  ['smoke', 'Smoke and colored light', 'Door'],
  ['sparks', 'Sparks bounce off', 'Door'],
  ['shadow', 'Light and shadows', 'Door'],
  ['splash', 'Rain on your things', 'Door'],
  ['cubes', 'Cube wall'],
  ['ripple', 'Touch the water'],
  ['portal2', 'Portal on the wall'],
  ['curtain', 'Velvet curtain'],
  ['behind', 'Something behind the wall'],
  ['eq', 'Music bars'],
  ['santa', 'Santa over the moon'],
  ['fireworks', 'Fireworks'],
];
function makeShow(i) {
  const [id, name, obj, w] = SHOWS[i];
  pushUndo();
  let W = S.layers.find(isWall);
  if (W) {
    if (W.fx !== id || W.src !== 'fx') startMix(W);
    Object.assign(W, {
      src: 'fx',
      fx: id,
      pal: '',
      cols: null,
      k: null,
      spread: null,
      vis: true,
      op: 1,
      speed: 1,
      size: 1,
      fl: null,
      name: W.name || 'Whole wall',
    });
  } else {
    W = layer(FULL(), { fx: id, name: 'Whole wall' });
    S.layers.unshift(W);
  }
  if (w) {
    // words: type yours and everything reacts to the letters
    let X = S.layers.find(isText);
    const q = w.p,
      look = { src: 'fx', fx: w.fx, pal: '', cols: null, k: null, spread: false, vis: true, solid: true };
    if (X) {
      startMix(X);
      Object.assign(X, look);
    } else {
      X = layer(openSpot(q), { ...look, ol: { t: 'text', text: w.t, font: 'block' } });
      S.layers.push(X);
    }
    pick(X.id);
    act = { id: X.id, k: null, i: 0 };
    editing();
    setTab('shp');
    refresh();
    hint('Type your own words here.', 5000);
    setTimeout(() => {
      $('olText').focus();
      $('olText').select();
    }, 60);
    return true;
  }
  if (id === 'eq') S.beatGlow = true;
  let D = null;
  if (obj && !S.layers.some(l => l.solid && l.vis)) D = addObj(obj, true);
  else pick(W.id);
  act = { id: S.sel, k: null, i: 0 };
  editing();
  hint(
    D
      ? 'Now drag the door shape onto your real door.'
      : name + ' is on. Drag the 4 corners to fit your wall.',
    6000,
  );
}
/* going back to editing: outlines on, nothing blacked out */
function editing() {
  S.show = false;
  S.outl = true;
  S.test = false;
  S.blackout = false;
  setMode('corners', true);
  refresh();
  save();
}

/* ---------- record the wall to a video file ---------- */
let REC = null;
function recToggle() {
  if (REC) {
    REC.stop();
    return;
  }
  if (!O.glc.captureStream || !window.MediaRecorder) {
    hint('Recording needs Chrome.');
    return;
  }
  audioOn();
  const st = O.glc.captureStream(30);
  let dest = null;
  if (A.ctx) {
    dest = A.ctx.createMediaStreamDestination();
    A.mix.connect(dest);
    dest.stream.getAudioTracks().forEach(t => st.addTrack(t));
  }
  const types = [
      'video/mp4;codecs=avc1.640028,mp4a.40.2',
      'video/mp4;codecs=avc1,opus',
      'video/mp4',
      'video/webm;codecs=vp9,opus',
      'video/webm',
    ],
    ty = types.find(t => MediaRecorder.isTypeSupported(t)),
    chunks = [];
  try {
    REC = new MediaRecorder(st, { mimeType: ty, videoBitsPerSecond: 14e6 });
  } catch (e) {
    hint('Recording could not start here.');
    REC = null;
    return;
  }
  REC.at = performance.now();
  REC.ondataavailable = e => {
    if (e.data.size) chunks.push(e.data);
  };
  REC.onstop = () => {
    const ext = ty.startsWith('video/mp4') ? 'mp4' : 'webm',
      b = new Blob(chunks, { type: ty.split(';')[0] }),
      a = document.createElement('a');
    a.href = URL.createObjectURL(b);
    a.download = 'My wall show.' + ext;
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 60000);
    if (dest)
      try {
        A.mix.disconnect(dest);
      } catch (e) {}
    REC = null;
    $('recBtn').textContent = 'Record a video';
    $('recDot').hidden = true;
    hint('Saved to your Downloads folder.', 4000);
  };
  REC.start(1000);
  $('recBtn').textContent = 'Stop recording';
  $('recDot').hidden = false;
  hint('Recording. Outlines are not in the video.', 3000);
}
