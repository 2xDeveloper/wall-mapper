/* =============== phone and computer in sync, through server.py ===============
   Only the parts that changed are sent. The server remembers all of it. */
const ME = Math.random().toString(36).slice(2, 10),
  SHAREDM = new Map(),
  upBusy = new Set();
const SK = [
  'name',
  'layers',
  'sel',
  'multi',
  'scenes',
  'cur',
  'auto',
  'fade',
  'beatGlow',
  'hero',
  'outl',
  'show',
  'test',
  'blackout',
  'lightUp',
  'snap',
  'photo',
  'photoShot',
  'song',
  'master',
  'mic',
  'vol',
  'touch',
];
const net = {
  epoch: '',
  rev: -1,
  last: {},
  d: -1,
  ready: false,
  ok: false,
  host: false,
  wall: null,
  pend: null,
  busy: false,
  fails: 0,
  listed: false,
};
const packed = k =>
  k === 'ps'
    ? PS
    : k === 'wall'
      ? { out: !!outWin, w: VW, h: VH, asp: VW / VH, need: A.need }
      : k === 'act'
        ? { mode, act: act && { id: act.id, k: act.k, i: act.i }, drag: !!(drag && drag.moved) }
        : k === 'scenes'
          ? S.scenes.map(s => ({ ...s, th: undefined }))
          : S[k] === undefined
            ? null
            : S[k];
const packJ = k => JSON.stringify(packed(k));
const mineK = () => [...SK, 'ps', REMOTE ? 'act' : 'wall'];
function netStat() {
  const s = $('outStat'),
    w = net.wall;
  if (!REMOTE) return;
  s.hidden = false;
  s.innerHTML = !net.ok
    ? '<b>Not connected</b>'
    : !net.host
      ? '<b>Open Wall mapper on the computer</b>'
      : w && w.need
        ? '<b>Click once on the computer to turn the sound on</b>'
        : w && w.out
          ? '<b>Live on the wall</b>'
          : '<b>Projector window is not open</b>';
}
const noGeo = a =>
  JSON.stringify(
    a.map(l => ({ ...l, p: 0, ol: l.ol ? l.ol.t : 0, bend: 0, grid: 0, px: 0, py: 0, zoom: 0 })),
  );
const busyHere = () => !!drag || !!pinch || !!(tool && tool.pts && tool.pts.length);
function applyNet(d) {
  if ('wall' in d) {
    net.wall = d.wall;
    if (REMOTE) {
      const w = 960,
        h = Math.round(960 / clamp(d.wall.asp || 1.78, 0.4, 4)),
        o = $('localOut');
      if (o.style.height !== h + 'px') {
        o.style.width = w + 'px';
        o.style.height = h + 'px';
        layoutUI();
      }
      netStat();
    }
  }
  if ('act' in d && !REMOTE) S.act = d.act;
  if (busyHere()) {
    net.pend = { ...(net.pend || {}), ...d };
    return;
  }
  const n = {};
  SK.forEach(k => {
    if (k in d) n[k] = d[k];
  });
  const ks = Object.keys(n);
  let light = ks.every(k => k === 'layers' || k === 'touch');
  if (n.scenes) {
    const th = new Map(S.scenes.map(s => [s.id, s.th]));
    n.scenes = n.scenes.map(s => ({ ...s, th: th.get(s.id) }));
  }
  if (ks.length) {
    const was = S.layers,
      by = new Map(was.map(l => [l.id, l]));
    if (n.layers)
      n.layers.forEach(l => {
        const o = l && by.get(l.id);
        if (
          o &&
          o.kind === 'shape' &&
          l.kind === 'shape' &&
          (o.src !== l.src || o.fx !== l.fx || o.media !== l.media)
        )
          startMix(o);
      });
    S = fix({ ...S, ...n });
    if (n.layers && light) light = noGeo(was) === noGeo(S.layers);
    if (act && !byId(act.id)) act = null;
  }
  if (d.ps) {
    PS = d.ps;
    light = false;
    try {
      localStorage.setItem(PKEY, JSON.stringify(PS));
    } catch (e) {}
  }
  [...ks, 'ps'].forEach(k => {
    if (k in d) net.last[k] = packJ(k);
  });
  if (!light) {
    if (mode === 'pic' && selL() && selL().src !== 'media') mode = 'corners';
    refresh();
    if (!$('photoM').hidden) phWhiteBtn();
  }
  if (ks.length) {
    save();
    net.d = dirty;
    shareMedia();
  }
}
async function netPush() {
  if (!net.ready || net.busy) return;
  if (net.pend && !busyHere()) {
    const d = net.pend;
    net.pend = null;
    if ('layers' in d && packJ('layers') !== net.last.layers) delete d.layers;
    applyNet(d);
  }
  const live = REMOTE ? 'act' : 'wall',
    lj = packJ(live);
  if (net.d === dirty && lj === net.last[live]) return;
  const at = dirty,
    out = {};
  let any = false;
  mineK().forEach(k => {
    const j = packJ(k);
    if (j !== net.last[k]) {
      out[k] = j;
      any = true;
    }
  });
  if (!any) {
    net.d = at;
    return;
  }
  net.busy = true;
  try {
    const r = await fetch('/state?from=' + ME, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body:
        '{' +
        Object.keys(out)
          .map(k => JSON.stringify(k) + ':' + (out[k] || 'null'))
          .join(',') +
        '}',
    });
    if (r.ok) {
      Object.assign(net.last, out);
      net.d = at;
      net.fails = 0;
      if (out.layers || out.photo) shareMedia();
    }
  } catch (e) {}
  net.busy = false;
}
const nap = ms => new Promise(r => setTimeout(r, ms));
async function netPull() {
  for (;;) {
    try {
      const r = await fetch(`/state?epoch=${net.epoch}&since=${net.rev}&me=${ME}`, { cache: 'no-store' });
      if (!r.ok) throw 0;
      const j = await r.json(),
        fresh = j.epoch !== net.epoch;
      net.fails = 0;
      net.ok = true;
      net.host = j.host;
      net.rev = j.rev;
      net.epoch = j.epoch;
      if (fresh) {
        net.last = {};
        net.d = -1;
      }
      if (j.rev === 0) {
        if (REMOTE) await nap(1000);
        else {
          net.ready = true;
          await nap(150);
        }
      } else {
        if (j.data && Object.keys(j.data).length) applyNet(j.data);
        if (!net.ready) {
          net.ready = true;
          refresh();
        }
      }
      if (j.page && BUILD !== 'dev' && j.page !== BUILD) $('newPill').hidden = false;
      netStat();
    } catch (e) {
      if (++net.fails > 1) {
        net.ok = false;
        netStat();
      }
      await nap(1000);
    }
  }
}

/* ---------- videos: every one that is used gets copied to the server once, all devices play it from there ---------- */
let shareT = 0;
const usedMedia = () => [
  ...new Set(
    [
      ...S.layers.map(l => l.src === 'media' && l.media),
      ...S.scenes.flatMap(s => Object.values(s.looks || {}).map(k => k && k.src === 'media' && k.media)),
      S.photo && S.photo.id,
    ].filter(Boolean),
  ),
];
async function shareMedia() {
  if (!NET) return;
  const u = usedMedia();
  if (u.some(id => !MEDIA.has(id)) && performance.now() - shareT > 600) {
    shareT = performance.now();
    await listShared();
  }
  if (net.listed)
    u.forEach(id => {
      const m = MEDIA.get(id);
      if (m && m.blob && m.type !== 'audio' && !SHAREDM.has(id) && !upBusy.has(id)) upload(m);
    });
}
const mediaUrl = m => '/media/' + m.id + (m.v ? '?v=' + m.v : '');
async function listShared() {
  try {
    const j = await (await fetch('/media', { cache: 'no-store' })).json();
    let add = false;
    net.listed = true;
    SHAREDM.clear();
    j.media.forEach(m => {
      SHAREDM.set(m.id, m);
      const o = MEDIA.get(m.id);
      if (!o) {
        makeMedia({ ...m, url: mediaUrl(m) });
        add = true;
      }
      // the server has a newer copy (like the same video, now with sound): use that one
      else if ((o.blob && m.size && o.blob.size !== m.size) || (!o.blob && o.url && o.url !== mediaUrl(m))) {
        const on = !!o.src;
        if (o.blob) {
          if (o.src.startsWith('blob:')) URL.revokeObjectURL(o.src);
          o.blob = null;
          dbDel(m.id);
        }
        o.url = mediaUrl(m);
        o.size = m.size || 0;
        o.src = '';
        o.th = '';
        if (on) wake(o);
        add = true;
      }
    });
    if (add) {
      refresh();
      renderLib();
    }
  } catch (e) {}
}
function upload(m) {
  upBusy.add(m.id);
  const x = new XMLHttpRequest();
  x.open('PUT', '/media/' + m.id + '?name=' + encodeURIComponent(m.name));
  x.setRequestHeader(
    'Content-Type',
    /^(video|image)\/[\w.+-]+$/.test(m.blob.type)
      ? m.blob.type
      : m.type === 'video'
        ? 'video/mp4'
        : 'image/jpeg',
  );
  if (REMOTE)
    x.upload.onprogress = e => {
      if (e.lengthComputable)
        hint(`Sending ${m.name} to the computer: ${Math.round((e.loaded / e.total) * 100)}%`, 2500);
    };
  x.onload = () => {
    upBusy.delete(m.id);
    if (x.status === 200) {
      SHAREDM.set(m.id, { id: m.id });
      if (REMOTE) hint(m.id[0] === 'P' ? 'The photo is on the computer too.' : 'Sent. It is on the wall now.');
    } else {
      SHAREDM.set(m.id, { id: m.id });
      hint('That video could not be shared with the other device.');
    }
  };
  x.onerror = () => {
    upBusy.delete(m.id);
    hint('The video did not finish sending. Keep this page open and try again.', 5000);
  };
  x.send(m.blob);
}

/* ---------- paste a link, get a video with its sound ---------- */
let linkBusy = false;
const sayLink = t =>
  document.querySelectorAll('.ytStat').forEach(e => {
    e.textContent = t;
    e.hidden = !t;
  });
async function addLink(f) {
  const inp = f.querySelector('input'),
    url = inp.value.trim();
  if (!/^https?:\/\/\S+$/.test(url)) {
    hint('Paste the whole link. It starts with https://');
    return;
  }
  if (linkBusy) {
    hint('One is still loading. Wait for it to finish.');
    return;
  }
  if (!NET) {
    hint('Links need the server. Start server.py and open the address it prints.', 6000);
    return;
  }
  linkBusy = true;
  const btns = document.querySelectorAll('form[data-link] button');
  btns.forEach(b => (b.disabled = true));
  sayLink('Getting the video...');
  const into = f.closest('#p-vid') && intoThis() ? canTake().map(l => l.id) : [];
  try {
    let r;
    try {
      r = await (await fetch('/fetch?url=' + encodeURIComponent(url))).json();
    } catch (e) {
      throw new Error('The server is off. Start server.py again, then try once more.');
    }
    if (r.error) throw new Error(r.error);
    let j;
    for (;;) {
      await nap(600);
      j = await (await fetch('/status?id=' + r.id)).json();
      if (j.state === 'error') throw new Error(j.error || 'That link did not work.');
      if (j.state === 'done') break;
      sayLink(
        (j.title ? j.title + ': ' : '') +
          (j.pct >= 99 ? 'putting it together...' : Math.round(j.pct || 0) + '%'),
      );
    }
    const m = await (
      await fetch(
        '/adopt?name=' + encodeURIComponent(j.file) + '&title=' + encodeURIComponent(j.title || 'Video'),
        { method: 'POST' },
      )
    ).json();
    if (m.error) throw new Error(m.error);
    SHAREDM.set(m.id, m);
    makeMedia({ ...m, url: mediaUrl(m) });
    inp.value = '';
    const a = into.map(byId).filter(Boolean);
    if (a.length) fillWith(a, m.id, true);
    else mediaLayer(m.id, true);
    refresh();
    save();
    if (!small) setTab('vid');
    sayLink('');
    if (!a.length || m.sound === false)
      hint('Added "' + m.name + '"' + (m.sound === false ? '. This one has no sound in it.' : ''), 3500);
  } catch (e) {
    sayLink(e.message);
    hint(e.message, 6000);
  }
  linkBusy = false;
  btns.forEach(b => (b.disabled = false));
}
document.querySelectorAll('form[data-link]').forEach(f =>
  f.addEventListener('submit', e => {
    e.preventDefault();
    audioOn();
    addLink(f);
  }),
);

/* ---------- phone link as a square code the camera can read ---------- */
function qrMake(text) {
  const b = [...new TextEncoder().encode(text)],
    V = [
      [16, 10, 1],
      [28, 16, 1],
      [44, 26, 1],
      [32, 18, 2],
      [43, 24, 2],
      [27, 16, 4],
    ],
    v = V.findIndex(q => b.length <= q[0] * q[2] - 2);
  if (v < 0) return null;
  const [dn, en, bn] = V[v],
    N = 21 + v * 4,
    bits = [],
    put = (x, n) => {
      for (let i = n - 1; i >= 0; i--) bits.push((x >> i) & 1);
    };
  put(4, 4);
  put(b.length, 8);
  b.forEach(x => put(x, 8));
  put(0, Math.min(4, dn * bn * 8 - bits.length));
  while (bits.length % 8) bits.push(0);
  const D = [];
  for (let i = 0; i < bits.length; i += 8) D.push(parseInt(bits.slice(i, i + 8).join(''), 2));
  for (let p = 236; D.length < dn * bn; p ^= 236 ^ 17) D.push(p);
  const ex = [],
    lg = [];
  let x = 1;
  for (let i = 0; i < 255; i++) {
    ex[i] = x;
    lg[x] = i;
    x <<= 1;
    if (x > 255) x ^= 285;
  }
  const mul = (p, q) => (p && q ? ex[(lg[p] + lg[q]) % 255] : 0);
  let G = [1];
  for (let i = 0; i < en; i++) {
    const n = new Array(G.length + 1).fill(0);
    G.forEach((c, j) => {
      n[j] ^= c;
      n[j + 1] ^= mul(c, ex[i]);
    });
    G = n;
  }
  const bl = [],
    ec = [];
  for (let k = 0; k < bn; k++) {
    const d = D.slice(k * dn, (k + 1) * dn),
      r = [...d, ...new Array(en).fill(0)];
    for (let i = 0; i < dn; i++) {
      const c = r[i];
      if (c) G.forEach((g, j) => (r[i + j] ^= mul(g, c)));
    }
    bl.push(d);
    ec.push(r.slice(dn));
  }
  const cw = [];
  for (let i = 0; i < dn; i++) bl.forEach(d => cw.push(d[i]));
  for (let i = 0; i < en; i++) ec.forEach(d => cw.push(d[i]));
  const M = Array.from({ length: N }, () => new Array(N).fill(null)),
    fin = (r, c) => {
      for (let i = -1; i < 8; i++)
        for (let j = -1; j < 8; j++) {
          const y = r + i,
            z = c + j;
          if (y < 0 || z < 0 || y >= N || z >= N) continue;
          const e = Math.max(Math.abs(i - 3), Math.abs(j - 3));
          M[y][z] = e !== 2 && e < 4 ? 1 : 0;
        }
    };
  fin(0, 0);
  fin(0, N - 7);
  fin(N - 7, 0);
  if (v) {
    const p = N - 7;
    for (let i = -2; i <= 2; i++)
      for (let j = -2; j <= 2; j++) M[p + i][p + j] = Math.max(Math.abs(i), Math.abs(j)) !== 1 ? 1 : 0;
  }
  for (let i = 8; i < N - 8; i++) M[6][i] = M[i][6] = i % 2 ? 0 : 1;
  M[N - 8][8] = 1;
  const fm = [];
  for (let i = 0; i < 9; i++) {
    if (i !== 6) fm.push([8, i], [i, 8]);
  }
  for (let i = 0; i < 8; i++) fm.push([8, N - 1 - i], [N - 1 - i, 8]);
  fm.forEach(([r, c]) => {
    if (M[r][c] === null) M[r][c] = 0;
  });
  const F = M.map(r => r.map(c => c !== null)),
    q = cw.flatMap(c => [7, 6, 5, 4, 3, 2, 1, 0].map(i => (c >> i) & 1));
  let k = 0,
    up = true;
  for (let c = N - 1; c > 0; c -= 2) {
    if (c === 6) c--;
    for (let i = 0; i < N; i++) {
      const r = up ? N - 1 - i : i;
      for (const z of [c, c - 1]) if (!F[r][z]) M[r][z] = q[k++] || 0;
    }
    up = !up;
  }
  const mk = [
    (r, c) => (r + c) % 2,
    r => r % 2,
    (r, c) => c % 3,
    (r, c) => (r + c) % 3,
    (r, c) => ((r >> 1) + Math.floor(c / 3)) % 2,
    (r, c) => ((r * c) % 2) + ((r * c) % 3),
    (r, c) => (((r * c) % 2) + ((r * c) % 3)) % 2,
    (r, c) => (((r + c) % 2) + ((r * c) % 3)) % 2,
  ];
  let best = null;
  mk.forEach((f, m) => {
    const R = M.map((row, r) => row.map((x, c) => (F[r][c] ? x : x ^ (f(r, c) === 0 ? 1 : 0))));
    let e = m << 10;
    for (let i = 14; i >= 10; i--) if ((e >> i) & 1) e ^= 1335 << (i - 10);
    const w = ((m << 10) | e) ^ 21522,
      B = i => (w >> i) & 1;
    for (let i = 0; i < 6; i++) R[i][8] = B(i);
    R[7][8] = B(6);
    R[8][8] = B(7);
    R[8][7] = B(8);
    for (let i = 9; i < 15; i++) R[8][14 - i] = B(i);
    for (let i = 0; i < 8; i++) R[8][N - 1 - i] = B(i);
    for (let i = 8; i < 15; i++) R[N - 15 + i][8] = B(i);
    R[N - 8][8] = 1;
    let s = 0,
      dk = 0;
    const run = g => {
      for (let i = 0; i < N; i++) {
        let n = 1;
        for (let j = 1; j <= N; j++) {
          if (j < N && g(i, j) === g(i, j - 1)) n++;
          else {
            if (n > 4) s += n - 2;
            n = 1;
          }
        }
      }
    };
    run((i, j) => R[i][j]);
    run((i, j) => R[j][i]);
    for (let r = 0; r < N; r++)
      for (let c = 0; c < N; c++) {
        dk += R[r][c];
        if (
          r < N - 1 &&
          c < N - 1 &&
          R[r][c] === R[r][c + 1] &&
          R[r][c] === R[r + 1][c] &&
          R[r][c] === R[r + 1][c + 1]
        )
          s += 3;
      }
    s += Math.floor(Math.abs(dk / N / N - 0.5) * 20) * 10;
    if (!best || s < best.s) best = { s, R };
  });
  return best.R;
}
function drawQr(cv, text) {
  const R = qrMake(text);
  if (!R) return false;
  const n = R.length + 8;
  cv.width = cv.height = n * 8;
  const g = cv.getContext('2d');
  g.fillStyle = '#fff';
  g.fillRect(0, 0, n * 8, n * 8);
  g.fillStyle = '#000';
  R.forEach((r, y) =>
    r.forEach((c, x) => {
      if (c) g.fillRect((x + 4) * 8, (y + 4) * 8, 8, 8);
    }),
  );
  return true;
}
async function openPhone() {
  if (!NET) {
    hint('The phone link needs the server. Start server.py and open the address it prints.', 5000);
    return;
  }
  let L = [];
  try {
    L = (await (await fetch('/phone')).json()).links;
  } catch (e) {}
  if (!L.length) {
    hint('This computer is not on a network right now.');
    return;
  }
  $('qr').hidden = !drawQr($('qr'), L[0]);
  $('phoneLinks').innerHTML = L.map(
    l => `<a href="${esc(l)}" target="_blank" rel="noopener" style="color:var(--acc)">${esc(l)}</a>`,
  ).join('<br><small>if that one does not open, try</small><br>');
  $('phoneM').hidden = false;
}

/* =============== fit my projector: where to stand it =============== */
let coachOn = false;
const CHECKS = [
    'Projector settings: turn off auto keystone and set keystone to 0. Keystone shrinks and blurs the picture.',
    'Set zoom or screen scale to 100%. Anything lower wastes picture you could use.',
    'Point the lens straight at the wall. Raise or lower the projector instead of tilting it.',
    'Turn the focus wheel on the back until the grid lines on the wall look sharp.',
    "Set the projector as an extra screen (extend, not mirror) in your computer's display settings.",
    'Move the projector first, then map your shapes. Moving it after shifts every shape.',
  ],
  CF = ['cDist', 'cPicW', 'cWantW', 'cWantH', 'cMax'];
$('chk').innerHTML = CHECKS.map(
  (c, i) =>
    `<label class="tg" style="align-items:flex-start;padding:5px 0"><input type="checkbox" data-c="${i}" style="margin-top:1px"> <span>${c}</span></label>`,
).join('');
$('chk').addEventListener('change', e => {
  S.coach['c' + e.target.dataset.c] = e.target.checked;
  save();
});
CF.forEach(id =>
  $(id).addEventListener('input', e => {
    S.coach[id] = e.target.value;
    save();
    coachCalc();
  }),
);
function toggleCoach(on) {
  coachOn = on;
  $('coach').hidden = !on;
  if (REMOTE) {
    S.test = on;
    save();
  }
  if (on) {
    $('chk')
      .querySelectorAll('input')
      .forEach(i => (i.checked = !!S.coach['c' + i.dataset.c]));
    CF.forEach(id => ($(id).value = S.coach[id] || ''));
    coachCalc();
  }
}
$('coachX').onclick = () => toggleCoach(false);
setInterval(() => {
  if (coachOn) coachCalc();
}, 700);
function coachCalc() {
  const v = id => parseFloat(S.coach[id]) || 0,
    dist0 = v('cDist'),
    picW = v('cPicW'),
    wantW = v('cWantW'),
    wantH = v('cWantH'),
    maxD = v('cMax'),
    asp = wallAsp(),
    f1 = x => (Math.round(x * 10) / 10).toString(),
    out = [],
    P = (t, w) => out.push(`<p${w ? ' class="warn"' : ''}>${t}</p>`),
    ratio = dist0 && picW ? dist0 / picW : 0;
  if (ratio) {
    P(
      `From ${f1(dist0)} ft your picture is ${f1(picW)} ft wide and about ${f1(picW / asp)} ft tall. Every extra foot back adds about ${f1(1 / ratio)} ft of width.`,
    );
    if (ratio > 1.6)
      P(
        'That is narrow for this kind of projector. Check that zoom is at 100% and keystone is off, because both make the picture smaller.',
        1,
      );
  } else P('Type how far the lens is from the wall and how wide the white frame is.');
  if (ratio && (wantW || wantH)) {
    const need = Math.max(wantW, wantH * asp) * 1.05,
      nd = need * ratio;
    P(
      `To cover ${f1(wantW || wantH * asp)} × ${f1(wantH || wantW / asp)} ft, put the lens about <b>${f1(nd)} ft</b> from the wall.`,
    );
    if (maxD && nd > maxD)
      P(
        `You can only go back ${f1(maxD)} ft, which gives ${f1(maxD / ratio)} ft wide. Cover the most important part, or put the projector on the far side of the room.`,
        1,
      );
    const b = (picW / need) ** 2;
    P(
      b < 1
        ? `At that size the picture is ${f1(1 / b)}× dimmer than now. This projector is dim, so a smaller picture looks a lot better.`
        : `At that size the picture is ${f1(b)}× brighter than now.`,
      b < 0.6,
    );
  }
  const L = S.layers.filter(l => l.vis);
  if (L.length) {
    const pts = L.flatMap(l => l.p),
      xs = pts.map(p => p[0]),
      ys = pts.map(p => p[1]),
      x0 = Math.min(...xs),
      x1 = Math.max(...xs),
      y0 = Math.min(...ys),
      y1 = Math.max(...ys),
      used = Math.max(x1 - x0, y1 - y0),
      cx = (x0 + x1) / 2 - 0.5,
      cy = (y0 + y1) / 2 - 0.5,
      edge = x0 < 0.008 || y0 < 0.008 || x1 > 0.992 || y1 > 0.992;
    if (edge)
      P(
        `A shape touches the edge of the picture, so part of it may be cut off. Move the projector ${dist0 ? 'about ' + f1(dist0 * 0.12) + ' ft' : 'a little'} farther back, then map again.`,
        1,
      );
    else if (used < 0.72) {
      const nd = dist0 ? (dist0 * used) / 0.9 : 0;
      P(
        `Your shapes use only ${Math.round(used * 100)}% of the picture. ${nd ? `Move the projector about <b>${f1(dist0 - nd)} ft closer</b> (to ${f1(nd)} ft).` : 'Move the projector closer.'} Everything gets about ${f1((0.9 / used) ** 2)}× brighter and sharper.`,
      );
    } else P(`Your shapes use ${Math.round(used * 100)}% of the picture. That is a good fit.`);
    if (cx > 0.07) P('Your shapes sit on the right side. Turn the projector a little to the right.');
    if (cx < -0.07) P('Your shapes sit on the left side. Turn the projector a little to the left.');
    if (cy > 0.07) P('Your shapes sit low. Lower the projector a little. Do not tilt it.');
    if (cy < -0.07) P('Your shapes sit high. Stack something under the projector instead of tilting it.');
    drawCoach(x0, y0, x1, y1, cx, cy, edge);
  } else {
    P('Add shapes over the things you want to light, and this tells you where to move the projector.');
    drawCoach();
  }
  $('coachOut').innerHTML = out.join('');
}
function drawCoach(x0, y0, x1, y1, cx, cy, edge) {
  const c = $('coachCv'),
    g = c.getContext('2d'),
    w = c.width,
    h = c.height;
  g.fillStyle = '#000';
  g.fillRect(0, 0, w, h);
  g.strokeStyle = '#fff';
  g.lineWidth = 4;
  g.strokeRect(2, 2, w - 4, h - 4);
  S.layers
    .filter(l => l.vis)
    .forEach(L => {
      g.strokeStyle = '#9cb0b9';
      g.lineWidth = 2;
      g.beginPath();
      wallLoops(L, w, h).forEach(p => trace2(g, p, L.kind !== 'line'));
      g.stroke();
    });
  if (x0 === undefined) return;
  g.setLineDash([8, 6]);
  g.lineWidth = 3;
  g.strokeStyle = edge ? GO : ACC;
  g.strokeRect(x0 * w, y0 * h, (x1 - x0) * w, (y1 - y0) * h);
  g.setLineDash([]);
  const ar = (x, y, dx, dy, t) => {
    g.strokeStyle = g.fillStyle = GO;
    g.lineWidth = 5;
    g.beginPath();
    g.moveTo(x, y);
    g.lineTo(x + dx, y + dy);
    g.stroke();
    const a = Math.atan2(dy, dx);
    g.beginPath();
    g.moveTo(x + dx * 1.15, y + dy * 1.15);
    g.lineTo(x + dx - 14 * Math.cos(a - 0.5), y + dy - 14 * Math.sin(a - 0.5));
    g.lineTo(x + dx - 14 * Math.cos(a + 0.5), y + dy - 14 * Math.sin(a + 0.5));
    g.fill();
    g.font = '700 18px system-ui';
    g.textAlign = dx < 0 ? 'right' : 'left';
    g.fillText(t, x + dx * 1.2 + (dx < 0 ? -4 : 8), y + dy * 1.2 + (dy > 0 ? 18 : dy < 0 ? -6 : 6));
  };
  if (cx > 0.07) ar(w / 2, h / 2, 70, 0, 'aim right');
  if (cx < -0.07) ar(w / 2, h / 2, -70, 0, 'aim left');
  if (cy > 0.07) ar(w / 2, h / 2, 0, 60, 'lower');
  if (cy < -0.07) ar(w / 2, h / 2, 0, -60, 'raise');
  g.textAlign = 'left';
}

/* =============== start =============== */
$('newPill').onclick = () => location.reload();
// opened as a plain file: go to the server's address, where links, sound and the phone work
if (location.protocol === 'file:')
  fetch('http://127.0.0.1:8766/ping')
    .then(r => r.json())
    .then(j => {
      if (j.ok) location.replace('http://127.0.0.1:8766/');
    })
    .catch(() => {});
S.act = null;
S.photoShot = false;
S.multi = [];
// a finger that left the screen while the phone lost wifi must not keep pushing the water
let tcKey = '',
  tcAt = 0;
setInterval(() => {
  if (REMOTE || !S.touch || tool) return;
  const k = S.touch.join();
  if (k !== tcKey) {
    tcKey = k;
    tcAt = performance.now();
  } else if (performance.now() - tcAt > 6000) S.touch = null;
}, 1000);
(async () => {
  layoutUI();
  useLocal();
  setTab(small ? 'ly' : 'fx');
  refresh();
  kick();
  // after a reload, take the projector window back if it is still open
  if (!REMOTE && localStorage.getItem('wallmapper.out') === '1')
    setTimeout(() => {
      if (outWin) return;
      let w = null;
      try {
        w = window.open('', 'wallmapper_projector');
      } catch (e) {}
      if (!w) return;
      let st = 'new';
      try {
        st = w.document.body && w.document.body.dataset.wm === '1' ? 'ours' : 'new';
      } catch (e) {
        st = 'locked';
      }
      if (st === 'new') {
        try {
          w.close();
        } catch (e) {}
      } else openOut();
    }, 400);
  (await dbAll()).forEach(makeMedia);
  refresh();
  if (NET) {
    await listShared();
    netPull();
    setInterval(netPush, 70);
    setInterval(() => {
      if (net.ready) shareMedia();
    }, 700);
  }
  if (REMOTE) hint('You are controlling the wall from this phone.', 3000);
})();
/* for the tests and the browser console */
window.WM = {
  drawWall,
  get S() {
    return S;
  },
  set S(v) {
    S = v;
  },
  get O() {
    return O;
  },
  get act() {
    return act;
  },
  get mode() {
    return mode;
  },
  get tool() {
    return tool;
  },
  get view() {
    return view;
  },
  get drag() {
    return drag;
  },
  get wand() {
    return wand;
  },
  get tab() {
    return tab;
  },
  get PIC() {
    return PIC;
  },
  get RT() {
    return RT;
  },
  MEDIA,
  A,
  net,
  FX,
  FXL,
  SHOWS,
  BUILD,
  toS,
  frS,
  handles,
  wallLoops,
  refresh,
  save,
  setMode,
  setTab,
  add,
  applyFx,
  makeShow,
  addObj,
  pick,
  addScene,
  goScene,
  nextLook,
  undo,
  redo,
  findWhite,
  flatten,
  pools,
  wandAt,
  photoCv,
  qrMake,
  drawQr,
  layer,
  fix,
  frame,
  place,
  hom,
  hinv,
  warp,
  order4,
  boxFrom,
  mediaLayer,
  makeMedia,
  startTool,
  finishTool,
  colsOf,
  audioOn,
  tog,
  dup,
  delSel,
  zoomTo,
  packed,
  selL,
  selAll,
  openOut,
  useLocal,
  avg: () => avgMs,
};
