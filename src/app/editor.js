/* =============== the editor: drag everything on the picture =============== */
const pv = $('pv'),
  pg = pv.getContext('2d'),
  ACC = '#7fd6ff',
  GO = '#ffd24a';
let stageKey = '',
  SW = 0,
  SHt = 0,
  DP = 1,
  PW = 100,
  PHt = 56,
  view = { z: 1, x: 0.5, y: 0.5 },
  mode = 'corners',
  tool = null,
  act = null,
  drag = null,
  hover = null,
  mouse = null,
  guides = [],
  pinch = null,
  noSnap = false,
  spaceDown = false;
const ptrs = new Map();
function fitStage() {
  const b = $('stage'),
    w = b.clientWidth,
    h = b.clientHeight,
    d = Math.min(2, devicePixelRatio || 1),
    a = wallAsp(),
    k = [w, h, d, a.toFixed(4)].join();
  if (k === stageKey) return;
  stageKey = k;
  SW = w;
  SHt = h;
  DP = d;
  pv.width = Math.max(1, Math.round(w * d));
  pv.height = Math.max(1, Math.round(h * d));
  pv.style.width = w + 'px';
  pv.style.height = h + 'px';
  const m = w < 560 ? 12 : 26;
  PW = Math.max(60, Math.min(w - 2 * m, (h - 2 * m) * a));
  PHt = PW / a;
}
const toS = q => [SW / 2 + (q[0] - view.x) * PW * view.z, SHt / 2 + (q[1] - view.y) * PHt * view.z];
const frS = s => [(s[0] - SW / 2) / (PW * view.z) + view.x, (s[1] - SHt / 2) / (PHt * view.z) + view.y];
function zoomTo(z, s) {
  z = clamp(z, 1, 12);
  const p = s || [SW / 2, SHt / 2],
    n = frS(p);
  view.z = z;
  if (z <= 1.001) {
    view = { z: 1, x: 0.5, y: 0.5 };
  } else {
    view.x = n[0] - (p[0] - SW / 2) / (PW * z);
    view.y = n[1] - (p[1] - SHt / 2) / (PHt * z);
    keepView();
  }
  zoomUI();
}
const keepView = () => {
  view.x = clamp(view.x, -0.1, 1.1);
  view.y = clamp(view.y, -0.1, 1.1);
};
const zoomUI = () => {
  $('zPct').textContent = Math.round(view.z * 100) + '%';
};
const okQuad = p => {
  let s = 0;
  for (let i = 0; i < 4; i++) {
    const a = p[i],
      b = p[(i + 1) % 4],
      c = p[(i + 2) % 4],
      k = (b[0] - a[0]) * (c[1] - b[1]) - (b[1] - a[1]) * (c[0] - b[0]);
    if (Math.abs(k) < 8e-6) return false;
    if (s && Math.sign(k) !== s) return false;
    s = Math.sign(k);
  }
  return true;
};

/* ---------- the handles you can grab in each mode ---------- */
const SIDE = { t: s => [s, 0], r: s => [1, s], b: s => [s, 1], l: s => [0, s] };
function handles(L) {
  const H = [];
  if (!L || L.lock) return H;
  if (L.kind === 'line') {
    L.p.forEach((q, i) => H.push({ k: 'c', i, q }));
    return H;
  }
  const m = hom(L.p),
    at = (u, v) => place(L, m, u, v);
  if (mode === 'pic') return H;
  if (mode === 'points' && L.ol && L.ol.pts) {
    const P = L.ol.pts,
      c = curve(P, rt(L).asp || 1);
    P.forEach((q, i) => H.push({ k: 'p', i, q: at(q[0], q[1]), rd: q[2] }));
    if (P.length < 48)
      P.forEach((q, i) => {
        const r = P[(i + 1) % P.length];
        let mid = [(q[0] + r[0]) / 2, (q[1] + r[1]) / 2];
        if (q[2] || r[2]) {
          const a = c.findIndex(z => dist(z, q) < 1e-6),
            e0 = c.findIndex(z => dist(z, r) < 1e-6),
            e = e0 > a ? e0 : c.length;
          if (a >= 0) mid = c[Math.round((a + e) / 2) % c.length];
        }
        H.push({ k: 'm', i, uv: mid, q: at(mid[0], mid[1]) });
      });
    return H;
  }
  L.p.forEach((q, i) => H.push({ k: 'c', i, q }));
  if (mode === 'bend')
    for (const s in SIDE)
      for (const j of [0, 1]) {
        const q = SIDE[s]((j + 1) / 3);
        H.push({ k: 'b', s, i: j, q: at(q[0], q[1]) });
      }
  else if (mode === 'grid' && L.grid) {
    const g = L.grid;
    for (let j = 0; j <= g.m; j++)
      for (let i = 0; i <= g.n; i++)
        if (!((i === 0 || i === g.n) && (j === 0 || j === g.m)))
          H.push({ k: 'g', i, j, q: at(i / g.n, j / g.m) });
  } else if (mode === 'corners') {
    [
      [0.5, 0],
      [1, 0.5],
      [0.5, 1],
      [0, 0.5],
    ].forEach((q, i) => H.push({ k: 'e', i, q: at(q[0], q[1]) }));
    const a = toS(at(0.5, 0)),
      b = toS(at(0.5, 1)),
      l = dist(a, b) || 1,
      k = REMOTE ? 40 : 32,
      s = [a[0] + ((a[0] - b[0]) / l) * k, a[1] + ((a[1] - b[1]) / l) * k];
    if (s[1] < 14) {
      s[1] = a[1] + k;
      s[0] = a[0];
    }
    H.push({ k: 'r', i: 0, q: frS(s), from: a });
  }
  return H;
}
const sameH = (a, b) => a && b && a.k === b.k && a.i === b.i && a.j === b.j && a.s === b.s;
function hitList(n) {
  const pt = [n[0] * VW, n[1] * VH],
    R = ((REMOTE ? 18 : 9) * VW) / (PW * view.z),
    out = [];
  [...S.layers]
    .filter(l => l.vis)
    .sort(
      (a, b) =>
        (b.src === 'black' && b.solid ? 1 : 0) - (a.src === 'black' && a.solid ? 1 : 0) ||
        S.layers.indexOf(b) - S.layers.indexOf(a),
    )
    .forEach(L => {
      const LP = wallLoops(L, VW, VH);
      if (L.kind === 'line') {
        const p = LP[0];
        for (let i = 0; i < p.length - 1; i++)
          if (segNear(pt, p[i], p[i + 1]).d < R) {
            out.push(L);
            break;
          }
        return;
      }
      if (inPoly(pt, LP[0])) out.push(L);
    });
  return out;
}
const areaOf = L => {
  if (L.kind === 'line') return 0;
  let a = 0;
  L.p.forEach((q, i) => {
    const r = L.p[(i + 1) % 4];
    a += q[0] * r[1] - r[0] * q[1];
  });
  return Math.abs(a / 2);
};
function hitLayer(n) {
  const a = hitList(n),
    f = a.filter(l => !l.lock),
    t = f[0] || a[0] || null,
    s = selL();
  return s && a.includes(s) && t && areaOf(s) <= areaOf(t) * 1.02 ? s : t;
}

/* ---------- lining up with other shapes ---------- */
function snapPt(q, skip, axes = true) {
  guides = [];
  if (!S.snap || noSnap) return q;
  const kx = PW * view.z,
    ky = PHt * view.z,
    pts = [];
  S.layers.forEach(L => {
    if (L.vis)
      L.p.forEach((c, i) => {
        if (!skip(L, i)) pts.push(c);
      });
  });
  let b = null,
    bd = REMOTE ? 12 : 9;
  pts.forEach(c => {
    const d = Math.hypot((c[0] - q[0]) * kx, (c[1] - q[1]) * ky);
    if (d < bd) {
      bd = d;
      b = c;
    }
  });
  if (b) {
    guides.push({ p: b });
    return b.slice();
  }
  if (!axes) return q;
  let x = q[0],
    y = q[1],
    dx = 5,
    dy = 5,
    gx = null,
    gy = null;
  [[0, 0], [1, 1], [0.5, 0.5], ...pts].forEach(c => {
    const a = Math.abs(c[0] - q[0]) * kx,
      e = Math.abs(c[1] - q[1]) * ky;
    if (a < dx) {
      dx = a;
      x = c[0];
      gx = c;
    }
    if (e < dy) {
      dy = e;
      y = c[1];
      gy = c;
    }
  });
  if (gx) guides.push({ x, c: gx });
  if (gy) guides.push({ y, c: gy });
  return [x, y];
}
/* find which spot in the shape's own space lands on a wall point (bends included) */
function unplace(L, m, q) {
  const t = hinv(m, q[0], q[1]);
  if (!L.bend && !L.grid) return t;
  let u = t.slice();
  for (let i = 0; i < 8; i++) {
    const w = warp(L, u[0], u[1]);
    u = [u[0] + t[0] - w[0], u[1] + t[1] - w[1]];
  }
  return u;
}
const GEO = ['p', 'ol', 'bend', 'grid', 'px', 'py'];
function startDrag(L, h, n, s) {
  const mv = S.layers.filter(
      l =>
        !l.lock &&
        (l === L || (L.group && l.group === L.group) || (h.k === 'move' && S.multi.includes(l.id))),
    ),
    d = { L, h, n0: n, s0: s, moved: false, mv, link: [] };
  // corners that sit on the same spot in a box move together
  const ln = i => {
    const c = L.p[i];
    S.layers.forEach(l => {
      if (l !== L && !l.lock && L.group && l.group === L.group)
        l.p.forEach((q, j) => {
          if (Math.hypot((q[0] - c[0]) * VW, (q[1] - c[1]) * VH) < 2.5) d.link.push([l, j, i]);
        });
    });
  };
  if (h.k === 'c') ln(h.i);
  if (h.k === 'e') {
    ln(h.i);
    ln((h.i + 1) % 4);
  }
  const all = new Set([L, ...mv, ...d.link.map(x => x[0])]);
  d.orig = [...all].map(l => [l, J(Object.fromEntries(GEO.map(k => [k, l[k]])))]);
  d.o = d.orig.find(x => x[0] === L)[1];
  return d;
}
const restore = d => d.orig.forEach(([l, o]) => GEO.forEach(k => (l[k] = J(o[k]))));
function applyDrag(d, n) {
  const { L, h, o } = d,
    dx = n[0] - d.n0[0],
    dy = n[1] - d.n0[1];
  restore(d);
  guides = [];
  if (h.k === 'move') {
    let ax = dx,
      ay = dy;
    if (S.snap && !noSnap && d.live) {
      let b = 99,
        g = [];
      const ids = new Set(d.mv);
      L.p.forEach(c => {
        const q = [c[0] + dx, c[1] + dy],
          r = snapPt(q, l => ids.has(l), L.p.length === 4);
        const e = Math.hypot((r[0] - q[0]) * PW, (r[1] - q[1]) * PHt);
        if (guides.length && e < b) {
          b = e;
          ax = dx + r[0] - q[0];
          ay = dy + r[1] - q[1];
          g = guides;
        }
      });
      guides = g;
    }
    d.mv.forEach(l => (l.p = l.p.map(q => [q[0] + ax, q[1] + ay])));
    return;
  }
  if (h.k === 'c') {
    let q = [o.p[h.i][0] + dx, o.p[h.i][1] + dy];
    if (d.live) q = snapPt(q, (l, i) => (l === L && i === h.i) || d.link.some(k => k[0] === l && k[1] === i));
    if (d.scale && L.kind !== 'line') {
      const a = o.p[(h.i + 2) % 4],
        c = o.p[h.i],
        k = clamp(
          ((q[0] - a[0]) * (c[0] - a[0]) * VW * VW + (q[1] - a[1]) * (c[1] - a[1]) * VH * VH) /
            (((c[0] - a[0]) * VW) ** 2 + ((c[1] - a[1]) * VH) ** 2 || 1),
          0.05,
          20,
        );
      L.p = o.p.map(p => [a[0] + (p[0] - a[0]) * k, a[1] + (p[1] - a[1]) * k]);
      return;
    }
    const p = L.p.map(z => z.slice());
    p[h.i] = q;
    if (L.kind !== 'line' && !okQuad(p)) {
      if (d.good) {
        L.p = J(d.good.p);
        d.link.forEach(([l, j], i) => (l.p[j] = d.good.l[i].slice()));
      }
      return;
    }
    L.p = p;
    d.link.forEach(([l, j]) => (l.p[j] = q.slice()));
    d.good = { p: J(p), l: d.link.map(() => q.slice()) };
    return;
  }
  if (h.k === 'e') {
    const i = h.i,
      j = (i + 1) % 4,
      p = L.p.map(z => z.slice());
    p[i] = [p[i][0] + dx, p[i][1] + dy];
    p[j] = [p[j][0] + dx, p[j][1] + dy];
    if (!okQuad(p)) {
      if (d.good) L.p = J(d.good.p);
      return;
    }
    L.p = p;
    d.link.forEach(([l, b, a]) => (l.p[b] = p[a].slice()));
    d.good = { p: J(p) };
    return;
  }
  if (h.k === 'r') {
    const xs = o.p.map(q => q[0] * VW),
      ys = o.p.map(q => q[1] * VH),
      cx = xs.reduce((a, b) => a + b) / 4,
      cy = ys.reduce((a, b) => a + b) / 4;
    let a = Math.atan2(n[1] * VH - cy, n[0] * VW - cx) - Math.atan2(d.n0[1] * VH - cy, d.n0[0] * VW - cx);
    if (S.snap && !noSnap) {
      const st = Math.PI / 12,
        r = Math.round(a / st) * st;
      if (Math.abs(a - r) < 0.035) a = r;
    }
    const c = Math.cos(a),
      s = Math.sin(a);
    d.mv.forEach(
      l =>
        (l.p = l.p.map(q => {
          const x = q[0] * VW - cx,
            y = q[1] * VH - cy;
          return [(cx + x * c - y * s) / VW, (cy + x * s + y * c) / VH];
        })),
    );
    d.deg = Math.round((a * 180) / Math.PI);
    return;
  }
  const m = hom(o.p),
    h0 = d.h0 || (d.h0 = h.q || [0, 0]),
    t = [h0[0] + dx, h0[1] + dy];
  if (h.k === 'b') {
    if (!L.bend) L.bend = newBend();
    const uv = hinv(m, t[0], t[1]),
      b = SIDE[h.s]((h.i + 1) / 3),
      g = L.grid ? gridAt(L.grid, L.fold, b[0], b[1]) : [0, 0];
    L.bend[h.s][h.i * 2] = clamp(uv[0] - b[0] - g[0], -1, 1);
    L.bend[h.s][h.i * 2 + 1] = clamp(uv[1] - b[1] - g[1], -1, 1);
    return;
  }
  if (h.k === 'g' && L.grid) {
    const g = L.grid,
      uv = hinv(m, t[0], t[1]),
      b = [h.i / g.n, h.j / g.m],
      k = (h.j * (g.n + 1) + h.i) * 2,
      w = L.bend ? warp({ bend: L.bend }, b[0], b[1]) : b;
    g.d[k] = clamp(uv[0] - w[0], -1, 1);
    g.d[k + 1] = clamp(uv[1] - w[1], -1, 1);
    return;
  }
  if (h.k === 'p' && L.ol && L.ol.pts) {
    let q = t;
    if (d.live) q = snapPt(t, l => l === L);
    let uv = unplace(L, m, q);
    if (L.bend || L.grid) uv = uv.map(v => clamp(v, 0, 1));
    L.ol.pts[h.i] = [clamp(uv[0], -4, 5), clamp(uv[1], -4, 5), L.ol.pts[h.i][2]];
    L.ol.t = 'poly';
    refit(L);
    return;
  }
  if (h.k === 'pic') {
    const M = MEDIA.get(L.media),
      a = unplace(L, m, d.n0),
      b = unplace(L, m, n),
      f = fitOf(
        { ...L, ...o },
        rt(L).asp,
        M && mediaReady(M) && M.type !== 'audio' ? mediaSize(M)[0] / mediaSize(M)[1] : 1,
      );
    L.px = clamp(o.px - (f.r[0] * (b[0] - a[0]) + f.r[1] * (b[1] - a[1])), -3, 3);
    L.py = clamp(o.py - (f.r[2] * (b[0] - a[0]) + f.r[3] * (b[1] - a[1])), -3, 3);
  }
}
/* arrow keys and the phone's arrow pad: tiny moves of the picked corner, or the whole shape */
function nudge(ax, ay, px) {
  const L = selL();
  if (!L) {
    hint('Pick a shape first', 1200);
    return;
  }
  if (L.lock) {
    hint('This one is locked. Tap the lock to unlock it.', 1800);
    return;
  }
  const w = REMOTE && net.wall ? net.wall.w || 1280 : VW,
    h = REMOTE && net.wall ? net.wall.h || 720 : VH;
  let hd = act && act.id === L.id && act.k ? handles(L).find(x => sameH(x, act)) : null;
  if (!hd) hd = { k: mode === 'pic' ? 'pic' : 'move', i: 0 };
  pushUndo('nudge');
  const d = startDrag(L, hd, [0.5, 0.5], [0, 0]);
  applyDrag(d, [0.5 + (ax * px) / w, 0.5 + (ay * px) / h]);
  guides = [];
  save();
}

/* ---------- drawing the editor ---------- */
const trace2 = (g, P, close = true) => {
  P.forEach((q, i) => (i ? g.lineTo(q[0], q[1]) : g.moveTo(q[0], q[1])));
  if (close) g.closePath();
};
function drawStage(t) {
  fitStage();
  const g = pg,
    Z = view.z,
    [X, Y] = toS([0, 0]),
    w = PW * Z,
    h = PHt * Z;
  g.setTransform(DP, 0, 0, DP, 0, 0);
  g.globalAlpha = 1;
  g.globalCompositeOperation = 'source-over';
  g.fillStyle = '#0b1013';
  g.fillRect(0, 0, SW, SHt);
  g.fillStyle = '#000';
  g.fillRect(X, Y, w, h);
  g.imageSmoothingEnabled = true;
  const ph = S.photo && S.photo.on !== false ? photoCv() : null;
  if (ph) {
    g.globalAlpha = num(S.photo.dim, 0.8);
    g.drawImage(ph, X, Y, w, h);
    g.globalAlpha = 1;
    if (!S.test && !coachOn) g.globalCompositeOperation = 'lighter';
  }
  if (O.gl) g.drawImage(O.glc, X, Y, w, h);
  if (wantTh) snapTh();
  g.globalCompositeOperation = 'source-over';
  if (S.hero && SH.length && !S.blackout) {
    g.save();
    g.translate(X, Y);
    g.scale(w / VW, h / VH);
    drawBlip(g, t);
    g.restore();
  }
  if (S.test || coachOn) g.drawImage(O.ovc, X, Y, w, h);
  g.strokeStyle = '#2b3a42';
  g.lineWidth = 1;
  g.strokeRect(X - 0.5, Y - 0.5, w + 1, h + 1);
  const off = P => P.map(q => [q[0] + X, q[1] + Y]),
    sel = selL(),
    many = new Set(selAll().map(l => l.id));
  if (!S.show || sel)
    S.layers.forEach(L => {
      if (!L.vis && L !== sel) return;
      const me = many.has(L.id),
        mate = sel && sel.group && L.group === sel.group,
        LP = wallLoops(L, w, h).map(off);
      g.beginPath();
      LP.forEach(p => trace2(g, p, L.kind !== 'line'));
      if (S.lightUp && me) {
        g.fillStyle = 'rgba(255,255,255,.45)';
        g.fill();
      }
      g.setLineDash(L.solid && !me ? [7, 5] : []);
      g.strokeStyle = 'rgba(0,0,0,.7)';
      g.lineWidth = me ? 5 : 3.5;
      g.stroke();
      g.strokeStyle = me
        ? ACC
        : mate
          ? 'rgba(127,214,255,.75)'
          : hover === L.id
            ? '#fff'
            : 'rgba(255,255,255,.62)';
      g.lineWidth = me ? 2.5 : 1.5;
      g.stroke();
      g.setLineDash([]);
      if (L.ol && L.ol.t === 'text' && me) {
        g.setLineDash([4, 4]);
        g.strokeStyle = 'rgba(127,214,255,.5)';
        g.lineWidth = 1;
        g.beginPath();
        trace2(g, off(toPx(L.p, w, h)));
        g.stroke();
        g.setLineDash([]);
      }
    });
  if (sel && !tool) {
    if (sel.kind !== 'line' && (mode === 'grid' || mode === 'bend'))
      drawWarp(g, sel, w, h, X, Y, 'rgba(127,214,255,.4)', 1);
    const T = REMOTE ? 1.25 : 1;
    handles(sel).forEach(H => {
      const q = toS(H.q),
        on = (drag && sameH(drag.h, H)) || (!drag && act && act.id === sel.id && sameH(act, H));
      g.lineWidth = 2;
      g.strokeStyle = ACC;
      g.fillStyle = on ? ACC : '#0b1013';
      g.beginPath();
      if (H.k === 'c') g.arc(q[0], q[1], (on ? 10 : 8) * T, 0, 7);
      else if (H.k === 'e') {
        const L2 = sel.p,
          a = toS(L2[H.i]),
          b = toS(L2[(H.i + 1) % 4]);
        if (dist(a, b) < 70) return;
        const an = Math.atan2(b[1] - a[1], b[0] - a[0]);
        g.save();
        g.translate(q[0], q[1]);
        g.rotate(an);
        g.beginPath();
        g.rect(-9 * T, -3.5 * T, 18 * T, 7 * T);
        g.fill();
        g.stroke();
        g.restore();
        return;
      } else if (H.k === 'r') {
        g.save();
        g.beginPath();
        g.moveTo(H.from[0], H.from[1]);
        g.lineTo(q[0], q[1]);
        g.lineWidth = 1.5;
        g.stroke();
        g.beginPath();
        g.arc(q[0], q[1], 7 * T, 0, 7);
        g.fill();
        g.stroke();
        g.beginPath();
        g.arc(q[0], q[1], 3 * T, -2.4, 1.6);
        g.strokeStyle = on ? '#0b1013' : ACC;
        g.stroke();
        g.restore();
        return;
      } else if (H.k === 'b') g.arc(q[0], q[1], (on ? 9 : 7) * T, 0, 7);
      else if (H.k === 'g') g.rect(q[0] - 5 * T, q[1] - 5 * T, 10 * T, 10 * T);
      else if (H.k === 'p') {
        if (H.rd) g.arc(q[0], q[1], 7 * T, 0, 7);
        else g.rect(q[0] - 6 * T, q[1] - 6 * T, 12 * T, 12 * T);
      } else if (H.k === 'm') {
        g.globalAlpha = 0.8;
        g.arc(q[0], q[1], 5 * T, 0, 7);
        g.fill();
        g.stroke();
        g.globalAlpha = 1;
        g.beginPath();
        g.moveTo(q[0] - 2.5, q[1]);
        g.lineTo(q[0] + 2.5, q[1]);
        g.moveTo(q[0], q[1] - 2.5);
        g.lineTo(q[0], q[1] + 2.5);
        g.stroke();
        return;
      }
      g.fill();
      g.stroke();
    });
    const nm = nameOf(sel),
      P = wallLoops(sel, w, h)[0].map(q => [q[0] + X, q[1] + Y]),
      cx = P.reduce((a, q) => a + q[0], 0) / P.length,
      cy =
        sel.kind === 'line'
          ? P.reduce((a, q) => a + q[1], 0) / P.length + 30
          : Math.max(...P.map(q => q[1])) - 28;
    if (!drag && mode !== 'grid' && !(sel.ol && sel.ol.t === 'text')) {
      g.font = '600 13px "Space Grotesk",system-ui,sans-serif';
      const tw = g.measureText(nm).width + 18;
      g.fillStyle = 'rgba(11,16,19,.82)';
      g.beginPath();
      g.roundRect(cx - tw / 2, cy - 12, tw, 24, 6);
      g.fill();
      g.fillStyle = '#fff';
      g.textAlign = 'center';
      g.textBaseline = 'middle';
      g.fillText(nm, cx, cy + 0.5);
    }
  }
  if (tool && tool.pts) {
    const Q = tool.pts.map(toS);
    if (mouse && !tool.free) Q.push(mouse);
    g.beginPath();
    trace2(g, Q, false);
    g.strokeStyle = 'rgba(0,0,0,.7)';
    g.lineWidth = 5;
    g.stroke();
    g.strokeStyle = GO;
    g.lineWidth = 2.5;
    g.stroke();
    tool.pts.forEach((q, i) => {
      if (tool.free && i) return;
      const s = toS(q);
      g.fillStyle = i ? '#fff' : GO;
      g.beginPath();
      g.arc(s[0], s[1], i ? 4 : 8, 0, 7);
      g.fill();
    });
  }
  guides.forEach(G => {
    g.strokeStyle = GO;
    g.lineWidth = 1;
    g.setLineDash([5, 4]);
    g.beginPath();
    if (G.p) {
      const s = toS(G.p);
      g.setLineDash([]);
      g.lineWidth = 2;
      g.arc(s[0], s[1], 14, 0, 7);
    } else if (G.x !== undefined) {
      const s = toS([G.x, 0]);
      g.moveTo(s[0], 0);
      g.lineTo(s[0], SHt);
    } else {
      const s = toS([0, G.y]);
      g.moveTo(0, s[1]);
      g.lineTo(SW, s[1]);
    }
    g.stroke();
    g.setLineDash([]);
  });
  if (drag && drag.moved && drag.h && !['move', 'pic', 'pan'].includes(drag.h.k) && mouse)
    drawLoupe(g, sel, ph);
  if (drag && drag.deg !== undefined && mouse) {
    g.font = '700 15px "Space Grotesk",system-ui';
    g.textAlign = 'left';
    g.fillStyle = '#fff';
    g.fillText(drag.deg + '°', mouse[0] + 18, mouse[1] - 14);
  }
}
/* the shape's own grid, so you can see how it bends */
function drawWarp(g, L, w, h, X, Y, col, lw) {
  const m = hom(toPx(L.p, w, h)),
    n = L.grid ? L.grid.n : 6,
    k = L.grid ? L.grid.m : 6;
  g.strokeStyle = col;
  g.lineWidth = lw;
  g.beginPath();
  const st = 20;
  for (let i = 0; i <= n; i++)
    for (let s = 0; s <= st; s++) {
      const q = place(L, m, i / n, s / st);
      if (s) {
        g.lineTo(q[0] + X, q[1] + Y);
      } else {
        g.moveTo(q[0] + X, q[1] + Y);
      }
    }
  for (let j = 0; j <= k; j++)
    for (let s = 0; s <= st; s++) {
      const q = place(L, m, s / st, j / k);
      if (s) {
        g.lineTo(q[0] + X, q[1] + Y);
      } else {
        g.moveTo(q[0] + X, q[1] + Y);
      }
    }
  g.stroke();
}
/* magnifier: shows the exact spot under your finger, four times bigger */
function drawLoupe(g, sel, ph) {
  const R = SW < 560 ? 58 : 84,
    k = 4,
    hd = handles(sel).find(x => sameH(x, drag.h)),
    q = hd ? toS(hd.q) : mouse,
    left = mouse[0] > SW / 2,
    cx = left ? R + 14 : SW - R - 14,
    cy = R + 14;
  g.save();
  g.beginPath();
  g.arc(cx, cy, R, 0, 7);
  g.fillStyle = '#000';
  g.fill();
  g.save();
  g.clip();
  g.translate(cx, cy);
  g.scale(k, k);
  g.translate(-q[0], -q[1]);
  const [X, Y] = toS([0, 0]),
    w = PW * view.z,
    h = PHt * view.z;
  g.fillStyle = '#0b1013';
  g.fillRect(-99, -99, SW + 200, SHt + 200);
  g.fillStyle = '#000';
  g.fillRect(X, Y, w, h);
  if (ph) {
    g.globalAlpha = num(S.photo.dim, 0.8);
    g.drawImage(ph, X, Y, w, h);
    g.globalAlpha = 1;
    g.globalCompositeOperation = 'lighter';
  }
  if (O.gl) g.drawImage(O.glc, X, Y, w, h);
  g.globalCompositeOperation = 'source-over';
  S.layers.forEach(L => {
    if (!L.vis) return;
    g.beginPath();
    wallLoops(L, w, h).forEach(p =>
      trace2(
        g,
        p.map(z => [z[0] + X, z[1] + Y]),
        L.kind !== 'line',
      ),
    );
    g.strokeStyle = L === sel ? ACC : 'rgba(255,255,255,.7)';
    g.lineWidth = (1.5 / k) * 1.4;
    g.stroke();
  });
  g.restore();
  g.strokeStyle = GO;
  g.lineWidth = 1.5;
  g.beginPath();
  g.moveTo(cx - R, cy);
  g.lineTo(cx - 7, cy);
  g.moveTo(cx + 7, cy);
  g.lineTo(cx + R, cy);
  g.moveTo(cx, cy - R);
  g.lineTo(cx, cy - 7);
  g.moveTo(cx, cy + 7);
  g.lineTo(cx, cy + R);
  g.stroke();
  g.strokeStyle = ACC;
  g.lineWidth = 2.5;
  g.beginPath();
  g.arc(cx, cy, R, 0, 7);
  g.stroke();
  g.restore();
}
/* ---------- what shows on the wall while you map ---------- */
function drawTest(g, w, h) {
  g.fillStyle = '#000';
  g.fillRect(0, 0, w, h);
  const s = h / 720;
  g.strokeStyle = 'rgba(255,255,255,.35)';
  g.lineWidth = 1.5 * s;
  g.beginPath();
  for (let i = 1; i < 8; i++) {
    g.moveTo((w * i) / 8, 0);
    g.lineTo((w * i) / 8, h);
    g.moveTo(0, (h * i) / 8);
    g.lineTo(w, (h * i) / 8);
  }
  g.stroke();
  g.strokeStyle = '#fff';
  g.lineWidth = 8 * s;
  g.strokeRect(4 * s, 4 * s, w - 8 * s, h - 8 * s);
  g.strokeStyle = ACC;
  g.lineWidth = 4 * s;
  g.beginPath();
  g.arc(w / 2, h / 2, h * 0.36, 0, 7);
  g.moveTo(w / 2 - 60 * s, h / 2);
  g.lineTo(w / 2 + 60 * s, h / 2);
  g.moveTo(w / 2, h / 2 - 60 * s);
  g.lineTo(w / 2, h / 2 + 60 * s);
  g.stroke();
  g.fillStyle = '#fff';
  g.font = `700 ${Math.round(28 * s)}px "Space Grotesk",sans-serif`;
  g.textBaseline = 'top';
  g.textAlign = 'left';
  g.fillText('TOP LEFT', 24 * s, 24 * s);
  g.textAlign = 'right';
  g.fillText('TOP RIGHT', w - 24 * s, 24 * s);
  g.textBaseline = 'bottom';
  g.fillText('BOTTOM RIGHT', w - 24 * s, h - 24 * s);
  g.textAlign = 'left';
  g.fillText('BOTTOM LEFT', 24 * s, h - 24 * s);
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.font = `600 ${Math.round(24 * s)}px "Space Grotesk",sans-serif`;
  g.fillText('The white frame is the whole picture', w / 2, h / 2 + 100 * s);
}
function drawWallMarks(g, w, h) {
  if (S.photoShot) {
    g.fillStyle = '#fff';
    g.fillRect(0, 0, w, h);
    return;
  }
  if (S.test || coachOn) {
    drawTest(g, w, h);
    return;
  }
  if (S.show || S.blackout) return;
  const s = h / 720,
    sel = selL(),
    many = new Set(selAll().map(l => l.id)),
    ui = REMOTE || !S.act ? { mode, act, drag: !!(drag && drag.moved) } : S.act;
  const path = L => {
    g.beginPath();
    wallLoops(L, w, h).forEach(p => trace2(g, p, L.kind !== 'line'));
  };
  if (S.lightUp)
    S.layers.forEach(L => {
      if (many.has(L.id) && L.kind !== 'line') {
        path(L);
        g.fillStyle = 'rgba(255,255,255,.45)';
        g.fill();
      }
    });
  if (!S.outl) return;
  S.layers.forEach(L => {
    if (!L.vis || many.has(L.id)) return;
    path(L);
    g.setLineDash(L.solid ? [14 * s, 9 * s] : []);
    g.strokeStyle = 'rgba(255,255,255,.8)';
    g.lineWidth = 3 * s;
    g.stroke();
    g.setLineDash([]);
  });
  selAll().forEach(L => {
    path(L);
    g.strokeStyle = '#4fc3ff';
    g.lineWidth = 5 * s;
    g.stroke();
  });
  if (!sel || sel.kind === 'line') return;
  const mineA = act && act.id === sel.id ? act : null,
    A0 = mineA || (ui.act && ui.act.id === sel.id ? ui.act : null),
    md = REMOTE ? mode : ui.mode || mode;
  if (
    md !== 'pic' &&
    (sel.bend || sel.grid || md === 'grid' || md === 'bend' || (drag && drag.moved) || ui.drag)
  )
    drawWarp(g, sel, w, h, 0, 0, 'rgba(255,255,255,.5)', 1.5 * s);
  toPx(sel.p, w, h).forEach((q, j) => {
    const on = A0 && A0.k === 'c' && A0.i === j;
    g.strokeStyle = '#4fc3ff';
    g.lineWidth = (on ? 6 : 3) * s;
    g.beginPath();
    g.arc(q[0], q[1], (on ? 20 : 13) * s, 0, 7);
    g.stroke();
    if (on) {
      g.strokeStyle = 'rgba(79,195,255,.75)';
      g.lineWidth = 1.5 * s;
      g.beginPath();
      g.moveTo(0, q[1]);
      g.lineTo(w, q[1]);
      g.moveTo(q[0], 0);
      g.lineTo(q[0], h);
      g.stroke();
    }
  });
}

/* ---------- mouse and touch ---------- */
const evS = e => {
  const b = pv.getBoundingClientRect();
  return [e.clientX - b.left, e.clientY - b.top];
};
function cancelDrag() {
  if (drag && drag.orig) {
    restore(drag);
  }
  drag = null;
  guides = [];
}
pv.addEventListener('pointerdown', e => {
  const s = evS(e);
  ptrs.set(e.pointerId, s);
  mouse = s;
  if (document.activeElement && document.activeElement !== document.body) document.activeElement.blur();
  if (ptrs.size === 2) {
    if (tool && tool.t === 'draw' && tool.pts.length && tool.down) {
      tool.pts.pop();
      tool.down = false;
    }
    cancelDrag();
    const a = [...ptrs.values()],
      c = [(a[0][0] + a[1][0]) / 2, (a[0][1] + a[1][1]) / 2];
    pinch = { d: dist(a[0], a[1]) || 1, z: view.z, n: frS(c) };
    return;
  }
  if (ptrs.size > 2) return;
  try {
    pv.setPointerCapture(e.pointerId);
  } catch (x) {}
  const n = frS(s),
    touch = e.pointerType === 'touch';
  noSnap = e.altKey;
  if (e.button === 1 || (e.button === 0 && spaceDown)) {
    drag = { h: { k: 'pan' }, s0: s, v: { ...view } };
    return;
  }
  if (e.button > 0) return;
  if (tool) {
    toolDown(n, s);
    return;
  }
  const sel = selL();
  let h = null,
    best = touch ? 30 : 14;
  if (sel)
    handles(sel).forEach(c => {
      const d = dist(toS(c.q), s) + (c.k === 'c' || c.k === 'p' ? -3 : c.k === 'm' || c.k === 'e' ? 4 : 0);
      if (d < best) {
        best = d;
        h = c;
      }
    });
  if (h && h.k === 'm') {
    pushUndo();
    sel.ol.pts.splice(h.i + 1, 0, [
      h.uv[0],
      h.uv[1],
      sel.ol.pts[h.i][2] && sel.ol.pts[(h.i + 1) % sel.ol.pts.length][2] ? 1 : 0,
    ]);
    sel.ol.t = 'poly';
    h = { k: 'p', i: h.i + 1, q: h.q };
    act = { id: sel.id, ...h };
    drag = startDrag(sel, h, n, s);
    drag.live = true;
    drag.pushed = true;
    save();
    return;
  }
  if (h) {
    act = { id: sel.id, k: h.k, i: h.i, j: h.j, s: h.s };
    drag = startDrag(sel, h, n, s);
    drag.live = true;
    drag.scale = e.shiftKey && h.k === 'c';
    return;
  }
  const L = hitLayer(n);
  if (!L) {
    pick(null);
    act = null;
    drag = { h: { k: 'pan' }, s0: s, v: { ...view } };
    refresh();
    save();
    return;
  }
  if (e.shiftKey || e.metaKey || e.ctrlKey) {
    pick(L.id, true);
    act = null;
    refresh();
    save();
    return;
  }
  const was = S.sel === L.id || S.multi.includes(L.id);
  if (!was) pick(L.id);
  act = { id: L.id, k: null, i: 0 };
  if (!L.lock && (was || areaOf(L) < 0.55)) {
    drag = startDrag(L, { k: mode === 'pic' && L.src === 'media' ? 'pic' : 'move', i: 0 }, n, s);
    drag.live = true;
  }
  if (!was) {
    refresh();
    save();
  }
});
pv.addEventListener('pointermove', e => {
  const s = evS(e);
  mouse = s;
  noSnap = e.altKey;
  if (ptrs.has(e.pointerId)) ptrs.set(e.pointerId, s);
  if (pinch && ptrs.size >= 2) {
    const a = [...ptrs.values()],
      c = [(a[0][0] + a[1][0]) / 2, (a[0][1] + a[1][1]) / 2],
      z = clamp((pinch.z * dist(a[0], a[1])) / pinch.d, 1, 12);
    view.z = z;
    view.x = pinch.n[0] - (c[0] - SW / 2) / (PW * z);
    view.y = pinch.n[1] - (c[1] - SHt / 2) / (PHt * z);
    if (z <= 1.01) view = { z: 1, x: 0.5, y: 0.5 };
    keepView();
    zoomUI();
    return;
  }
  const n = frS(s);
  if (tool) {
    toolMove(n, s, e);
    return;
  }
  if (!drag) {
    if (e.pointerType === 'mouse') {
      const sel = selL();
      let c = 'default';
      if (sel && handles(sel).some(H => dist(toS(H.q), s) < 14)) c = 'grab';
      else {
        const L = hitLayer(n);
        hover = L ? L.id : null;
        if (L) c = mode === 'pic' && L === sel ? 'grab' : 'move';
      }
      pv.style.cursor = c;
    }
    return;
  }
  if (drag.h.k === 'pan') {
    if (view.z > 1) {
      view.x = drag.v.x - (s[0] - drag.s0[0]) / (PW * view.z);
      view.y = drag.v.y - (s[1] - drag.s0[1]) / (PHt * view.z);
      keepView();
    }
    return;
  }
  if (!drag.moved) {
    if (dist(s, drag.s0) < (e.pointerType === 'touch' ? 6 : 3)) return;
    drag.moved = true;
    if (!drag.pushed) pushUndo();
    drag.s0 = s;
    pv.style.cursor = 'grabbing';
  }
  applyDrag(drag, n);
  save();
});
function endPtr(e) {
  ptrs.delete(e.pointerId);
  if (pinch) {
    if (ptrs.size < 2) pinch = null;
    if (ptrs.size) return;
    drag = null;
    return;
  }
  if (tool) {
    toolUp();
    return;
  }
  const d = drag;
  drag = null;
  guides = [];
  if (d && d.moved) {
    pv.style.cursor = 'grab';
    refresh();
    save();
  } else if (d && d.pushed) {
    refresh();
    save();
  }
}
pv.addEventListener('pointerup', endPtr);
pv.addEventListener('pointercancel', endPtr);
pv.addEventListener('pointerleave', () => {
  if (!drag) {
    mouse = null;
    hover = null;
  }
});
pv.addEventListener('dblclick', e => {
  if (tool) {
    if (tool.pts) finishTool();
    return;
  }
  const s = evS(e),
    L = selL();
  if (L && mode === 'points' && L.ol && L.ol.pts) {
    const h = handles(L)
      .filter(c => c.k === 'p')
      .find(c => dist(toS(c.q), s) < 16);
    if (h) {
      pushUndo();
      const q = L.ol.pts[h.i];
      q[2] = q[2] ? 0 : 1;
      L.ol.t = 'poly';
      refit(L);
      refresh();
      save();
      return;
    }
  }
  if (view.z > 1 && !hitLayer(frS(s))) zoomTo(1);
});
pv.addEventListener('contextmenu', e => e.preventDefault());
$('stage').addEventListener(
  'wheel',
  e => {
    e.preventDefault();
    const s = evS(e),
      L = selL();
    if (mode === 'pic' && L && L.src === 'media' && !tool) {
      pushUndo('zoom');
      L.zoom = clamp((L.zoom || 1) * Math.exp(-e.deltaY * (e.ctrlKey ? 0.01 : 0.002)), 0.2, 8);
      syncProps();
      save();
      return;
    }
    if (e.ctrlKey || e.metaKey || (Math.abs(e.deltaY) >= 90 && !e.deltaX && view.z === 1)) {
      zoomTo(view.z * Math.exp(-e.deltaY * (e.ctrlKey ? 0.01 : 0.0016)), s);
      return;
    }
    if (view.z > 1) {
      view.x += e.deltaX / (PW * view.z);
      view.y += e.deltaY / (PHt * view.z);
      keepView();
    }
  },
  { passive: false },
);
/* phones fire their own page zoom on double tap: this keeps the picture still */
['gesturestart', 'gesturechange'].forEach(v => $('stage').addEventListener(v, e => e.preventDefault()));

/* ---------- tools: draw an outline, a light line, tap the photo, touch the water ---------- */
function startTool(t, make) {
  tool = { t, make, pts: t === 'draw' || t === 'line' ? [] : null };
  if (tool.pts) pick(null);
  drag = null;
  pv.style.cursor = 'crosshair';
  $('toolMsg').textContent =
    t === 'draw'
      ? REMOTE
        ? 'Tap around the thing, or draw around it with your finger.'
        : 'Click around the thing, or hold and draw around it.'
      : t === 'line'
        ? 'Tap along the edge you want to light up, then press Done.'
        : t === 'wand'
          ? 'Tap a thing in the photo and it gets outlined.'
          : 'Touch the picture. Water, smoke and fire react.';
  $('toolBar').hidden = false;
  $('toolDone').textContent = t === 'wand' || t === 'touch' ? 'Finished' : 'Done';
  $('toolCancel').hidden = !tool.pts;
  if (tool.pts) editingQuiet();
  refresh();
}
const editingQuiet = () => {
  S.show = false;
  S.outl = true;
  S.test = false;
  S.blackout = false;
  syncTop();
};
function endTool() {
  tool = null;
  $('toolBar').hidden = true;
  pv.style.cursor = 'default';
  if (S.touch) {
    S.touch = null;
    save();
  }
  refresh();
}
function toolDown(n, s) {
  if (tool.t === 'wand') {
    wandAt(n);
    return;
  }
  if (tool.t === 'touch') {
    tool.down = true;
    touchAt(n);
    return;
  }
  const f = tool.pts[0];
  if (tool.t === 'draw' && tool.pts.length >= 3 && dist(toS(f), s) < (REMOTE ? 26 : 14)) {
    finishTool();
    return;
  }
  tool.pts.push([n[0], n[1], 0]);
  tool.down = true;
  tool.s0 = s;
  tool.n0 = tool.pts.length - 1;
}
function toolMove(n, s) {
  if (tool.t === 'touch') {
    touchAt(n);
    return;
  }
  if (!tool.down || tool.t !== 'draw') return;
  if (!tool.free) {
    if (dist(s, tool.s0) < 8) return;
    tool.free = true;
  }
  const l = tool.pts[tool.pts.length - 1];
  if (dist(toS(l), s) > 4) tool.pts.push([n[0], n[1], 0]);
}
function toolUp() {
  if (tool.t === 'touch') {
    tool.down = false;
    S.touch = null;
    save();
    return;
  }
  if (!tool.down) return;
  tool.down = false;
  if (tool.free) {
    tool.free = false;
    const st = tool.pts.splice(tool.n0),
      q = simplify(
        st.map(p => [p[0] * VW, p[1] * VH]),
        (VW / PW / view.z) * 3,
      ).map(p => [p[0] / VW, p[1] / VH]);
    tool.pts.push(...q.map(p => [p[0], p[1], 2]));
    if (tool.pts.length >= 3 && dist(toS(tool.pts[0]), toS(tool.pts[tool.pts.length - 1])) < 60) {
      tool.pts.pop();
      finishTool();
    }
  }
}
/* decide which drawn points are sharp corners and which are part of a curve */
const softPts = P =>
  P.map((b, i) => {
    const n = P.length,
      a = P[(i - 1 + n) % n],
      c = P[(i + 1) % n],
      x1 = (b[0] - a[0]) * VW,
      y1 = (b[1] - a[1]) * VH,
      x2 = (c[0] - b[0]) * VW,
      y2 = (c[1] - b[1]) * VH;
    return [b[0], b[1], (x1 * x2 + y1 * y2) / (Math.hypot(x1, y1) * Math.hypot(x2, y2) || 1) < 0.5 ? 0 : 1];
  });
function touchAt(n) {
  const L = hitList(n).find(l => l.kind === 'shape' && l.src === 'fx');
  if (!L) return;
  if (isWide(L)) S.touch = [clamp(n[0], 0, 1), clamp(1 - n[1], 0, 1)];
  else {
    const u = unplace(L, hom(L.p), n);
    S.touch = [clamp(u[0], 0, 1), clamp(1 - u[1], 0, 1), L.id];
  }
  if (REMOTE) save();
}
/* keep only the points that matter */
function simplify(P, tol) {
  if (P.length < 3) return P;
  const keep = new Uint8Array(P.length);
  keep[0] = keep[P.length - 1] = 1;
  const st = [[0, P.length - 1]];
  while (st.length) {
    const [a, b] = st.pop();
    let m = 0,
      k = -1;
    for (let i = a + 1; i < b; i++) {
      const d = segNear(P[i], P[a], P[b]).d;
      if (d > m) {
        m = d;
        k = i;
      }
    }
    if (m > tol) {
      keep[k] = 1;
      st.push([a, k], [k, b]);
    }
  }
  return P.filter((_, i) => keep[i]);
}
function finishTool() {
  const T = tool;
  if (!T) return;
  if (!T.pts) {
    endTool();
    return;
  }
  const P = T.pts;
  if (P.some(p => p[2] === 2)) {
    const s = softPts(P);
    P.forEach((p, i) => {
      if (p[2] === 2) p[2] = s[i][2];
    });
  }
  tool = null;
  $('toolBar').hidden = true;
  pv.style.cursor = 'default';
  let L = null;
  if (T.t === 'line') {
    if (P.length >= 2)
      L = layer(
        P.map(q => [q[0], q[1]]),
        { kind: 'line', src: 'none', bd: { st: 'comet', c: '#7fd6ff', w: 1, sp: 1 } },
      );
  } else {
    L = boxFrom(
      P,
      T.make === 'mask' ? { src: 'black', solid: true, name: 'Black shape' } : newLook(),
      P.some(q => q[2]),
    );
  }
  if (!L) {
    hint(T.t === 'line' ? 'A line needs at least 2 points.' : 'That was too small. Try again.', 2500);
    refresh();
    return;
  }
  pushUndo();
  if (L.kind === 'line' || L.solid) S.layers.push(L);
  else S.layers.splice(topShape(), 0, L);
  pick(L.id);
  act = { id: L.id, k: null, i: 0 };
  setMode(L.ol ? 'points' : 'corners', true);
  refresh();
  save();
}
$('toolDone').onclick = finishTool;
$('toolCancel').onclick = () => {
  tool = null;
  endTool();
};

/* ---------- modes ---------- */
const MODES = [
  ['corners', 'Corners', 'Drag the 4 corners. The bars move a whole side.'],
  ['bend', 'Bend', 'Pull the round dots to curve a side, for round or bumpy things.'],
  ['grid', 'Grid', 'Pull any square to match a surface that is not flat.'],
  ['points', 'Outline', 'Drag points, tap + to add one. Double-tap a point to make it round or sharp.'],
  ['pic', 'Picture', 'Drag the video inside its shape. Scroll to zoom it.'],
];
function setMode(m, quiet) {
  mode = m;
  const L = selL();
  if (L && L.kind === 'shape') {
    if (m === 'grid' && !L.grid) {
      if (!quiet) pushUndo();
      regrid(L, 3, 3);
    }
    if (m === 'points' && (!L.ol || !L.ol.pts)) {
      if (L.ol && (L.ol.t === 'text' || L.ol.t === 'frame')) {
        mode = 'corners';
        hint('Words and frames use the 4 corners. Pick another outline to move points.', 3500);
      } else {
        if (!quiet) pushUndo();
        L.ol = { t: 'poly', pts: RECT.map(q => [q[0], q[1], 0]), r: L.ol ? L.ol.r : 0 };
      }
    }
  }
  act = L ? { id: L.id, k: null, i: 0 } : null;
  syncMode();
  if (!quiet) {
    refresh();
    save();
  }
}
function syncMode() {
  const L = selL(),
    sh = !!L && L.kind === 'shape';
  $('modes')
    .querySelectorAll('button')
    .forEach(b => {
      b.setAttribute('aria-pressed', b.dataset.m === mode);
      b.disabled = !sh || (b.dataset.m === 'pic' && L.src !== 'media');
    });
  if (mode === 'pic' && (!sh || L.src !== 'media')) mode = 'corners';
  $('gridOpts').hidden = !(sh && mode === 'grid');
  $('bendOpts').hidden = !(sh && mode === 'bend');
  $('ptOpts').hidden = !(sh && mode === 'points');
  if (sh && L.grid)
    $('gridOpts')
      .querySelectorAll('[data-g]')
      .forEach(b => b.setAttribute('aria-pressed', +b.dataset.g === L.grid.n));
  $('foldBtn').setAttribute('aria-pressed', !!(L && L.fold));
  $('tip').textContent = tool
    ? ''
    : !L
      ? S.layers.length
        ? 'Tap a shape to change it.'
        : ''
      : L.lock
        ? 'Locked. Tap the lock in the list to move it.'
        : L.kind === 'line'
          ? 'Drag the ends of the line.'
          : MODES.find(m => m[0] === mode)[2];
}
