/* =============== core: saved state, shapes, mapping math, videos =============== */
const $ = id => document.getElementById(id);
const esc = s =>
  String(s == null ? '' : s).replace(
    /[&<>"']/g,
    c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c],
  );
const clamp = (v, a, b) => Math.max(a, Math.min(b, v)),
  lerp = (a, b, t) => a + (b - a) * t,
  num = (v, d) => (Number.isFinite(+v) && v !== null && v !== '' ? +v : d);
const uid = (p = 'L') => p + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
const J = x => JSON.parse(JSON.stringify(x));
const NET = location.protocol === 'http:',
  REMOTE = NET && !['127.0.0.1', 'localhost'].includes(location.hostname);
const FX = new Map(FXL.map(f => [f.id, f]));
const hex01 = h => {
  const n = parseInt(String(h).replace('#', ''), 16) || 0;
  return [((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255];
};
const toHex = c =>
  '#' +
  c
    .map(v =>
      Math.round(clamp(v, 0, 1) * 255)
        .toString(16)
        .padStart(2, '0'),
    )
    .join('');
const css01 = (c, a = 1) => `rgba(${c.map(v => Math.round(v * 255)).join(',')},${a})`;

/* ---------- colors of a layer: a color set, your own three, or the real ones ---------- */
const REAL = [
  [1, 0.5, 0.2],
  [1, 0.8, 0.3],
  [1, 1, 1],
];
function colsOf(L) {
  const D = FX.get(L.fx),
    id = L.pal || (D && D.pal) || '';
  if (id === 'mine' && L.cols) return { c: L.cols.map(hex01), on: 1, rain: 0 };
  const p = PALS[id];
  return p ? { c: p.c, on: 1, rain: p.r } : { c: REAL, on: 0, rain: 0 };
}

/* ---------- what a layer remembers ----------
   where it is: p (4 corners, 0..1 of the picture), ol (outline), bend, grid, fold, group, lock, solid
   how it looks: everything in LOOK0. Scenes keep a copy of the look only, so the mapping is shared. */
const LOOK0 = {
  vis: true,
  src: 'fx',
  fx: 'marble',
  pal: '',
  cols: null,
  k: null,
  speed: 1,
  size: 1,
  spread: null,
  text: 'HELLO',
  media: null,
  snd: false,
  vol: 1,
  fit: 'fill',
  zoom: 1,
  px: 0,
  py: 0,
  rot: 0,
  flipx: false,
  flipy: false,
  op: 1,
  bri: 1,
  con: 1,
  sat: 1,
  hue: 0,
  soft: 0,
  crush: 0,
  blend: 'normal',
  fl: null,
  bd: null,
  beat: true,
};
const LK = Object.keys(LOOK0);
const layer = (p, o = {}) =>
  Object.assign(
    {
      id: uid(),
      kind: 'shape',
      name: '',
      p,
      ol: null,
      bend: null,
      grid: null,
      fold: false,
      group: null,
      lock: false,
      solid: false,
    },
    J(LOOK0),
    o,
  );
const lookOf = L => {
  const o = {};
  LK.forEach(k => (o[k] = J(L[k] === undefined ? null : L[k])));
  return o;
};
const DEF = () => ({
  v: 1,
  name: 'My wall',
  layers: [],
  sel: null,
  multi: [],
  scenes: [],
  cur: null,
  auto: { on: false, sec: 12, what: 'looks', pal: true, beat: false },
  fade: 1.2,
  beatGlow: true,
  hero: false,
  outl: true,
  show: false,
  test: false,
  blackout: false,
  lightUp: false,
  snap: true,
  photo: null,
  photoShot: false,
  song: { id: null, on: false, vol: 1 },
  master: 1,
  mic: false,
  vol: 1,
  coach: {},
  touch: null,
  act: null,
});
const okP = p =>
  Array.isArray(p) &&
  p.length >= 2 &&
  p.every(q => Array.isArray(q) && Number.isFinite(q[0]) && Number.isFinite(q[1]));
function fixLayer(l) {
  if (!l || !okP(l.p)) return null;
  if (l.kind !== 'line' && l.p.length !== 4) return null;
  const r = layer(
    l.p.map(q => [clamp(q[0], -3, 4), clamp(q[1], -3, 4)]),
    l,
  );
  LK.forEach(k => {
    if (r[k] === undefined) r[k] = J(LOOK0[k]);
  });
  if (r.kind !== 'line') r.kind = 'shape';
  if (r.src === 'fx' && !FX.has(r.fx)) r.fx = 'marble';
  if (r.ol) {
    const o = r.ol,
      T = PRE[o.t];
    if (o.t && o.t !== 'own' && !T && !o.pts) r.ol = null;
    else if (T && T[1] && !(Array.isArray(o.pts) && o.pts.length > 2)) r.ol = { ...o, pts: T[1]() };
  }
  if (r.grid && (!Array.isArray(r.grid.d) || r.grid.d.length !== (r.grid.n + 1) * (r.grid.m + 1) * 2))
    r.grid = null;
  return r;
}
function fix(j) {
  const d = DEF();
  if (!j || !Array.isArray(j.layers)) return d;
  const r = Object.assign(d, j);
  r.layers = j.layers.map(fixLayer).filter(Boolean);
  r.scenes = (Array.isArray(j.scenes) ? j.scenes : []).filter(s => s && s.id && s.looks);
  r.auto = Object.assign(DEF().auto, j.auto || {});
  r.song = Object.assign(DEF().song, j.song || {});
  r.coach = j.coach || {};
  r.multi = Array.isArray(j.multi) ? j.multi : [];
  return r;
}
const KEY = 'wallmapper.cur',
  PKEY = 'wallmapper.saved';
let S = DEF(),
  PS = {};
try {
  S = fix(JSON.parse(localStorage.getItem(KEY) || 'null'));
} catch (e) {
  S = DEF();
}
try {
  PS = JSON.parse(localStorage.getItem(PKEY) || '{}') || {};
} catch (e) {
  PS = {};
}
S.show = false;
S.test = false;
S.blackout = false;
S.touch = null;
let saveT = 0,
  dirty = 0;
const saveNow = () => {
  try {
    localStorage.setItem(KEY, JSON.stringify(S));
  } catch (e) {}
};
const save = () => {
  dirty++;
  clearTimeout(saveT);
  saveT = setTimeout(saveNow, 250);
};
const byId = id => S.layers.find(l => l.id === id) || null,
  selL = () => byId(S.sel);
const selAll = () => {
  const a = S.layers.filter(l => l.id === S.sel || S.multi.includes(l.id));
  return a;
};
function pick(id, add) {
  if (add && id) {
    if (S.sel === id) {
      S.multi = S.multi.filter(x => x !== id);
      S.sel = S.multi.pop() || null;
    } else if (S.multi.includes(id)) S.multi = S.multi.filter(x => x !== id);
    else {
      if (S.sel) S.multi.push(S.sel);
      S.sel = id;
    }
  } else {
    S.sel = id;
    S.multi = [];
  }
}
/* ---------- undo and redo ---------- */
let hist = [],
  redoS = [],
  lastPush = 0,
  lastTag = '';
const snapS = () => JSON.stringify({ layers: S.layers, scenes: S.scenes, cur: S.cur });
function pushUndo(tag) {
  const n = performance.now();
  if (tag && tag === lastTag && n - lastPush < 900) {
    lastPush = n;
    return;
  }
  lastPush = n;
  lastTag = tag || '';
  hist.push(snapS());
  if (hist.length > 120) hist.shift();
  redoS = [];
}
function stepHist(from, to, msg) {
  const s = from.pop();
  if (!s) {
    hint(msg === 'Undone' ? 'Nothing to undo' : 'Nothing to redo', 1200);
    return;
  }
  to.push(snapS());
  const had = new Set(S.layers.map(l => l.id));
  Object.assign(S, JSON.parse(s));
  const back = S.layers.filter(l => !had.has(l.id)).map(l => l.id); // a shape that comes back is picked again
  if (back.length === 1 || (back.length && back.length < S.layers.length)) {
    S.sel = back[0];
    S.multi = back.slice(1);
  } else if (!selL()) {
    S.sel = null;
    S.multi = [];
  } else S.multi = S.multi.filter(i => S.layers.some(l => l.id === i));
  lastTag = '';
  refresh();
  save();
  hint(msg, 900);
}
const undo = () => stepHist(hist, redoS, 'Undone'),
  redo = () => stepHist(redoS, hist, 'Redone');

/* =============== mapping math =============== */
/* 4 corners (top left, top right, bottom right, bottom left) to a flat square and back */
function hom(P) {
  const [[x0, y0], [x1, y1], [x2, y2], [x3, y3]] = P,
    dx1 = x1 - x2,
    dx2 = x3 - x2,
    dy1 = y1 - y2,
    dy2 = y3 - y2,
    sx = x0 - x1 + x2 - x3,
    sy = y0 - y1 + y2 - y3,
    den = dx1 * dy2 - dx2 * dy1 || 1e-9,
    g = (sx * dy2 - dx2 * sy) / den,
    h = (dx1 * sy - sx * dy1) / den;
  return {
    a: x1 - x0 + g * x1,
    b: x3 - x0 + h * x3,
    c: x0,
    d: y1 - y0 + g * y1,
    e: y3 - y0 + h * y3,
    f: y0,
    g,
    h,
  };
}
const hp = (m, u, v) => {
  const w = m.g * u + m.h * v + 1;
  return [(m.a * u + m.b * v + m.c) / w, (m.d * u + m.e * v + m.f) / w];
};
function hinv(m, x, y) {
  const { a, b, c, d, e, f, g, h } = m,
    A = e - f * h,
    B = c * h - b,
    C = b * f - c * e,
    D = f * g - d,
    E = a - c * g,
    F = c * d - a * f,
    G = d * h - e * g,
    H = b * g - a * h,
    I = a * e - b * d,
    w = G * x + H * y + I || 1e-12;
  return [(A * x + B * y + C) / w, (D * x + E * y + F) / w];
}
/* bend: each side has 2 handles that sit on the curve, saved as offsets in the shape's own space */
function bendAt(q, s) {
  const i = 1 - s,
    b1 = 3 * i * i * s,
    b2 = 3 * i * s * s,
    c1 = 3 * b1 - 1.5 * b2,
    c2 = 3 * b2 - 1.5 * b1;
  return [q[0] * c1 + q[2] * c2, q[1] * c1 + q[3] * c2];
}
const cr = (a, b, c, d, t) =>
  0.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t * t * t);
function gridAt(g, fold, u, v) {
  const n = g.n,
    m = g.m,
    x = clamp(u, 0, 1) * n,
    y = clamp(v, 0, 1) * m,
    i = Math.min(n - 1, Math.floor(x)),
    j = Math.min(m - 1, Math.floor(y)),
    fx = x - i,
    fy = y - j,
    D = (a, b, k) => g.d[(b * (n + 1) + a) * 2 + k];
  if (fold)
    return [0, 1].map(k =>
      lerp(lerp(D(i, j, k), D(i + 1, j, k), fx), lerp(D(i, j + 1, k), D(i + 1, j + 1, k), fx), fy),
    );
  // past the ends the line carries on straight, so edges do not kink
  const X = (a, b, k) =>
      a < 0 ? 2 * D(0, b, k) - D(1, b, k) : a > n ? 2 * D(n, b, k) - D(n - 1, b, k) : D(a, b, k),
    Y = (a, b, k) =>
      b < 0 ? 2 * X(a, 0, k) - X(a, 1, k) : b > m ? 2 * X(a, m, k) - X(a, m - 1, k) : X(a, b, k);
  return [0, 1].map(k => {
    const r = [-1, 0, 1, 2].map(q =>
      cr(Y(i - 1, j + q, k), Y(i, j + q, k), Y(i + 1, j + q, k), Y(i + 2, j + q, k), fx),
    );
    return cr(r[0], r[1], r[2], r[3], fy);
  });
}
function warp(L, u, v) {
  let x = u,
    y = v;
  const b = L.bend,
    g = L.grid;
  if (b) {
    const t = bendAt(b.t, u),
      o = bendAt(b.b, u),
      l = bendAt(b.l, v),
      r = bendAt(b.r, v);
    x += (1 - v) * t[0] + v * o[0] + (1 - u) * l[0] + u * r[0];
    y += (1 - v) * t[1] + v * o[1] + (1 - u) * l[1] + u * r[1];
  }
  if (g) {
    const o = gridAt(g, L.fold, u, v);
    x += o[0];
    y += o[1];
  }
  return [x, y];
}
const toPx = (P, w, h) => P.map(q => [q[0] * w, q[1] * h]);
const place = (L, m, u, v) => {
  const q = L.bend || L.grid ? warp(L, u, v) : [u, v];
  return hp(m, q[0], q[1]);
};
const dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
const aspOf = P =>
  clamp((dist(P[0], P[1]) + dist(P[3], P[2])) / (dist(P[0], P[3]) + dist(P[1], P[2]) || 1), 0.05, 20);
const newBend = () => ({ t: [0, 0, 0, 0], r: [0, 0, 0, 0], b: [0, 0, 0, 0], l: [0, 0, 0, 0] });
const newGrid = (n, m) => ({ n, m, d: new Array((n + 1) * (m + 1) * 2).fill(0) });
/* change how many grid points there are without losing the warp */
function regrid(L, n, m) {
  const o = L.grid,
    g = newGrid(n, m);
  if (o)
    for (let j = 0; j <= m; j++)
      for (let i = 0; i <= n; i++) {
        const q = gridAt(o, L.fold, i / n, j / m);
        g.d[(j * (n + 1) + i) * 2] = q[0];
        g.d[(j * (n + 1) + i) * 2 + 1] = q[1];
      }
  L.grid = g;
}

/* ---------- outlines ----------
   A list of points in the shape's own space. Third number: 1 = round point, 0 = sharp. */
const ring = (n, f) => Array.from({ length: n }, (_, i) => f((i / n) * Math.PI * 2 - Math.PI / 2, i));
const PRE = {
  rect: ['Rectangle', null],
  ell: ['Circle', () => ring(12, a => [0.5 + 0.5 * Math.cos(a), 0.5 + 0.5 * Math.sin(a), 1])],
  arch: [
    'Arch door',
    () => [
      [0, 1, 0],
      [0, 0.36, 1],
      [0.067, 0.18, 1],
      [0.25, 0.048, 1],
      [0.5, 0, 1],
      [0.75, 0.048, 1],
      [0.933, 0.18, 1],
      [1, 0.36, 1],
      [1, 1, 0],
    ],
  ],
  tri: [
    'Triangle',
    () => [
      [0.5, 0, 0],
      [1, 1, 0],
      [0, 1, 0],
    ],
  ],
  dia: [
    'Diamond',
    () => [
      [0.5, 0, 0],
      [1, 0.5, 0],
      [0.5, 1, 0],
      [0, 0.5, 0],
    ],
  ],
  hex: [
    'Hexagon',
    () => [
      [0.25, 0, 0],
      [0.75, 0, 0],
      [1, 0.5, 0],
      [0.75, 1, 0],
      [0.25, 1, 0],
      [0, 0.5, 0],
    ],
  ],
  star: [
    'Star',
    () => {
      const p = ring(10, (a, i) => {
        const r = i % 2 ? 0.2 : 0.5;
        return [0.5 + r * Math.cos(a), 0.5 + r * Math.sin(a), 0];
      });
      const xs = p.map(q => q[0]),
        ys = p.map(q => q[1]),
        x0 = Math.min(...xs),
        x1 = Math.max(...xs),
        y0 = Math.min(...ys),
        y1 = Math.max(...ys);
      return p.map(q => [(q[0] - x0) / (x1 - x0), (q[1] - y0) / (y1 - y0), 0]);
    },
  ],
  heart: [
    'Heart',
    () => [
      [0.5, 0.26, 0],
      [0.62, 0.06, 1],
      [0.8, 0, 1],
      [0.96, 0.1, 1],
      [1, 0.3, 1],
      [0.93, 0.52, 1],
      [0.74, 0.78, 1],
      [0.5, 1, 0],
      [0.26, 0.78, 1],
      [0.07, 0.52, 1],
      [0, 0.3, 1],
      [0.04, 0.1, 1],
      [0.2, 0, 1],
      [0.38, 0.06, 1],
    ],
  ],
  house: [
    'House',
    () => [
      [0.5, 0, 0],
      [1, 0.42, 0],
      [1, 1, 0],
      [0, 1, 0],
      [0, 0.42, 0],
    ],
  ],
  tree: [
    'Tree',
    () => [
      [0.5, 0, 0],
      [0.74, 0.3, 0],
      [0.63, 0.3, 0],
      [0.87, 0.6, 0],
      [0.74, 0.6, 0],
      [1, 0.88, 0],
      [0.58, 0.88, 0],
      [0.58, 1, 0],
      [0.42, 1, 0],
      [0.42, 0.88, 0],
      [0, 0.88, 0],
      [0.26, 0.6, 0],
      [0.13, 0.6, 0],
      [0.37, 0.3, 0],
      [0.26, 0.3, 0],
    ],
  ],
  frame: ['Frame', null],
  text: ['Words', null],
};
/* smooth curve through the round points, straight lines between sharp ones */
function curve(pts, asp, closed = true) {
  const n = pts.length,
    q = pts.map(p => [p[0] * asp, p[1], p[2]]),
    out = [],
    T = i => {
      const a = q[(i - 1 + n) % n],
        b = q[(i + 1) % n],
        x = b[0] - a[0],
        y = b[1] - a[1],
        l = Math.hypot(x, y) || 1;
      return [x / l, y / l];
    };
  for (let i = 0; i < (closed ? n : n - 1); i++) {
    const a = q[i],
      b = q[(i + 1) % n];
    out.push([a[0] / asp, a[1]]);
    if (!a[2] && !b[2]) continue;
    const l = dist(a, b),
      ta = a[2] && (closed || i) ? T(i) : [(b[0] - a[0]) / (l || 1), (b[1] - a[1]) / (l || 1)],
      tb =
        b[2] && (closed || i + 1 < n - 1)
          ? T((i + 1) % n)
          : [(b[0] - a[0]) / (l || 1), (b[1] - a[1]) / (l || 1)],
      k = clamp(Math.ceil(l * 22), 3, 14);
    for (let s = 1; s < k; s++) {
      const t = s / k,
        t2 = t * t,
        t3 = t2 * t,
        h0 = 2 * t3 - 3 * t2 + 1,
        h1 = t3 - 2 * t2 + t,
        h2 = 3 * t2 - 2 * t3,
        h3 = t3 - t2;
      out.push([
        (h0 * a[0] + h1 * l * ta[0] + h2 * b[0] + h3 * l * tb[0]) / asp,
        h0 * a[1] + h1 * l * ta[1] + h2 * b[1] + h3 * l * tb[1],
      ]);
    }
  }
  if (!closed) out.push([pts[n - 1][0], pts[n - 1][1]]);
  return out;
}
/* round off sharp corners by r (part of the short side) */
function roundOff(pts, r, asp) {
  if (!(r > 0)) return pts;
  const s = Math.min(1, asp),
    R = r * s,
    n = pts.length,
    q = pts.map(p => [p[0] * asp, p[1]]),
    out = [];
  for (let i = 0; i < n; i++) {
    const a = q[(i - 1 + n) % n],
      b = q[i],
      c = q[(i + 1) % n],
      la = dist(a, b),
      lc = dist(b, c);
    if (la < 1e-6 || lc < 1e-6) {
      continue;
    }
    const ang = Math.acos(
      clamp(((a[0] - b[0]) * (c[0] - b[0]) + (a[1] - b[1]) * (c[1] - b[1])) / (la * lc), -1, 1),
    );
    if (ang > 2.7) {
      out.push([b[0] / asp, b[1]]);
      continue;
    }
    const d = Math.min(R / Math.tan(ang / 2), la * 0.5, lc * 0.5),
      p = [b[0] + ((a[0] - b[0]) / la) * d, b[1] + ((a[1] - b[1]) / la) * d],
      e = [b[0] + ((c[0] - b[0]) / lc) * d, b[1] + ((c[1] - b[1]) / lc) * d],
      k = (4 / 3) * Math.tan((Math.PI - ang) / 4) * Math.tan(ang / 2);
    for (let j = 0; j <= 8; j++) {
      const t = j / 8,
        i1 = 1 - t,
        A = i1 * i1 * i1,
        B = 3 * i1 * i1 * t,
        C = 3 * i1 * t * t,
        D = t * t * t,
        h1 = [p[0] + (b[0] - p[0]) * k, p[1] + (b[1] - p[1]) * k],
        h2 = [e[0] + (b[0] - e[0]) * k, e[1] + (b[1] - e[1]) * k];
      out.push([
        (A * p[0] + B * h1[0] + C * h2[0] + D * e[0]) / asp,
        A * p[1] + B * h1[1] + C * h2[1] + D * e[1],
      ]);
    }
  }
  return out.length > 2 ? out : pts;
}
const RECT = [
  [0, 0],
  [1, 0],
  [1, 1],
  [0, 1],
];
/* the outline as closed loops in the shape's own space (second loop = a hole) */
function loops(L, asp) {
  const o = L.ol;
  let a = RECT;
  if (o && o.pts) a = curve(o.pts, asp);
  if (o && o.r) a = roundOff(a, o.r, asp);
  if (o && o.t === 'frame') {
    const w = num(o.w, 0.12),
      s = Math.min(1, asp),
      x = clamp((w * s) / asp, 0.005, 0.49),
      y = clamp(w * s, 0.005, 0.49);
    let b = [
      [x, y],
      [1 - x, y],
      [1 - x, 1 - y],
      [x, 1 - y],
    ];
    if (o.r) b = roundOff(b, Math.max(0, o.r - w), ((1 - 2 * x) / (1 - 2 * y)) * asp);
    return [a, b];
  }
  return [a];
}
/* the same outline on the wall, in pixels. Long straight sides are cut up when the shape is bent */
function wallLoops(L, w, h) {
  if (L.kind === 'line') return [toPx(L.p, w, h)];
  const P = toPx(L.p, w, h),
    m = hom(P),
    asp = aspOf(P),
    bent = L.bend || L.grid;
  return loops(L, asp).map(lp => {
    const out = [];
    lp.forEach((q, i) => {
      out.push(place(L, m, q[0], q[1]));
      if (bent) {
        const r = lp[(i + 1) % lp.length],
          n = Math.min(28, Math.ceil(dist(q, r) * 24));
        for (let k = 1; k < n; k++) out.push(place(L, m, lerp(q[0], r[0], k / n), lerp(q[1], r[1], k / n)));
      }
    });
    return out;
  });
}
const inPoly = (pt, P) => {
  let c = false;
  for (let i = 0, j = P.length - 1; i < P.length; j = i++) {
    const [xi, yi] = P[i],
      [xj, yj] = P[j];
    if (yi > pt[1] !== yj > pt[1] && pt[0] < ((xj - xi) * (pt[1] - yi)) / (yj - yi) + xi) c = !c;
  }
  return c;
};
function segNear(p, a, b) {
  const dx = b[0] - a[0],
    dy = b[1] - a[1],
    l = dx * dx + dy * dy || 1,
    t = clamp(((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / l, 0, 1);
  return { t, d: Math.hypot(p[0] - a[0] - dx * t, p[1] - a[1] - dy * t) };
}
/* points drawn on the wall become a shape: its box gives the corners, the points give the outline */
function boxFrom(pts, o = {}, round = false) {
  if (pts.length === 4 && !round) {
    const q = order4(pts);
    if (q) return layer(q, o);
  }
  const xs = pts.map(q => q[0]),
    ys = pts.map(q => q[1]),
    x0 = Math.min(...xs),
    x1 = Math.max(...xs),
    y0 = Math.min(...ys),
    y1 = Math.max(...ys);
  if (x1 - x0 < 0.004 || y1 - y0 < 0.004 || pts.length < 3) return null;
  return layer(
    [
      [x0, y0],
      [x1, y0],
      [x1, y1],
      [x0, y1],
    ],
    {
      ...o,
      ol: { t: 'poly', pts: pts.map(q => [(q[0] - x0) / (x1 - x0), (q[1] - y0) / (y1 - y0), q[2] ? 1 : 0]) },
    },
  );
}
function order4(P) {
  // corners in the usual order; null when the four points do not make a fair box
  let a = 0;
  for (let i = 0; i < 4; i++) {
    const p = P[i],
      q = P[(i + 1) % 4];
    a += p[0] * q[1] - q[0] * p[1];
  }
  let q = a < 0 ? [...P].reverse() : [...P];
  for (let i = 0; i < 4; i++) {
    const p = q[i],
      r = q[(i + 1) % 4],
      t = q[(i + 2) % 4],
      c = (r[0] - p[0]) * (t[1] - r[1]) - (r[1] - p[1]) * (t[0] - r[0]);
    if (c <= 1e-7) return null;
  }
  let b = 0,
    bv = 9;
  q.forEach((p, i) => {
    const v = p[0] + p[1];
    if (v < bv) {
      bv = v;
      b = i;
    }
  });
  return [0, 1, 2, 3].map(i => q[(b + i) % 4].slice(0, 2));
}
/* after moving outline points: make the box hug them again so the picture always fills the outline */
function refit(L) {
  const o = L.ol;
  if (!o || !o.pts || L.bend || L.grid) return;
  const xs = o.pts.map(q => q[0]),
    ys = o.pts.map(q => q[1]),
    x0 = Math.min(...xs),
    x1 = Math.max(...xs),
    y0 = Math.min(...ys),
    y1 = Math.max(...ys);
  if (
    x1 - x0 < 0.02 ||
    y1 - y0 < 0.02 ||
    (Math.abs(x0) < 1e-4 && Math.abs(y0) < 1e-4 && Math.abs(x1 - 1) < 1e-4 && Math.abs(y1 - 1) < 1e-4)
  )
    return;
  const m = hom(L.p),
    c = [
      [x0, y0],
      [x1, y0],
      [x1, y1],
      [x0, y1],
    ];
  if (c.some(q => m.g * q[0] + m.h * q[1] + 1 <= 0.05)) return;
  L.p = c.map(q => hp(m, q[0], q[1]));
  o.pts = o.pts.map(q => [(q[0] - x0) / (x1 - x0), (q[1] - y0) / (y1 - y0), q[2]]);
}

/* =============== videos and photos (kept in this browser, shared through the server) =============== */
const MEDIA = new Map();
let dbP = null;
function db() {
  if (!dbP)
    dbP = new Promise((res, rej) => {
      try {
        const r = indexedDB.open('wallmapper', 1);
        r.onupgradeneeded = () => r.result.createObjectStore('media', { keyPath: 'id' });
        r.onsuccess = () => res(r.result);
        r.onerror = () => rej(r.error);
      } catch (e) {
        rej(e);
      }
    });
  return dbP;
}
async function dbPut(rec) {
  try {
    const d = await db();
    await new Promise((res, rej) => {
      const tx = d.transaction('media', 'readwrite');
      tx.objectStore('media').put(rec);
      tx.oncomplete = res;
      tx.onerror = () => rej(tx.error);
    });
  } catch (e) {
    hint('This clip works now but could not be saved for next time.');
  }
}
async function dbDel(id) {
  try {
    const d = await db();
    d.transaction('media', 'readwrite').objectStore('media').delete(id);
  } catch (e) {}
}
async function dbAll() {
  try {
    const d = await db();
    return await new Promise((res, rej) => {
      const q = d.transaction('media').objectStore('media').getAll();
      q.onsuccess = () => res(q.result);
      q.onerror = () => rej(q.error);
    });
  } catch (e) {
    return [];
  }
}
function setSrc(M, url) {
  M.src = url;
  M.fresh = true;
  if (M.type === 'video') {
    M.el.src = url;
    M.el.load();
  } else M.el.src = url;
}
function makeMedia(rec) {
  const M = {
    id: rec.id,
    name: rec.name || 'Video',
    type: rec.type || 'video',
    blob: rec.blob || null,
    url: rec.url || '',
    size: rec.size || (rec.blob ? rec.blob.size : 0),
    fresh: true,
    src: '',
    vol: 1,
  };
  if (M.type === 'video') {
    const v = document.createElement('video');
    v.loop = true;
    v.muted = true;
    v.playsInline = true;
    v.preload = 'auto';
    v.setAttribute('playsinline', '');
    M.el = v;
    if (v.requestVideoFrameCallback) {
      const f = () => {
        M.fresh = true;
        M.rvfc = true;
        v.requestVideoFrameCallback(f);
      };
      v.requestVideoFrameCallback(f);
    }
    v.addEventListener('loadeddata', () => {
      M.fresh = true;
      if (typeof renderLib === 'function') renderLib();
    });
  } else if (M.type === 'image') {
    M.el = new Image();
    M.el.onload = () => {
      M.fresh = true;
      if (typeof renderLib === 'function') renderLib();
    };
  } else {
    M.el = new Audio();
    M.el.loop = true;
    M.el.preload = 'auto';
  }
  MEDIA.set(M.id, M);
  if (M.blob) setSrc(M, URL.createObjectURL(M.blob));
  return M;
}
/* a shared video only starts loading once something uses it */
const wake = M => {
  if (!M.src && M.url) setSrc(M, M.url);
};
const mediaReady = M =>
  !!M &&
  (M.type === 'image'
    ? M.el.complete && M.el.naturalWidth > 0
    : M.type === 'video'
      ? M.el.readyState >= 2
      : true);
const mediaSize = M =>
  M.type === 'image'
    ? [M.el.naturalWidth, M.el.naturalHeight]
    : [M.el.videoWidth || 16, M.el.videoHeight || 9];
function dropMedia(id) {
  const M = MEDIA.get(id);
  if (!M) return;
  try {
    if (M.el.pause) {
      M.el.pause();
    }
  } catch (e) {}
  if (M.src.startsWith('blob:')) URL.revokeObjectURL(M.src);
  MEDIA.delete(id);
  dbDel(id);
}
async function addFiles(files, how = 'layer') {
  const into = how === 'swap' ? canTake() : [];
  let first = null;
  for (const f of files) {
    const nm = (f.name || '').toLowerCase(),
      type =
        f.type.startsWith('video') || /\.(mp4|mov|m4v|webm|mkv)$/.test(nm)
          ? 'video'
          : f.type.startsWith('image') || /\.(jpe?g|png|webp|gif|heic)$/.test(nm)
            ? 'image'
            : f.type.startsWith('audio') || /\.(mp3|m4a|wav|aac|ogg|flac)$/.test(nm)
              ? 'audio'
              : null;
    if (!type) {
      hint('That file is not a video, photo or song.');
      continue;
    }
    const rec = { id: 'M' + uid(), name: f.name || 'File', type, blob: f };
    makeMedia(rec);
    dbPut(rec);
    if (type === 'audio') {
      S.song = { id: rec.id, on: true, vol: S.song.vol };
      audioOn();
      hint('Playing ' + f.name);
      continue;
    }
    if (into.length && !first) first = rec;
    else mediaLayer(rec.id, type === 'video');
  }
  if (first) fillWith(into, first.id, first.type === 'video');
  refresh();
  save();
}
/* put a video in shapes that are already there */
function fillWith(a, id, sound) {
  pushUndo();
  a.forEach(L => {
    startMix(L);
    L.src = 'media';
    L.media = id;
    L.snd = false;
  });
  if (sound) soloSound(a[0]);
  S.sel = a[0].id;
  S.multi = a.slice(1).map(l => l.id);
  hint('It is in ' + nameOf(a[0]) + ' now. Undo brings the old look back.', 3000);
}
/* a new video goes in the middle of the wall in its own shape, so nothing looks stretched */
function mediaLayer(id, sound) {
  pushUndo();
  const n = (S.layers.filter(l => l.kind === 'shape' && l.src === 'media').length % 5) * 0.04,
    M = MEDIA.get(id),
    L = layer(
      [
        [0.25 + n, 0.22 + n],
        [0.75 + n, 0.22 + n],
        [0.75 + n, 0.72 + n],
        [0.25 + n, 0.72 + n],
      ],
      { src: 'media', media: id, snd: !!sound, name: '' },
    );
  S.layers.splice(topShape(), 0, L);
  pick(L.id);
  if (sound) soloSound(L);
  const go = () => {
    if (M && mediaReady(M)) {
      matchMedia2(L);
      save();
    } else if (byId(L.id)) setTimeout(go, 250);
  };
  go();
  return L;
}
/* give the shape the same proportions as its video */
function matchMedia2(L) {
  const M = MEDIA.get(L.media);
  if (!mediaReady(M)) return false;
  const [mw, mh] = mediaSize(M),
    ma = mw / mh,
    WA = wallAsp(),
    xs = L.p.map(q => q[0]),
    ys = L.p.map(q => q[1]),
    cx = (Math.min(...xs) + Math.max(...xs)) / 2,
    cy = (Math.min(...ys) + Math.max(...ys)) / 2;
  let w = Math.max(...xs) - Math.min(...xs),
    h = (w * WA) / ma;
  if (h > 0.9) {
    h = 0.9;
    w = (h * ma) / WA;
  }
  L.p = [
    [cx - w / 2, cy - h / 2],
    [cx + w / 2, cy - h / 2],
    [cx + w / 2, cy + h / 2],
    [cx - w / 2, cy + h / 2],
  ];
  L.zoom = 1;
  L.px = L.py = 0;
  L.rot = 0;
  return true;
}
const spanOf = (L, k) => Math.max(...L.p.map(q => q[k])) - Math.min(...L.p.map(q => q[k])),
  isWall = L =>
    L.kind === 'shape' &&
    !L.solid &&
    !(L.ol && L.ol.t === 'text') &&
    spanOf(L, 0) > 0.8 &&
    spanOf(L, 1) > 0.7;
/* new shapes go on top, so you always see what you just added. Only drawn black-out areas stay above them */
const topShape = () => {
  let i = S.layers.length;
  while (i > 0 && S.layers[i - 1].src === 'black' && /^Black/.test(S.layers[i - 1].name || 'Black')) i--;
  return i;
};
function soloSound(L) {
  S.layers.forEach(x => {
    if (x !== L && x.snd) x.snd = false;
  });
  if (S.song.on) S.song.on = false;
  L.snd = true;
  audioOn();
}
