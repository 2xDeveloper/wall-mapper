/* =============== a photo of the real wall, lined up with what the projector shows =============== */
let phCanvas = null,
  phKey = '',
  phIm = null,
  phPins = null,
  phDrag = -1,
  phSee = [0, 0];
/* the photo, flattened so it looks like the wall seen from the projector */
function photoCv() {
  const p = S.photo;
  if (!p || !p.id || !p.c) return null;
  const M = MEDIA.get(p.id);
  if (!M) return null;
  wake(M);
  if (!mediaReady(M)) return null;
  const h = Math.round(1280 / wallAsp()),
    key = [p.id, JSON.stringify(p.c), h, M.src].join();
  if (key === phKey) return phCanvas;
  phKey = key;
  phCanvas = flatten(M.el, p.c, 1280, h);
  return phCanvas;
}
function pixelsOf(el, max) {
  const w = el.naturalWidth || el.width,
    h = el.naturalHeight || el.height,
    k = Math.min(1, max / Math.max(w, h)),
    c = document.createElement('canvas');
  c.width = Math.max(1, Math.round(w * k));
  c.height = Math.max(1, Math.round(h * k));
  const g = c.getContext('2d', { willReadFrequently: true });
  g.imageSmoothingQuality = 'high';
  g.drawImage(el, 0, 0, c.width, c.height);
  return { w: c.width, h: c.height, d: g.getImageData(0, 0, c.width, c.height).data };
}
function flatten(el, c, w, h) {
  const s = pixelsOf(el, 2200),
    o = document.createElement('canvas');
  o.width = w;
  o.height = h;
  const g = o.getContext('2d', { willReadFrequently: true }),
    I = g.createImageData(w, h),
    d = I.data,
    m = hom(c),
    D = s.d,
    W = s.w,
    H = s.h;
  let j = 0;
  for (let y = 0; y < h; y++) {
    const v = (y + 0.5) / h;
    for (let x = 0; x < w; x++, j += 4) {
      const u = (x + 0.5) / w,
        z = m.g * u + m.h * v + 1,
        fx = ((m.a * u + m.b * v + m.c) / z) * W - 0.5,
        fy = ((m.d * u + m.e * v + m.f) / z) * H - 0.5,
        x0 = Math.floor(fx),
        y0 = Math.floor(fy);
      d[j + 3] = 255;
      if (x0 < 0 || y0 < 0 || x0 >= W - 1 || y0 >= H - 1) continue;
      const a = fx - x0,
        b = fy - y0,
        i = (y0 * W + x0) * 4,
        k = i + W * 4;
      for (let q = 0; q < 3; q++)
        d[j + q] =
          (D[i + q] * (1 - a) + D[i + 4 + q] * a) * (1 - b) + (D[k + q] * (1 - a) + D[k + 4 + q] * a) * b;
    }
  }
  g.putImageData(I, 0, 0);
  return o;
}

/* ---------- picture reading helpers ---------- */
const polyArea = P => {
  let a = 0;
  P.forEach((p, i) => {
    const q = P[(i + 1) % P.length];
    a += p[0] * q[1] - q[0] * p[1];
  });
  return a / 2;
};
function hullOf(P) {
  P = [...P].sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  const c = (o, a, b) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]),
    lo = [],
    up = [];
  for (const p of P) {
    while (lo.length > 1 && c(lo[lo.length - 2], lo[lo.length - 1], p) <= 0) lo.pop();
    lo.push(p);
  }
  for (let i = P.length - 1; i >= 0; i--) {
    const p = P[i];
    while (up.length > 1 && c(up[up.length - 2], up[up.length - 1], p) <= 0) up.pop();
    up.push(p);
  }
  lo.pop();
  up.pop();
  return lo.concat(up);
}
const cross = (a, b, c, d) => {
  const x1 = b[0] - a[0],
    y1 = b[1] - a[1],
    x2 = d[0] - c[0],
    y2 = d[1] - c[1],
    k = x1 * y2 - y1 * x2;
  if (Math.abs(k) < 1e-9) return null;
  const t = ((c[0] - a[0]) * y2 - (c[1] - a[1]) * x2) / k;
  return [a[0] + x1 * t, a[1] + y1 * t, t, ((c[0] - a[0]) * y1 - (c[1] - a[1]) * x1) / k];
};
/* drop the least important side again and again until only 4 are left */
function fourSides(H) {
  let P = H.map(p => p.slice(0, 2));
  while (P.length > 4) {
    const n = P.length;
    let b = 1e18,
      bi = -1,
      bx = null;
    for (let i = 0; i < n; i++) {
      const a = P[(i - 1 + n) % n],
        p = P[i],
        q = P[(i + 1) % n],
        r = P[(i + 2) % n],
        x = cross(a, p, r, q);
      if (!x || x[2] < 1 || x[3] < 1) continue;
      const e = Math.abs(polyArea([p, x, q]));
      if (e < b) {
        b = e;
        bi = i;
        bx = x;
      }
    }
    if (bi < 0) return null;
    const j = (bi + 1) % n;
    P[bi] = [bx[0], bx[1]];
    P.splice(j, 1);
  }
  return P.length === 4 ? P : null;
}
/* biggest connected piece of a mask, as a new mask */
function biggest(m, w, h) {
  const id = new Int32Array(w * h),
    st = new Int32Array(w * h);
  let best = 0,
    bn = 0,
    n = 0;
  for (let i = 0; i < w * h; i++) {
    if (!m[i] || id[i]) continue;
    let t = 0,
      c = 0;
    st[t++] = i;
    id[i] = ++n;
    while (t) {
      const p = st[--t],
        x = p % w;
      c++;
      if (x > 0 && m[p - 1] && !id[p - 1]) {
        id[p - 1] = n;
        st[t++] = p - 1;
      }
      if (x < w - 1 && m[p + 1] && !id[p + 1]) {
        id[p + 1] = n;
        st[t++] = p + 1;
      }
      if (p >= w && m[p - w] && !id[p - w]) {
        id[p - w] = n;
        st[t++] = p - w;
      }
      if (p < w * (h - 1) && m[p + w] && !id[p + w]) {
        id[p + w] = n;
        st[t++] = p + w;
      }
    }
    if (c > bn) {
      bn = c;
      best = n;
    }
  }
  const o = new Uint8Array(w * h);
  for (let i = 0; i < w * h; i++) o[i] = best && id[i] === best ? 1 : 0;
  return { m: o, n: bn };
}
const edgeOf = (m, w, h) => {
  const P = [];
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      const i = y * w + x;
      if (
        m[i] &&
        (!x || !y || x === w - 1 || y === h - 1 || !m[i - 1] || !m[i + 1] || !m[i - w] || !m[i + w])
      )
        P.push([x + 0.5, y + 0.5]);
    }
  return P;
};
/* best straight line through points, ignoring the odd ones out */
function lineFit(P) {
  let Q = P,
    r = null;
  for (let k = 0; k < 4; k++) {
    const n = Q.length;
    if (n < 12) return r;
    const mx = Q.reduce((a, p) => a + p[0], 0) / n,
      my = Q.reduce((a, p) => a + p[1], 0) / n;
    let xx = 0,
      xy = 0,
      yy = 0;
    Q.forEach(p => {
      const x = p[0] - mx,
        y = p[1] - my;
      xx += x * x;
      xy += x * y;
      yy += y * y;
    });
    const a = 0.5 * Math.atan2(2 * xy, xx - yy),
      c = Math.cos(a),
      s = Math.sin(a);
    r = [
      [mx, my],
      [mx + c * 100, my + s * 100],
    ];
    const e = P.map(p => Math.abs((p[0] - mx) * s - (p[1] - my) * c)),
      se = Q.map(p => Math.abs((p[0] - mx) * s - (p[1] - my) * c)).sort((x, y) => x - y),
      lim = Math.max(0.8, se[Math.floor(n * 0.6)] * 1.6);
    Q = P.filter((_, i) => e[i] < lim);
  }
  return r;
}
/* the white picture in the photo: brightest big area, then 4 straight sides */
function findWhite(el) {
  const s = pixelsOf(el, 720),
    w = s.w,
    h = s.h,
    n = w * h;
  let L = new Float32Array(n);
  for (let i = 0; i < n; i++) L[i] = s.d[i * 4] * 0.3 + s.d[i * 4 + 1] * 0.55 + s.d[i * 4 + 2] * 0.15;
  const blur = A => {
    const B = new Float32Array(n);
    for (let y = 0; y < h; y++)
      for (let x = 0; x < w; x++) {
        let a = 0,
          c = 0;
        for (let j = -1; j <= 1; j++)
          for (let i = -1; i <= 1; i++) {
            const X = x + i,
              Y = y + j;
            if (X >= 0 && Y >= 0 && X < w && Y < h) {
              a += A[Y * w + X];
              c++;
            }
          }
        B[y * w + x] = a / c;
      }
    return B;
  };
  L = blur(blur(L));
  const H = new Float64Array(256);
  L.forEach(v => H[Math.min(255, v | 0)]++);
  let sum = 0;
  H.forEach((c, i) => (sum += c * i));
  let wb = 0,
    sb = 0,
    bv = -1,
    m0 = 0,
    m1 = 0;
  for (let i = 0; i < 256; i++) {
    wb += H[i];
    if (!wb) continue;
    const wf = n - wb;
    if (!wf) break;
    sb += i * H[i];
    const a = sb / wb,
      b = (sum - sb) / wf,
      v = wb * wf * (a - b) ** 2;
    if (v > bv) {
      bv = v;
      m0 = a;
      m1 = b;
    }
  }
  let best = null;
  for (const k of [0.42, 0.3, 0.55]) {
    const th = m0 + (m1 - m0) * k,
      m = new Uint8Array(n);
    for (let i = 0; i < n; i++) m[i] = L[i] > th ? 1 : 0;
    const b = biggest(m, w, h);
    if (b.n < n * 0.03) continue;
    const E = edgeOf(b.m, w, h),
      hu = hullOf(E),
      q = fourSides(simplifyRing(hu, 1.2));
    if (!q) continue;
    const A = Math.abs(polyArea(q)),
      fill = b.n / A;
    if (!best || fill > best.fill + 0.05) best = { q, E, fill, A };
  }
  if (!best || best.A < n * 0.03) return null;
  const q = best.q,
    size = Math.sqrt(best.A);
  // slide each side onto the real edge
  const ln = q.map((a, i) => {
    const b = q[(i + 1) % 4],
      near = best.E.filter(p => {
        const g = segNear(p, a, b);
        return g.d < size * 0.03 && g.t > 0.06 && g.t < 0.94;
      });
    return lineFit(near) || [a, b];
  });
  const c = q.map((p, i) => {
    const x = cross(...ln[(i + 3) % 4], ...ln[i]);
    return x && Math.hypot(x[0] - p[0], x[1] - p[1]) < size * 0.08 ? [x[0], x[1]] : p;
  });
  const o = order4(c.map(p => [p[0] / w, p[1] / h]));
  return o || null;
}
function simplifyRing(P, tol) {
  if (P.length < 5) return P;
  let a = 0,
    b = 0,
    d = -1;
  P.forEach((p, i) => {
    const e = dist(p, P[0]);
    if (e > d) {
      d = e;
      b = i;
    }
  });
  return [
    ...simplify(P.slice(a, b + 1), tol).slice(0, -1),
    ...simplify([...P.slice(b), P[0]], tol).slice(0, -1),
  ];
}

/* ---------- tap a thing in the photo and get its outline ---------- */
let wand = null;
/* first try: find the plain wall, then take the whole piece that is not wall under the finger (a window with its frame, a clock with its rim) */
function offTheWall(E, w, h, sd) {
  const N = w * h,
    R = [];
  for (const t of [7, 10, 14, 19, 26, 35, 47]) {
    const m = new Uint8Array(N);
    for (let i = 0; i < N; i++) m[i] = E[i] <= t ? 1 : 0;
    const b = biggest(m, w, h);
    if (b.n < N * 0.12 || b.m[sd]) continue;
    const o = new Uint8Array(N),
      st = [sd];
    o[sd] = 1;
    let a = 0;
    while (st.length) {
      const p = st.pop(),
        x = p % w;
      a++;
      for (const q of [
        x > 0 ? p - 1 : -1,
        x < w - 1 ? p + 1 : -1,
        p >= w ? p - w : -1,
        p < N - w ? p + w : -1,
      ])
        if (q >= 0 && !o[q] && !b.m[q]) {
          o[q] = 1;
          st.push(q);
        }
    }
    if (a > N * 0.0015 && a < N * 0.6) R.push({ a, m: o });
  }
  let best = null,
    bs = 9;
  R.forEach((r, i) => {
    const d = k => (R[k] ? Math.min(1, Math.abs(Math.log(R[k].a / r.a))) : 0.5),
      s = d(i - 1) + d(i + 1);
    if (s < bs) {
      bs = s;
      best = r;
    }
  });
  return bs < 0.6 ? best : null;
}
/* water rises from the tapped spot; every pixel remembers how strong an edge it had to cross.
   The thing you tapped is the pool that stays the same size for the longest time. */
function pools(cv, n) {
  const w = 640,
    h = Math.round((640 * cv.height) / cv.width),
    c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const g = c.getContext('2d', { willReadFrequently: true });
  g.filter = 'blur(1.1px)';
  g.drawImage(cv, 0, 0, w, h);
  const D = g.getImageData(0, 0, w, h).data,
    N = w * h,
    E = new Uint8Array(N);
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      const l = x ? -4 : 0,
        r = x < w - 1 ? 4 : 0,
        u = y ? -w * 4 : 0,
        d = y < h - 1 ? w * 4 : 0,
        i = (y * w + x) * 4;
      let m = 0,
        s = 0;
      for (let k = 0; k < 3; k++) {
        const gx = D[i + r + k] - D[i + l + k],
          gy = D[i + d + k] - D[i + u + k],
          e = Math.sqrt(gx * gx + gy * gy);
        s += e;
        if (e > m) m = e;
      }
      E[y * w + x] = Math.min(254, (m * 0.6 + s * 0.15) * 2.2);
    }
  const x0 = clamp(Math.round(n[0] * w - 0.5), 1, w - 2),
    y0 = clamp(Math.round(n[1] * h - 0.5), 1, h - 2);
  let sd = y0 * w + x0;
  for (let j = -2; j <= 2; j++)
    for (let i = -2; i <= 2; i++) {
      const p = clamp(y0 + j, 0, h - 1) * w + clamp(x0 + i, 0, w - 1);
      if (E[p] < E[sd]) sd = p;
    }
  const C = new Uint8Array(N).fill(255),
    Q = Array.from({ length: 256 }, () => []);
  C[sd] = E[sd];
  Q[E[sd]].push(sd);
  const area = new Int32Array(256);
  for (let v = 0; v < 255; v++) {
    const q = Q[v];
    while (q.length) {
      const p = q.pop();
      if (C[p] !== v) continue;
      if (area[v] < 0) continue;
      area[v]++;
      const x = p % w;
      for (const t of [
        x > 0 ? p - 1 : -1,
        x < w - 1 ? p + 1 : -1,
        p >= w ? p - w : -1,
        p < N - w ? p + w : -1,
      ]) {
        if (t < 0 || C[t] !== 255) continue;
        const z = Math.max(v, E[t]);
        C[t] = z;
        Q[z].push(t);
      }
    }
  }
  for (let i = 1; i < 256; i++) area[i] += area[i - 1];
  const out = [];
  for (let v = 0; v < 250; v++) {
    const a = area[v];
    if (a < N * 0.0012 || a > N * 0.62 || (v && area[v - 1] > a * 0.94)) continue;
    let e = v;
    while (e < 254 && area[e + 1] < a * 1.12) e++;
    out.push({
      v,
      end: e,
      a: area[e],
      sc: Math.log((e + 5) / (v + 5)) * Math.min(1, 0.55 + Math.sqrt(a / N) * 1.6),
    });
  }
  // keep only clearly different sizes, best first inside each size
  const keep = [];
  out
    .sort((a, b) => b.sc - a.sc)
    .forEach(o => {
      if (!keep.some(k => Math.abs(Math.log(k.a / o.a)) < 0.18)) keep.push(o);
    });
  const o = offTheWall(E, w, h, y0 * w + x0);
  if (o) keep.splice(0, keep.length, o, ...keep.filter(k => Math.abs(Math.log(k.a / o.a)) > 0.2));
  return { w, h, C, keep };
}
function maskAt(P, o) {
  const { w, h, C } = P,
    N = w * h;
  let m = new Uint8Array(N);
  if (o.m) m = new Uint8Array(o.m);
  else for (let i = 0; i < N; i++) m[i] = C[i] <= o.v + (o.end - o.v) * 0.5 ? 1 : 0;
  const grow = (a, v) => {
    const b = new Uint8Array(a);
    for (let y = 0; y < h; y++)
      for (let x = 0; x < w; x++) {
        const i = y * w + x;
        if (
          a[i] !== v &&
          ((x && a[i - 1] === v) ||
            (x < w - 1 && a[i + 1] === v) ||
            (y && a[i - w] === v) ||
            (y < h - 1 && a[i + w] === v))
        )
          b[i] = v;
      }
    return b;
  };
  if (o.m) for (let i = 0; i < 2; i++) m = grow(m, 0);
  else {
    for (let i = 0; i < 5; i++) m = grow(m, 1);
    for (let i = 0; i < 3; i++) m = grow(m, 0);
  }
  // fill holes: anything the outside cannot reach belongs to the thing
  const out = new Uint8Array(N),
    st = [];
  const put = i => {
    if (!m[i] && !out[i]) {
      out[i] = 1;
      st.push(i);
    }
  };
  for (let x = 0; x < w; x++) {
    put(x);
    put(N - 1 - x);
  }
  for (let y = 0; y < h; y++) {
    put(y * w);
    put(y * w + w - 1);
  }
  while (st.length) {
    const p = st.pop(),
      x = p % w;
    if (x) put(p - 1);
    if (x < w - 1) put(p + 1);
    if (p >= w) put(p - w);
    if (p < N - w) put(p + w);
  }
  for (let i = 0; i < N; i++) m[i] = out[i] ? 0 : 1;
  return biggest(m, w, h);
}
/* walk around the edge of a mask */
function ringOf(m, w, h) {
  const at = (x, y) => x >= 0 && y >= 0 && x < w && y < h && m[y * w + x];
  let sx = -1,
    sy = 0;
  for (let i = 0; i < w * h && sx < 0; i++)
    if (m[i]) {
      sx = i % w;
      sy = (i - sx) / w;
    }
  if (sx < 0) return [];
  const P = [];
  let x = sx,
    y = sy,
    d = 0;
  const DX = [1, 0, -1, 0],
    DY = [0, 1, 0, -1],
    solid = (X, Y, k) =>
      k === 0 ? at(X, Y) : k === 1 ? at(X - 1, Y) : k === 2 ? at(X - 1, Y - 1) : at(X, Y - 1),
    free = (X, Y, k) =>
      k === 0 ? !at(X, Y - 1) : k === 1 ? !at(X, Y) : k === 2 ? !at(X - 1, Y) : !at(X - 1, Y - 1);
  for (let n = 0; n < w * h * 2; n++) {
    P.push([x, y]);
    x += DX[d];
    y += DY[d];
    if (x === sx && y === sy) break;
    for (const t of [3, 0, 1, 2]) {
      const k = (d + t) % 4;
      if (solid(x, y, k) && free(x, y, k)) {
        d = k;
        break;
      }
    }
  }
  return P;
}
function wandAt(n) {
  const cv = photoCv();
  if (!cv) {
    hint('Add a wall photo first.');
    endTool();
    return;
  }
  if (n[0] < 0 || n[1] < 0 || n[0] > 1 || n[1] > 1) return;
  const again = wand && wand.id === S.sel && byId(wand.id) && dist(n, wand.n) < 0.03 && wand.cv === cv;
  let P,
    i = 0;
  if (again) {
    P = wand.P;
    if (P.keep.length < 2) {
      hint('That is the only edge here. Use Draw it for another outline.', 2500);
      return;
    }
    i = (wand.i + 1) % P.keep.length;
  } else P = pools(cv, n);
  if (!P.keep.length) {
    hint('No clear edge there. Tap the middle of a thing, or use Draw it.', 3000);
    return;
  }
  const M = maskAt(P, P.keep[i]),
    W = P.w,
    H = P.h,
    R = ringOf(M.m, W, H);
  if (R.length < 12) {
    hint('No clear edge there. Tap the middle of a thing, or use Draw it.', 3000);
    return;
  }
  const prev = again ? byId(wand.id) : null,
    look = again ? {} : newLook();
  const hu = fourSides(simplifyRing(hullOf(R), 1.5)),
    xs = R.map(p => p[0]),
    ys = R.map(p => p[1]),
    x0 = Math.min(...xs),
    x1 = Math.max(...xs),
    y0 = Math.min(...ys),
    y1 = Math.max(...ys);
  let L = null;
  if (hu && M.n / Math.abs(polyArea(hu)) > 0.93) {
    // four straight sides: use plain corners, lined up with the real edges
    const E = edgeOf(M.m, W, H),
      sz = Math.sqrt(M.n),
      ln = hu.map((a, k) => {
        const b = hu[(k + 1) % 4];
        return (
          lineFit(
            E.filter(p => {
              const g = segNear(p, a, b);
              return g.d < Math.max(3, sz * 0.05) && g.t > 0.12 && g.t < 0.88;
            }),
          ) || [a, b]
        );
      }),
      c = hu.map((p, k) => {
        const x = cross(...ln[(k + 3) % 4], ...ln[k]);
        return x && dist(x, p) < Math.max(6, sz * 0.12) ? [x[0], x[1]] : p;
      });
    L = boxFrom(
      c.map(p => [p[0] / W, p[1] / H]),
      look,
    );
  } else {
    const e = ((x1 - x0) * (y1 - y0) * Math.PI) / 4;
    let bad = 0;
    R.forEach(p => {
      const r = Math.hypot(
        (p[0] - (x0 + x1) / 2) / ((x1 - x0) / 2),
        (p[1] - (y0 + y1) / 2) / ((y1 - y0) / 2),
      );
      bad += Math.abs(r - 1);
    });
    if (bad / R.length < 0.045 && Math.abs(M.n / e - 1) < 0.08)
      L = layer(
        [
          [x0, y0],
          [x1, y0],
          [x1, y1],
          [x0, y1],
        ].map(p => [p[0] / W, p[1] / H]),
        { ...look, ol: { t: 'ell', pts: PRE.ell[1](), r: 0 } },
      );
    else
      L = boxFrom(
        softPts(
          simplifyRing(R, 1.7).map(p => [p[0] / W, p[1] / H]),
          (3.2 / W) * VW,
        ),
        look,
        true,
      );
  }
  if (!L) {
    hint('That did not work. Tap somewhere else.', 2000);
    return;
  }
  pushUndo();
  if (again) Object.assign(prev, { p: L.p, ol: L.ol, bend: null, grid: null });
  else S.layers.splice(topShape(), 0, L);
  const id = again ? prev.id : L.id;
  pick(id);
  act = { id, k: null, i: 0 };
  wand = { id, n, P, i, cv };
  mode = L.ol ? 'points' : 'corners';
  refresh();
  save();
  hint(
    P.keep.length > 1
      ? 'Got it. Tap the same spot again for a different size.'
      : 'Got it. Tap another thing.',
    2500,
  );
}

/* ---------- the photo window ---------- */
const phStep = n => {
  ['ph1', 'ph2', 'ph3'].forEach((k, i) => ($(k).hidden = i + 1 !== n));
  if (n === 3) {
    $('phOn').checked = !!S.photo && S.photo.on !== false;
    $('phDim').value = S.photo ? num(S.photo.dim, 0.8) : 0.8;
    outFor($('phDim'));
  }
  if (n === 1) phWhiteBtn();
};
const phWhiteBtn = () => {
  $('phWhite').textContent = S.photoShot ? 'Wall is white. Turn it off' : 'Turn the wall white';
  pressed($('phWhite'), S.photoShot);
};
$('photoB').onclick = () => {
  $('photoM').hidden = false;
  phStep(S.photo && S.photo.id ? 3 : 1);
};
$('phWhite').onclick = () => {
  S.photoShot = !S.photoShot;
  phWhiteBtn();
  save();
  if (S.photoShot && !REMOTE && !outWin) hint('Open the projector window first, so the wall can turn white.');
};
$('phFile').onchange = async e => {
  const f = e.target.files[0];
  e.target.value = '';
  if (!f) return;
  const u = URL.createObjectURL(f),
    im = new Image();
  im.src = u;
  try {
    await im.decode();
  } catch (x) {
    hint('This browser cannot open that photo. Take it on your phone through the phone link.', 6000);
    return;
  }
  // keep a smaller copy, so it saves and sends fast
  const k = Math.min(1, 2400 / Math.max(im.naturalWidth, im.naturalHeight)),
    c = document.createElement('canvas');
  c.width = Math.round(im.naturalWidth * k);
  c.height = Math.round(im.naturalHeight * k);
  c.getContext('2d').drawImage(im, 0, 0, c.width, c.height);
  URL.revokeObjectURL(u);
  const b = await new Promise(r => c.toBlob(r, 'image/jpeg', 0.9)),
    old = S.photo && S.photo.id,
    rec = { id: 'P' + uid(), name: 'Wall photo', type: 'image', blob: b };
  makeMedia(rec);
  dbPut(rec);
  if (old) forget(old);
  phIm = c;
  S.photoShot = false;
  S.photo = { id: rec.id, c: null, on: true, dim: 0.55 };
  phPins = findWhite(c);
  if (!phPins)
    phPins = [
      [0.12, 0.12],
      [0.88, 0.12],
      [0.88, 0.88],
      [0.12, 0.88],
    ];
  phStep(2);
  phDraw();
  save();
};
const forget = id => {
  dropMedia(id);
  if (NET) {
    SHAREDM.delete(id);
    fetch('/media/' + id, { method: 'DELETE' }).catch(() => {});
  }
};
function phDraw() {
  const c = $('phCv'),
    im = phIm;
  if (!im || $('ph2').hidden) return;
  const iw = im.naturalWidth || im.width,
    ih = im.naturalHeight || im.height,
    bw = $('phPhoto').clientWidth || 300,
    h = Math.min((bw * ih) / iw, innerHeight * 0.58),
    w = (h * iw) / ih,
    d = Math.min(2, devicePixelRatio || 1);
  c.width = Math.round(w * d);
  c.height = Math.round(h * d);
  c.style.width = w + 'px';
  c.style.height = h + 'px';
  c.style.margin = '0 auto';
  const g = c.getContext('2d');
  g.scale(d, d);
  g.drawImage(im, 0, 0, w, h);
  const P = phPins.map(p => [p[0] * w, p[1] * h]);
  g.beginPath();
  trace2(g, P);
  g.strokeStyle = '#000';
  g.lineWidth = 5;
  g.stroke();
  g.strokeStyle = ACC;
  g.lineWidth = 2.5;
  g.stroke();
  P.forEach((p, i) => {
    g.beginPath();
    g.arc(p[0], p[1], 11, 0, 7);
    g.fillStyle = i === phDrag ? ACC : 'rgba(11,16,19,.55)';
    g.fill();
    g.stroke();
    g.beginPath();
    g.arc(p[0], p[1], 1.5, 0, 7);
    g.fillStyle = '#fff';
    g.fill();
  });
  if (phDrag >= 0) {
    const R = Math.min(70, w * 0.2),
      p = P[phDrag],
      cx = p[0] > w / 2 ? R + 8 : w - R - 8,
      cy = p[1] > h / 2 ? R + 8 : h - R - 8,
      z = 4;
    g.save();
    g.beginPath();
    g.arc(cx, cy, R, 0, 7);
    g.clip();
    g.fillStyle = '#000';
    g.fillRect(cx - R, cy - R, R * 2, R * 2);
    g.translate(cx, cy);
    g.scale(z, z);
    g.translate(-p[0], -p[1]);
    g.drawImage(im, 0, 0, w, h);
    g.restore();
    g.beginPath();
    g.moveTo(cx - R, cy);
    g.lineTo(cx + R, cy);
    g.moveTo(cx, cy - R);
    g.lineTo(cx, cy + R);
    g.strokeStyle = GO;
    g.lineWidth = 1.2;
    g.stroke();
    g.beginPath();
    g.arc(cx, cy, R, 0, 7);
    g.strokeStyle = ACC;
    g.lineWidth = 2.5;
    g.stroke();
  }
}
{
  const c = $('phCv'),
    at = e => {
      const b = c.getBoundingClientRect();
      return [(e.clientX - b.left) / b.width, (e.clientY - b.top) / b.height, b];
    };
  c.addEventListener('pointerdown', e => {
    const [x, y, b] = at(e);
    let k = -1,
      m = e.pointerType === 'touch' ? 60 : 34;
    phPins.forEach((p, i) => {
      const d = Math.hypot((p[0] - x) * b.width, (p[1] - y) * b.height);
      if (d < m) {
        m = d;
        k = i;
      }
    });
    if (k < 0) return;
    e.preventDefault();
    c.setPointerCapture(e.pointerId);
    phDrag = k;
    phSee = [phPins[k][0] - x, phPins[k][1] - y];
    phDraw();
  });
  c.addEventListener('pointermove', e => {
    if (phDrag < 0) return;
    const [x, y] = at(e);
    phPins[phDrag] = [clamp(x + phSee[0], 0, 1), clamp(y + phSee[1], 0, 1)];
    phDraw();
  });
  ['pointerup', 'pointercancel'].forEach(v =>
    c.addEventListener(v, () => {
      phDrag = -1;
      phDraw();
    }),
  );
}
$('phAuto').onclick = () => {
  const q = phIm && findWhite(phIm);
  if (!q) {
    hint('Could not find the white picture. Drag the dots by hand.');
    return;
  }
  phPins = q;
  phDraw();
};
$('phOk').onclick = () => {
  const q = order4(phPins);
  if (!q) {
    hint('Those 4 dots cross each other. Put one on each corner.');
    return;
  }
  S.photo = { ...S.photo, c: q, on: true };
  phStep(3);
  refresh();
  save();
  hint('Now your shapes sit on top of your real wall.');
};
$('phOn').onchange = e => {
  if (S.photo) {
    S.photo = { ...S.photo, on: e.target.checked };
    save();
  }
};
$('phDim').oninput = e => {
  if (S.photo) {
    S.photo = { ...S.photo, dim: +e.target.value };
    save();
  }
};
$('phWand').onclick = () => {
  if (S.photo) S.photo = { ...S.photo, on: true };
  closeOvl($('photoM'));
  wand = null;
  startTool('wand');
};
$('phCorners').onclick = () => {
  const M = S.photo && MEDIA.get(S.photo.id);
  if (!mediaReady(M)) {
    hint('The photo is still loading.');
    return;
  }
  phIm = M.el;
  phPins = J(
    S.photo.c || [
      [0.12, 0.12],
      [0.88, 0.12],
      [0.88, 0.88],
      [0.12, 0.88],
    ],
  );
  phStep(2);
  phDraw();
};
$('phNew').onclick = () => phStep(1);
$('phDel').onclick = () => {
  if (S.photo) forget(S.photo.id);
  S.photo = null;
  closeOvl($('photoM'));
  refresh();
  save();
};
addEventListener('resize', () => {
  if (!$('photoM').hidden) phDraw();
});
