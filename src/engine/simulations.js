/* =============== effects that remember what happened: fluids, falling things, breaking walls ===============
   o.obs   = picture of the door, windows and speakers (white where they are)
   o.polys = the same things as corner lists, in effect space (x -asp..asp, y -1..1, up is +)  */
const SH = `#version 300 es
precision highp float;
precision highp int;
precision highp sampler2D;
in vec2 vUV;
out vec4 oC;
uniform sampler2D uV, uP, uD, uO, uN, uC;
uniform vec2 px;
uniform float dt, uT, uAsp, uA, uB, uBt;
uniform int uM;
uniform vec4 uE[5];
uniform vec3 uCo[5];
uniform vec4 uTch;
float tn(vec2 p) {
  vec2 i = floor(p), f = p - i;
  f = f * f * (3. - 2. * f);
  return textureLod(uN, (i + f + .5) / 256., 0.).x;
}
float tn(vec3 p) {
  vec3 i = floor(p), f = p - i;
  f = f * f * (3. - 2. * f);
  vec2 u = i.xy + vec2(37., 239.) * i.z + f.xy;
  vec2 r = textureLod(uN, (u + .5) / 256., 0.).yx;
  return mix(r.x, r.y, f.z);
}
`;
/* which cells are inside a thing, for particles */
function polyGrid(polys, asp) {
  const w = 192,
    h = Math.round(w / asp),
    c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const x = c.getContext('2d', { willReadFrequently: true });
  x.fillStyle = '#fff';
  for (const P of polys) {
    x.beginPath();
    P.forEach((p, i) => {
      const a = ((p[0] / asp) * 0.5 + 0.5) * w,
        b = (0.5 - p[1] * 0.5) * h;
      if (i) {
        x.lineTo(a, b);
      } else {
        x.moveTo(a, b);
      }
    });
    x.fill();
  }
  const d = x.getImageData(0, 0, w, h).data,
    s = new Uint8Array(w * h);
  for (let i = 0; i < s.length; i++) s[i] = d[i * 4 + 3] > 120 ? 1 : 0;
  const at = (i, j) => (i < 0 || j < 0 || i >= w || j >= h ? 0 : s[j * w + i]);
  return {
    w,
    h,
    s,
    hit(px, py) {
      const i = Math.floor(((px / asp) * 0.5 + 0.5) * w),
        j = Math.floor((0.5 - py * 0.5) * h);
      return at(i, j);
    },
    nor(px, py) {
      const i = Math.floor(((px / asp) * 0.5 + 0.5) * w),
        j = Math.floor((0.5 - py * 0.5) * h);
      let nx = 0,
        ny = 0;
      for (let a = -3; a <= 3; a++)
        for (let b = -3; b <= 3; b++)
          if (at(i + a, j + b)) {
            nx -= a;
            ny += b;
          }
      const l = Math.hypot(nx, ny);
      return l ? [nx / l, ny / l] : [0, 1];
    },
  };
}
const polyKey = o =>
  (o.polys || []).map(P => P.map(p => p[0].toFixed(2) + ',' + p[1].toFixed(2)).join(' ')).join('|') +
  '@' +
  o.asp.toFixed(3);

/* ---------- fluid: fire, color smoke, lit smoke ---------- */
const FLS = {
  adv:
    SH +
    `
void main() {
  vec2 v = texture(uV, vUV).xy;
  vec2 c = vUV - dt * v * vec2(1. / uAsp, 1.);
  vec2 n = texture(uV, c).xy * exp(-dt * uA);
  if (texture(uO, vUV).r > .5) n = vec2(0.);
  if (vUV.x < px.x || vUV.x > 1. - px.x) n.x = 0.;
  if (vUV.y < px.y) n.y = max(n.y, 0.);
  oC = vec4(n, 0., 1.);
}
`,
  curl:
    SH +
    `
void main() {
  float l = texture(uV, vUV - vec2(px.x, 0.)).y, r = texture(uV, vUV + vec2(px.x, 0.)).y,
        b = texture(uV, vUV - vec2(0., px.y)).x, t = texture(uV, vUV + vec2(0., px.y)).x;
  oC = vec4((r - l - t + b) * .5, 0., 0., 1.);
}
`,
  force:
    SH +
    `
void main() {
  vec2 v = texture(uV, vUV).xy;
  float l = abs(texture(uC, vUV - vec2(px.x, 0.)).x), r = abs(texture(uC, vUV + vec2(px.x, 0.)).x),
        b = abs(texture(uC, vUV - vec2(0., px.y)).x), t = abs(texture(uC, vUV + vec2(0., px.y)).x),
        c = texture(uC, vUV).x;
  vec2 g = vec2(r - l, t - b);
  g /= length(g) + 1e-4;
  v += uB * c * vec2(g.y, -g.x) * dt;
  vec4 d = texture(uD, vUV);
  vec2 p = vec2(vUV.x * uAsp, vUV.y);
  if (uM == 0) {
    v.y += dt * 3.1 * d.r;
    v.x += dt * (tn(vec3(p * 5., uT * 1.4)) - .5) * 3.4 * d.r;
    v.y += dt * (tn(vec3(p * 7. + 9., uT * 1.7)) - .5) * 2. * d.r;
  } else if (uM == 1) {
    for (int i = 0; i < 5; i++) {
      vec2 e = p - uE[i].xy;
      float k = exp(-dot(e, e) * 420.);
      v += k * uE[i].zw * dt * 7.;
    }
    v.y += dt * .035 * min(d.r + d.g + d.b, 2.);
    v += dt * (vec2(tn(vec3(p * 2.4, uT * .3)), tn(vec3(p * 2.4 + 7., uT * .3))) - .5) * .35;
  } else {
    v.y += dt * .62 * d.r;
    v.x += dt * (tn(vec3(p * 3., uT * .5)) - .5) * 1.0 * min(d.r, 1.);
  }
  vec2 q = p - uTch.xy;
  v += exp(-dot(q, q) * 160.) * uTch.zw * step(.0001, abs(uTch.z) + abs(uTch.w));
  if (texture(uO, vUV).r > .5) v = vec2(0.);
  oC = vec4(clamp(v, -6., 6.), 0., 1.);
}
`,
  div:
    SH +
    `
void main() {
  vec2 L = vUV - vec2(px.x, 0.), R = vUV + vec2(px.x, 0.), B = vUV - vec2(0., px.y), T = vUV + vec2(0., px.y);
  float l = texture(uV, L).x, r = texture(uV, R).x, b = texture(uV, B).y, t = texture(uV, T).y;
  if (L.x < 0.) l = 0.;
  if (R.x > 1.) r = 0.;
  if (B.y < 0.) b = 0.;
  oC = vec4((r - l + t - b) * .5, 0., 0., 1.);
}
`,
  pres:
    SH +
    `
void main() {
  vec2 L = vUV - vec2(px.x, 0.), R = vUV + vec2(px.x, 0.), B = vUV - vec2(0., px.y), T = vUV + vec2(0., px.y);
  float c = texture(uP, vUV).x, l = texture(uP, L).x, r = texture(uP, R).x, b = texture(uP, B).x,
        t = texture(uP, T).x;
  if (texture(uO, L).r > .5) l = c;
  if (texture(uO, R).r > .5) r = c;
  if (texture(uO, B).r > .5) b = c;
  if (texture(uO, T).r > .5) t = c;
  if (T.y > 1.) t = 0.;
  oC = vec4((l + r + b + t - texture(uD, vUV).x) * .25, 0., 0., 1.);
}
`,
  grad:
    SH +
    `
void main() {
  vec2 L = vUV - vec2(px.x, 0.), R = vUV + vec2(px.x, 0.), B = vUV - vec2(0., px.y), T = vUV + vec2(0., px.y);
  float c = texture(uP, vUV).x, l = texture(uP, L).x, r = texture(uP, R).x, b = texture(uP, B).x,
        t = texture(uP, T).x;
  if (texture(uO, L).r > .5) l = c;
  if (texture(uO, R).r > .5) r = c;
  if (texture(uO, B).r > .5) b = c;
  if (texture(uO, T).r > .5) t = c;
  vec2 v = texture(uV, vUV).xy - vec2(r - l, t - b) * .5;
  if (texture(uO, vUV).r > .5) v = vec2(0.);
  oC = vec4(v, 0., 1.);
}
`,
  dye:
    SH +
    `
void main() {
  vec2 v = texture(uV, vUV).xy;
  vec2 c = vUV - dt * v * vec2(1. / uAsp, 1.);
  vec4 d = texture(uD, c);
  vec2 p = vec2(vUV.x * uAsp, vUV.y);
  float o = texture(uO, vUV).r;
  float e = .014;
  float top = texture(uO, vUV - vec2(0., e)).r, sl = texture(uO, vUV - vec2(e / uAsp, 0.)).r,
        sr = texture(uO, vUV + vec2(e / uAsp, 0.)).r;
  if (uM == 0) {
    float n = tn(vec3(p.x * 6.5, p.y * 3., uT * 2.6)) * .65 + tn(vec3(p.x * 17., p.y * 6., uT * 4.3)) * .35;
    float s = smoothstep(.030, .004, vUV.y) * smoothstep(.34 - uA * .20, .60, n);
    s = max(s, (1. - o) * top * smoothstep(.34 - uA * .2, .6, n));
    s = max(s, (1. - o) * max(sl, sr) * smoothstep(.46 - uA * .2, .7, n) * .85);
    d.r = max(0., d.r * exp(-dt * (1.25 - uA * .55)) - dt * (.50 - uA * .28));
    d.g = max(0., d.g * exp(-dt * .8) + d.r * dt * .55);
    d.r = max(d.r, s * (1.02 + uBt * .35));
    if (o > .5) d *= 0.;
  } else if (uM == 1) {
    d.rgb *= exp(-dt * .38);
    for (int i = 0; i < 5; i++) {
      vec2 q = p - uE[i].xy;
      d.rgb += uCo[i] * exp(-dot(q, q) * 620.) * dt * (6.5 + uBt * 22.);
    }
    d.rgb = min(d.rgb, vec3(1.6));
    if (o > .5) d *= .9;
  } else {
    d.r *= exp(-dt * .26);
    float n = tn(vec3(p.x * 3., 0., uT * .7));
    float s = smoothstep(.05, .0, vUV.y) * smoothstep(.30, .66, n) * .9;
    s = max(s, (1. - o) * max(top, max(sl, sr) * .7) * smoothstep(.36, .66, n));
    d.r = min(d.r + s * dt * (4.2 + uBt * 6.), 2.2);
    if (o > .5) d *= .9;
  }
  vec2 q = p - uTch.xy;
  float k = exp(-dot(q, q) * 260.) * step(.0001, abs(uTch.z) + abs(uTch.w));
  if (uM == 1)
    d.rgb += uCo[int(mod(uT * .7, 5.))] * k * .5;
  else
    d.r += k * .8;
  oC = d;
}
`,
};
const FLR = [
  `
uniform sampler2D uD;
void main() {
  vec2 p = vUV * vec2(uAsp, 1.);
  vec2 w = vec2(tn(vec3(p * vec2(13., 8.) - vec2(0., uT * 2.6), uT)),
                tn(vec3(p * vec2(13., 8.) - vec2(4., uT * 2.6), uT + 3.))) -
           .5;
  vec4 d = texture(uD, vUV + w * .018);
  float n = tn(vec3(p * vec2(24., 11.) - vec2(0., uT * 3.6), uT * 1.4)) * .6 +
            tn(vec3(p * vec2(51., 22.) - vec2(0., uT * 5.), uT * 2.)) * .4;
  float T = d.r * (.70 + .52 * n);
  float o = texture(uOb, vUV).r;
  vec3 c = bb(T * 1.18) * smoothstep(.02, .28, T);
  c += vec3(.055, .045, .045) * sat(d.g * .8) * (1. - sat(T * 2.)) * .8;
  vec4 g = vec4(0.);
  for (int i = 0; i < 6; i++) {
    float a = float(i) * 1.047;
    g += texture(uD, vUV + vec2(cos(a) / uAsp, sin(a)) * .055);
  }
  c += vec3(1., .30, .06) * (g.r / 6.) * .16;
  c *= 1. - smoothstep(.45, .55, o);
  oC = vec4(nat(tone(c * 1.05)), 1.);
}
`,
  `
uniform sampler2D uD;
void main() {
  vec2 px = vec2(1. / uAsp, 1.) * .0040;
  vec3 d = texture(uD, vUV).rgb;
  float l = lum(d);
  float dx = lum(texture(uD, vUV + vec2(px.x, 0.)).rgb) - lum(texture(uD, vUV - vec2(px.x, 0.)).rgb),
        dy = lum(texture(uD, vUV + vec2(0., px.y)).rgb) - lum(texture(uD, vUV - vec2(0., px.y)).rgb);
  vec3 n = normalize(vec3(-dx, -dy, .42));
  float df = max(dot(n, normalize(vec3(-.5, .65, .55))), 0.);
  float sh = 0.;
  vec2 s = vec2(-.5 / uAsp, .65) * .020;
  for (int i = 1; i < 8; i++)
    sh += lum(texture(uD, vUV + s * float(i)).rgb);
  sh = exp(-sh * .30);
  float a = 1. - exp(-l * 3.2);
  a *= a * .5 + .5;
  vec3 h = d / (l + .04);
  h = mix(vec3(lum(h)), h, 1.15);
  vec3 c = h * a * (.16 + 1.25 * df * sh + .25 * sh) * .66;
  c *= 1. - smoothstep(.45, .55, texture(uOb, vUV).r);
  oC = vec4(tone(c * 1.25), 1.);
}
`,
  `
uniform sampler2D uD;
void main() {
  vec2 p = (vUV - .5) * vec2(uAsp, 1.) * 2.;
  float d = texture(uD, vUV + (vec2(tn(vUV * vec2(uAsp, 1.) * 26. + uT * .3),
                                    tn(vUV * vec2(uAsp, 1.) * 26. - uT * .3)) -
                               .5) *
                                  .010)
                .r;
  float a = 1. - exp(-d * 1.7);
  vec3 c = vec3(0.);
  for (int i = 0; i < 3; i++) {
    float f = float(i);
    vec2 L = vec2(sin(uT * (.31 + f * .12) + f * 2.2) * uAsp * .92, cos(uT * (.27 + f * .1) + f * 1.4) * .8);
    vec2 v = L - p;
    float r = length(v);
    float sh = 0.;
    for (int k = 1; k < 9; k++)
      sh += texture(uD, vUV + v * vec2(.5 / uAsp, .5) * float(k) * .055).r;
    sh = exp(-sh * .22);
    vec3 k3 = cx(i == 0 ? vec3(1., .50, .22) : i == 1 ? vec3(.24, .50, 1.) : vec3(1., .22, .58), i);
    c += k3 * sh / (1. + r * r * 2.2) * 1.9 * (1. + uBeat * .6);
  }
  c *= a;
  c += vec3(.02, .022, .03) * a;
  c *= 1. - smoothstep(.45, .55, texture(uOb, vUV).r);
  oC = vec4(tone(c * 1.3), 1.);
}
`,
];
const hs1 = h =>
  [0, 4, 2].map(k => {
    const v = Math.abs(((((h * 6 + k) % 6) + 6) % 6) - 3) - 1;
    return Math.max(0, Math.min(1, v));
  });
function simFluid(M) {
  return E => {
    let V,
      P,
      D,
      C,
      DV,
      O,
      sw = 0,
      sh = 0,
      dw = 0,
      dh = 0,
      acc = 0,
      pt = null;
    const free = () => {
      [V, P, D].forEach(E.freePair);
      [C, DV, O].forEach(E.free);
      V = null;
    };
    const step = (o, W, H) => {
      const asp = o.asp,
        h1 = Math.round((M === 1 ? 150 : 128) * Math.min(1, 0.55 + 0.45 * (o.q || E.q))),
        w1 = Math.round(Math.max(24, h1 * asp)),
        h2 = Math.min(H, M === 2 ? 300 : 420),
        w2 = Math.round(h2 * asp);
      if (!V || w1 !== sw || h1 !== sh || w2 !== dw || h2 !== dh) {
        free();
        sw = w1;
        sh = h1;
        dw = w2;
        dh = h2;
        V = E.pair(w1, h1, 'rg16f');
        P = E.pair(w1, h1, 'r16f');
        D = E.pair(w2, h2, 'rgba16f');
        C = E.target(w1, h1, 'r16f');
        DV = E.target(w1, h1, 'r16f');
        O = E.target(W, H, 'rgba8');
      }
      if (O.w !== W || O.h !== H) {
        E.free(O);
        O = E.target(W, H, 'rgba8');
      }
      const ob = o.obs || E.black,
        px = [1 / w1, 1 / h1],
        k = o.k,
        ts = o.t;
      const em = new Float32Array(20),
        ec = new Float32Array(15);
      if (M === 1)
        for (let i = 0; i < 5; i++) {
          const a = ts * (0.42 + 0.07 * i) * (1 + k[0] * 0.8) + i * 1.9,
            b = ts * (0.55 + 0.05 * i) * (1 + k[0] * 0.8) + i * 2.7,
            f = t => [
              (0.5 + 0.42 * Math.sin(a + t) * Math.cos(b * 0.31)) * asp,
              0.5 + 0.4 * Math.sin(b + t * 1.2),
            ],
            p = f(0),
            q = f(0.02);
          em.set([p[0], p[1], (q[0] - p[0]) * 50, (q[1] - p[1]) * 50], i * 4);
          const c = o.pal && !o.rain ? o.cols[i % 3] : hs1(i * 0.2 + ts * 0.02);
          const l = 0.35;
          ec.set(
            c.map(v => v * (1 - l * 0.2) + 0.05),
            i * 3,
          );
        }
      let tc = [0, 0, 0, 0];
      const T = o.touch;
      if (T) {
        const x = T[0] * asp,
          y = T[1];
        if (pt) tc = [x, y, (x - pt[0]) * 14, (y - pt[1]) * 14];
        pt = [x, y];
      } else pt = null;
      acc = Math.min(acc + (o.dt || 1 / 60), 1 / 20);
      let n = 0;
      while (acc >= 1 / 90 && n < 2) {
        const dt = Math.min(acc, 1 / 60);
        acc -= dt;
        n++;
        const u = { dt, uT: ts, uAsp: asp, px, uM: M, uE: em, uCo: ec, uTch: tc, uBt: o.beat || 0 };
        E.pass(
          'fl.adv',
          FLS.adv,
          V.b,
          { ...u, uA: M === 0 ? 0.35 : M === 1 ? 0.75 : 0.3 },
          { uV: V.a.tex, uO: ob },
        );
        V.swap();
        E.pass('fl.curl', FLS.curl, C, u, { uV: V.a.tex });
        E.pass(
          'fl.force',
          FLS.force,
          V.b,
          { ...u, uB: M === 0 ? 20 : M === 1 ? 17 : 16 },
          { uV: V.a.tex, uC: C.tex, uD: D.a.tex, uO: ob, uN: E.noise },
        );
        V.swap();
        E.pass('fl.div', FLS.div, DV, u, { uV: V.a.tex });
        for (let i = 0; i < (M === 0 ? 14 : 18); i++) {
          E.pass('fl.pres', FLS.pres, P.b, u, { uP: P.a.tex, uD: DV.tex, uO: ob });
          P.swap();
        }
        E.pass('fl.grad', FLS.grad, V.b, u, { uV: V.a.tex, uP: P.a.tex, uO: ob });
        V.swap();
        E.pass('fl.dye', FLS.dye, D.b, { ...u, uA: k[0] }, { uV: V.a.tex, uD: D.a.tex, uO: ob, uN: E.noise });
        D.swap();
      }
      E.pass(
        'fl.r' + M,
        HEAD + FLR[M],
        O,
        { ...E.base(o), uR: [W, H] },
        { uD: D.a.tex, uN: E.noise, uOb: ob },
      );
      return O;
    };
    return { step, free };
  };
}
sxd(
  'fire',
  'Real fire',
  'Hits your door',
  { q: 0.8, ks: [['Flame height', 0.5]], wall: 1, warm: 3 },
  simFluid(0),
);
sxd('ink', 'Color smoke', 'Liquid', { q: 0.8, ks: [['Speed', 0.4]], warm: 4 }, simFluid(1));
sxd('smoke', 'Smoke and colored light', 'Hits your door', { q: 0.7, ks: [], wall: 1, warm: 5 }, simFluid(2));

/* ---------- water surface with rings ---------- */
sxd(
  'ripple',
  'Touch the water',
  'Liquid',
  {
    q: 0.8,
    ks: [
      ['Rain', 0.4],
      ['Deep blue', 0.5],
    ],
    wall: 1,
    warm: 3,
  },
  E => {
    let A,
      O,
      w = 0,
      h = 0,
      acc = 0,
      nx = 0;
    const SIM =
      SH +
      `
void main() {
  vec4 c = texture(uV, vUV);
  float l = texture(uV, vUV - vec2(px.x, 0.)).x, r = texture(uV, vUV + vec2(px.x, 0.)).x,
        b = texture(uV, vUV - vec2(0., px.y)).x, t = texture(uV, vUV + vec2(0., px.y)).x;
  float a = (l + r + b + t) * .25;
  float v = (c.y + (a - c.x) * 1.9) * .989;
  float n = c.x + v;
  vec2 p = vec2(vUV.x * uAsp, vUV.y);
  for (int i = 0; i < 5; i++) {
    vec2 q = p - uE[i].xy;
    float R = uE[i].w;
    if (R > 0.) n -= uE[i].z * smoothstep(1., 0., length(q) / R) * .5;
  }
  n *= .9985;
  if (texture(uO, vUV).r > .5) {
    n = 0.;
    v = 0.;
  }
  oC = vec4(n, v, 0., 1.);
}
`;
    const DR =
      HEAD +
      `
uniform sampler2D uD;
uniform vec2 px;
float net(vec2 p, float t) {
  vec2 i = floor(p), f = p - i;
  float m = 9., e = 0.;
  for (int y = -1; y <= 1; y++)
    for (int x = -1; x <= 1; x++) {
      vec2 g = vec2(x, y);
      vec3 h = h3(i + g);
      vec2 o = .5 + .46 * sin(t * (.7 + .6 * h.z) + TAU * h.xy);
      float d = length(g + o - f);
      m = min(m, d);
      e += exp(-14. * d);
    }
  return m + log(e) / 14.;
}
float ca(vec2 p) {
  float t = uT * 1.1;
  vec2 w = vec2(tn(p * .9 + t * .22), tn(p * .9 + vec2(5., -t * .2))) - .5;
  return pow(sat(net(p + w * .95, t) * 5.6), 1.6) * 1.2 +
         pow(sat(net(p * 1.55 - w * 1.2 + 3.7, t * 1.15) * 5.6), 1.8) * .5;
}
void main() {
  float h = texture(uD, vUV).x,
        hx = texture(uD, vUV + vec2(px.x, 0.)).x - texture(uD, vUV - vec2(px.x, 0.)).x,
        hy = texture(uD, vUV + vec2(0., px.y)).x - texture(uD, vUV - vec2(0., px.y)).x;
  vec2 p = (vUV - .5) * vec2(uAsp, 1.) * 2. / uScale;
  vec2 g = vec2(hx, hy) * 4.2;
  g += (vec2(fbt(p * 1.6 + uT * .13), fbt(p * 1.6 + vec2(5., -uT * .12))) - .5) * .10;
  vec3 n = normalize(vec3(-g, 1.));
  vec2 q = p + g * .30;
  vec2 tl = q * 3.4;
  vec2 f = fract(tl), id = floor(tl);
  vec2 e = min(f, 1. - f);
  float gr = smoothstep(.018, .045, min(e.x, e.y));
  float tv = h1(id);
  vec3 A = cx(vec3(.05, .50, .68), 0), B = cx(vec3(.02, .24, .46), 1);
  vec3 al = mix(A, B, tv * .7 + uK.y * .5) * (.85 + .3 * fbt(tl * 1.7));
  al = mix(vec3(.62, .80, .84) * .55, al, gr);
  float c1 = clamp(ca(q * 2.1 + 20.), 0., 1.6);
  float lap =
      clamp((texture(uD, vUV).x - (texture(uD, vUV + px * 2.).x + texture(uD, vUV - px * 2.).x) * .5) * 26.,
            -.5, 1.5);
  vec3 c = al * (.50 + .85 * c1 + lap * 1.5);
  c = mix(c, B * .35, .22 + .25 * uK.y);
  vec3 r = reflect(normalize(vec3(p * .22, -1.)), n);
  float fr = .03 + .97 * pow(1. - max(n.z, 0.), 2.2);
  c += vec3(.75, .88, 1.) * fr * .9;
  vec3 L = normalize(vec3(-.4, .55, .75));
  c += vec3(1., .98, .92) * (pow(max(dot(r, L), 0.), 180.) * 2.6 + pow(max(dot(r, L), 0.), 24.) * .22);
  c *= 1. - smoothstep(.45, .55, texture(uOb, vUV).r);
  oC = vec4(tone(c * 2.0 * (1. + uBeat * .2)), 1.);
}
`;
    return {
      step(o, W, H) {
        const h1 = Math.min(260, H),
          w1 = Math.round(h1 * o.asp);
        if (!A || w !== w1 || h !== h1) {
          E.freePair(A);
          w = w1;
          h = h1;
          A = E.pair(w, h, 'rg16f');
        }
        if (!O || O.w !== W || O.h !== H) {
          E.free(O);
          O = E.target(W, H);
        }
        acc = Math.min(acc + (o.dt || 1 / 60), 0.05);
        let n = 0;
        while (acc > 1 / 130 && n < 3) {
          acc -= (1 / 60) * 0.66;
          n++;
          const e = new Float32Array(20);
          let q = 0;
          nx -= 1 / 90;
          if (nx <= 0) {
            nx = (0.05 + 0.5 * Math.random()) * (1.25 - o.k[0] * 1.15);
            e.set(
              [
                Math.random() * o.asp,
                Math.random(),
                0.35 + 0.5 * Math.random(),
                0.018 + 0.022 * Math.random(),
              ],
              0,
            );
            q = 1;
          }
          if (o.beatHit) {
            e.set([Math.random() * o.asp, Math.random(), 1.1, 0.06], q * 4);
            q++;
            o.beatHit = false;
          }
          if (o.touch) {
            e.set([o.touch[0] * o.asp, o.touch[1], 0.5, 0.035], q * 4);
          }
          E.pass(
            'rp.s',
            SIM,
            A.b,
            { px: [1 / w, 1 / h], uAsp: o.asp, uE: e },
            { uV: A.a.tex, uO: o.obs || E.black },
          );
          A.swap();
        }
        E.pass(
          'rp.d',
          DR,
          O,
          { ...E.base(o), px: [1 / w, 1 / h], uR: [W, H] },
          { uD: A.a.tex, uN: E.noise, uOb: o.obs || E.black },
        );
        return O;
      },
      free() {
        E.freePair(A);
        E.free(O);
      },
    };
  },
);

/* ---------- the wall breaks open ---------- */
function shards(asp, n, imp, rnd) {
  const S = [];
  for (let i = 0; i < n; i++) {
    let x, y;
    if (i < n * 0.45) {
      const a = rnd() * 6.283,
        r = Math.pow(rnd(), 0.75) * 0.75;
      x = imp[0] + Math.cos(a) * r;
      y = imp[1] + Math.sin(a) * r;
    } else {
      x = (rnd() * 2 - 1) * asp;
      y = rnd() * 2 - 1;
    }
    if (Math.abs(x) < asp && Math.abs(y) < 1) S.push([x, y]);
  }
  const out = [];
  S.forEach((s, i) => {
    let P = [
      [-asp, -1],
      [asp, -1],
      [asp, 1],
      [-asp, 1],
    ];
    for (let j = 0; j < S.length && P.length; j++) {
      if (i === j) continue;
      const t = S[j],
        mx = (s[0] + t[0]) / 2,
        my = (s[1] + t[1]) / 2,
        nx = t[0] - s[0],
        ny = t[1] - s[1],
        Q = [];
      for (let a = 0; a < P.length; a++) {
        const p = P[a],
          q = P[(a + 1) % P.length],
          dp = (p[0] - mx) * nx + (p[1] - my) * ny,
          dq = (q[0] - mx) * nx + (q[1] - my) * ny;
        if (dp <= 0) Q.push(p);
        if (dp * dq < 0) {
          const k = dp / (dp - dq);
          Q.push([p[0] + (q[0] - p[0]) * k, p[1] + (q[1] - p[1]) * k]);
        }
      }
      P = Q;
    }
    if (P.length > 2) out.push(P);
  });
  return out;
}
sxd(
  'shatter',
  'Wall breaks open',
  '3D illusions',
  {
    q: 1,
    ks: [
      ['Behind it', 0],
      ['Wall color', 0.6],
    ],
    own: 1,
    warm: 3.6,
  },
  E => {
    const gl = E.gl;
    let T,
      vb,
      nv = 0,
      key = '';
    const mem = {};
    const BH = ['warp', 'lava', 'hole', 'ocean', 'galaxy'];
    const VS = `#version 300 es
precision highp float;
layout(location = 0) in vec3 aP;
layout(location = 1) in vec3 aN;
layout(location = 2) in vec4 aC;
layout(location = 3) in vec2 aE;
uniform float uS, uAsp;
uniform vec2 uI;
out vec3 vP, vN, vW;
out vec2 vE;
out float vD;
mat3 ro(vec3 a, float t) {
  float c = cos(t), s = sin(t), k = 1. - c;
  return mat3(k * a.x * a.x + c, k * a.x * a.y + s * a.z, k * a.x * a.z - s * a.y, k * a.x * a.y - s * a.z,
              k * a.y * a.y + c, k * a.y * a.z + s * a.x, k * a.x * a.z + s * a.y, k * a.y * a.z - s * a.x,
              k * a.z * a.z + c);
}
void main() {
  vec2 d = aC.xy - uI;
  float r = length(d);
  float t = max(uS - r * .34 - aC.z * .10, 0.);
  t *= step(aC.w, .5);
  vec2 u = normalize(d + vec2(.001));
  float s = aC.z;
  vec3 v = vec3(u * (1.25 - .35 * r) * (.35 + s * .9), 1.7 + 2.2 * fract(s * 7.3) - .5 * r);
  vec3 c = vec3(aC.xy, 0.) + v * t;
  c.y -= 2.3 * t * t;
  c.z -= .35 * t * t;
  vec3 ax = normalize(vec3(u.y + fract(s * 13.) - .5, -u.x + fract(s * 29.) - .5, fract(s * 41.) - .5));
  mat3 R = ro(ax, t * (2.2 + 5.5 * fract(s * 17.)));
  vec3 q = c + R * aP;
  vN = R * aN;
  vP = vec3(aC.xy + aP.xy, aP.z);
  vW = q;
  vE = aE;
  vD = r;
  float w = (3.4 - q.z) / 3.4;
  gl_Position = vec4(q.x / uAsp, q.y, (-q.z * .2) * w, w);
}
`;
    const FS2 =
      HEAD.replace('in vec2 vUV;', 'in vec3 vP,vN,vW;in vec2 vE;in float vD;') +
      `
uniform float uS;
uniform vec2 uI;
void main() {
  vec3 n = normalize(vN);
  if (!gl_FrontFacing) n = -n;
  vec2 p = vP.xy;
  float m = vE.y;
  vec3 al;
  float e = .004;
  float b0 = fbm(p * 9.) * .6 + vn(p * 46.) * .28,
        bx = fbm((p + vec2(e, 0.)) * 9.) * .6 + vn((p + vec2(e, 0.)) * 46.) * .28,
        by = fbm((p + vec2(0., e)) * 9.) * .6 + vn((p + vec2(0., e)) * 46.) * .28;
  vec3 W = cx(mix(vec3(.42, .43, .46), vec3(.86, .83, .78), uK.y), 2);
  if (m < .5) {
    al = W * (.82 + .26 * b0);
    n = normalize(n + vec3(-(bx - b0), -(by - b0), 0.) / e * .0085);
  } else
    al = mix(W * .55, vec3(.42, .36, .31), .5) * (.6 + .7 * vn(vP.xy * 60. + vP.z * 90.));
  vec3 L = normalize(vec3(-.5, .75, .85));
  float df = max(dot(n, L), 0.);
  vec3 c = al * (.13 + .92 * df);
  float cr = smoothstep(-1.0, -.05, uS - vD * .55);
  if (m < .5) {
    float k = smoothstep(.020 * cr, .0, vE.x) * cr;
    c *= 1. - .88 * k;
    c += vec3(1.) * smoothstep(.034, .022, vE.x) * smoothstep(.012, .022, vE.x) * cr * .16;
  }
  c *= 1. - smoothstep(.8, 3., vW.z) * .55;
  oC = vec4(tone(c * 1.25), 1.);
}
`;
    const SP = `#version 300 es
precision highp float;
in vec2 vUV;
out vec4 oC;
uniform sampler2D uD;
uniform float uA;
void main() {
  vec3 c = texture(uD, vUV).rgb;
  oC = vec4(c * uA, 1.);
}
`;
    const DV = `#version 300 es
precision highp float;
precision highp int;
uniform float uS, uAsp, uPx;
uniform vec2 uI;
out float vA;
uvec3 pcg(uvec3 v) {
  v = v * 1664525u + 1013904223u;
  v.x += v.y * v.z;
  v.y += v.z * v.x;
  v.z += v.x * v.y;
  v ^= v >> 16u;
  v.x += v.y * v.z;
  v.y += v.z * v.x;
  v.z += v.x * v.y;
  return v;
}
void main() {
  vec3 h = vec3(pcg(uvec3(uint(gl_VertexID), 7u, 3u))) / 4294967295.;
  vec3 g = vec3(pcg(uvec3(uint(gl_VertexID), 17u, 5u))) / 4294967295.;
  float a = h.x * 6.2832, r = sqrt(h.y) * .9;
  vec2 o = vec2(cos(a), sin(a));
  float t = max(uS - r * .34, 0.);
  vec3 q = vec3(uI + o * r, 0.) + vec3(o * (.3 + 1.6 * g.x), 1. + 3. * g.y) * t;
  q.y -= 1.7 * t * t;
  float w = (3.4 - q.z) / 3.4;
  float l = step(.001, t) * exp(-t * 1.1);
  vA = l * (.35 + .65 * h.z);
  gl_Position = vec4(q.x / uAsp, q.y, (-q.z * .2) * w, w);
  if (w < .05) gl_Position = vec4(9., 9., 0., 1.);
  gl_PointSize = l > .01 ? max(1., uPx * (.006 + .016 * g.z * g.z) / max(w, .2)) : 0.;
}
`;
    const DF = `#version 300 es
precision highp float;
in float vA;
out vec4 oC;
uniform vec3 uCo;
void main() {
  vec2 q = gl_PointCoord * 2. - 1.;
  float r = dot(q, q);
  if (r > 1.) discard;
  oC = vec4(uCo * (.55 - .35 * q.y), 1.) * vA * smoothstep(1., .6, r);
}
`;
    const build = (asp, seed) => {
      let s = seed * 7919 + 13;
      const rnd = () => {
        s = (s * 16807) % 2147483647;
        return s / 2147483647;
      };
      const I = [(rnd() * 2 - 1) * asp * 0.22, (rnd() * 2 - 1) * 0.25];
      const PS = shards(asp, Math.round(120 * Math.min(2, Math.max(0.7, asp))), I, rnd),
        v = [],
        th = 0.075;
      PS.forEach(P => {
        let cx = 0,
          cy = 0;
        P.forEach(p => {
          cx += p[0];
          cy += p[1];
        });
        cx /= P.length;
        cy /= P.length;
        const sd = rnd(),
          edge =
            P.some(p => Math.abs(p[0]) > asp - 0.001 || Math.abs(p[1]) > 0.999) ||
            Math.max(Math.abs(cx) / asp, Math.abs(cy)) > 0.8 + 0.12 * rnd()
              ? 1
              : 0;
        const c = [cx, cy, sd, edge];
        let ir = 9;
        P.forEach((p, i) => {
          const q = P[(i + 1) % P.length],
            dx = q[0] - p[0],
            dy = q[1] - p[1],
            l = Math.hypot(dx, dy) || 1;
          ir = Math.min(ir, Math.abs((cx - p[0]) * dy - (cy - p[1]) * dx) / l);
        });
        const pu = (x, y, z, n, e, m) => v.push(x - cx, y - cy, z, ...n, ...c, e, m);
        P.forEach((p, i) => {
          const q = P[(i + 1) % P.length];
          const dx = q[0] - p[0],
            dy = q[1] - p[1],
            l = Math.hypot(dx, dy) || 1,
            nn = [dy / l, -dx / l, 0];
          const e2 = Math.abs((cx - p[0]) * dy - (cy - p[1]) * dx) / l;
          pu(cx, cy, 0, [0, 0, 1], e2, 0);
          pu(p[0], p[1], 0, [0, 0, 1], 0, 0);
          pu(q[0], q[1], 0, [0, 0, 1], 0, 0);
          pu(cx, cy, -th, [0, 0, -1], 1, 1);
          pu(q[0], q[1], -th, [0, 0, -1], 1, 1);
          pu(p[0], p[1], -th, [0, 0, -1], 1, 1);
          pu(p[0], p[1], 0, nn, 1, 1);
          pu(p[0], p[1], -th, nn, 1, 1);
          pu(q[0], q[1], -th, nn, 1, 1);
          pu(p[0], p[1], 0, nn, 1, 1);
          pu(q[0], q[1], -th, nn, 1, 1);
          pu(q[0], q[1], 0, nn, 1, 1);
        });
      });
      if (!vb) vb = { b: gl.createBuffer(), a: gl.createVertexArray() };
      gl.bindVertexArray(vb.a);
      gl.bindBuffer(gl.ARRAY_BUFFER, vb.b);
      gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(v), gl.DYNAMIC_DRAW);
      const st = 48;
      [
        [0, 3, 0],
        [1, 3, 12],
        [2, 4, 24],
        [3, 2, 40],
      ].forEach(([l, n, of]) => {
        gl.enableVertexAttribArray(l);
        gl.vertexAttribPointer(l, n, gl.FLOAT, false, st, of);
      });
      gl.bindVertexArray(null);
      nv = v.length / 12;
      return I;
    };
    let imp = [0, 0];
    return {
      step(o, W, H) {
        if (!T || T.w !== W || T.h !== H) {
          E.free(T);
          T = E.target3d(W, H);
        }
        const PER = 12,
          ph = o.t % PER,
          c = Math.floor(o.t / PER),
          kk = c + '|' + o.asp.toFixed(2);
        if (kk !== key) {
          key = kk;
          imp = build(o.asp, c + 3);
        }
        let S;
        if (ph < 2.2) S = ph - 2.2;
        else if (ph < 7.4) S = ph - 2.2;
        else {
          const u = Math.min(1, (ph - 7.4) / 3.3);
          S = 5.2 * (1 - u * u * (3 - 2 * u)) * Math.pow(1 - u, 0.35) - 0.02;
          if (u >= 1) S = -1.2;
        }
        const B = FXL.find(f => f.id === BH[Math.min(4, Math.floor(o.k[0] * 4.99))]);
        let bg = null;
        if (S > -0.05)
          bg = E.draw(
            B,
            mem,
            {
              ...o,
              k: (B.ks || [])
                .map(x => x[1])
                .concat([0.5, 0.5, 0.5, 0.5])
                .slice(0, 4),
              q: (o.q || E.q) * 0.8,
              obs: null,
            },
            o.wait,
          );
        gl.bindFramebuffer(gl.FRAMEBUFFER, T.ms);
        gl.viewport(0, 0, W, H);
        gl.clearColor(0, 0, 0, 1);
        gl.clearDepth(1);
        gl.depthMask(true);
        gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
        gl.disable(gl.DEPTH_TEST);
        if (bg) {
          const P = E.prog('st.b', VFULL, SP);
          if (E.ready(P, true)) {
            E.use(P);
            E.bind(0, bg.tex);
            E.set(P, { uD: 0, uA: Math.min(1, Math.max(0, S * 3 + 0.2)) });
            gl.disable(gl.BLEND);
            E.tri();
          }
        }
        const P = E.prog('st.m', VS, FS2);
        if (E.ready(P, true)) {
          gl.enable(gl.DEPTH_TEST);
          gl.depthFunc(gl.LESS);
          gl.disable(gl.BLEND);
          E.use(P);
          E.set(P, { ...E.base(o), uS: S, uI: imp, uR: [W, H] });
          gl.bindVertexArray(vb.a);
          gl.drawArrays(gl.TRIANGLES, 0, nv);
          gl.bindVertexArray(null);
        }
        if (S > 0) {
          const Q = E.prog('st.d', DV, DF);
          if (E.ready(Q, true)) {
            gl.enable(gl.BLEND);
            gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
            gl.depthMask(false);
            E.use(Q);
            E.set(Q, { uS: S, uAsp: o.asp, uPx: H, uI: imp, uCo: [0.62, 0.58, 0.54] });
            gl.bindVertexArray(E.vao);
            gl.drawArrays(gl.POINTS, 0, 1400);
            gl.depthMask(true);
            gl.disable(gl.BLEND);
          }
        }
        gl.disable(gl.DEPTH_TEST);
        E.flat(T);
        return T;
      },
      free() {
        E.free(T);
        if (vb) {
          gl.deleteBuffer(vb.b);
          gl.deleteVertexArray(vb.a);
        }
      },
    };
  },
);

/* ---------- 3D candy that piles up around your door ---------- */
// push ball b out of the shape P
function pushOut(b, P) {
  const X =
    P.bb ||
    (P.bb = [
      Math.min(...P.map(p => p[0])),
      Math.max(...P.map(p => p[0])),
      Math.min(...P.map(p => p[1])),
      Math.max(...P.map(p => p[1])),
    ]);
  if (b.x < X[0] - b.r || b.x > X[1] + b.r || b.y < X[2] - b.r || b.y > X[3] + b.r) return false;
  let best = 1e9,
    qx = 0,
    qy = 0,
    c = false;
  for (let i = 0, j = P.length - 1; i < P.length; j = i++) {
    const a = P[j],
      e = P[i],
      dx = e[0] - a[0],
      dy = e[1] - a[1],
      l = dx * dx + dy * dy || 1e-9,
      t = Math.max(0, Math.min(1, ((b.x - a[0]) * dx + (b.y - a[1]) * dy) / l)),
      px = a[0] + dx * t,
      py = a[1] + dy * t,
      d = Math.hypot(b.x - px, b.y - py);
    if (d < best) {
      best = d;
      qx = px;
      qy = py;
    }
    if (e[1] > b.y !== a[1] > b.y && b.x < ((a[0] - e[0]) * (b.y - e[1])) / (a[1] - e[1]) + e[0]) c = !c;
  }
  if (c) {
    const k = best || 1e-6;
    b.x = qx + ((qx - b.x) / k) * b.r;
    b.y = qy + ((qy - b.y) / k) * b.r;
    b.px = b.x;
    b.py = b.y;
    return true;
  }
  if (best < b.r) {
    const k = best || 1e-6;
    b.x = qx + ((b.x - qx) / k) * b.r;
    b.y = qy + ((b.y - qy) / k) * b.r;
    b.px += (b.x - b.px) * 0.2;
    return true;
  }
  return false;
}
sxd(
  'candy',
  'Candy pile',
  'Hits your door',
  {
    q: 1,
    ks: [
      ['Size', 0.45],
      ['Candy or balls', 0],
    ],
    wall: 1,
    warm: 9,
    own: 1,
  },
  E => {
    const gl = E.gl;
    let T,
      B = [],
      key = '',
      ph = 0,
      spawn = 0,
      lc = 0,
      vb;
    const N = 700,
      dat = new Float32Array(N * 12);
    const VS = `#version 300 es
precision highp float;
layout(location = 0) in vec4 aB;
layout(location = 1) in vec4 aQ;
layout(location = 2) in vec4 aS;
uniform float uAsp;
out vec2 vQ;
flat out vec4 vR, vI;
void main() {
  vec2 q = vec2(gl_VertexID & 1, gl_VertexID >> 1) * 2. - 1.;
  q *= 1.04;
  vQ = q;
  vR = aQ;
  vI = vec4(aS.xyz, aB.w);
  vec2 p = aB.xy + q * aB.z;
  gl_Position = vec4(p.x / uAsp, p.y, 0., 1.);
}
`;
    const FS2 =
      HEAD.replace('in vec2 vUV;', 'in vec2 vQ;flat in vec4 vR,vI;') +
      `
vec3 qr(vec4 q, vec3 v) {
  return v + 2. * cross(q.xyz, cross(q.xyz, v) + q.w * v);
}
void main() {
  float r2 = dot(vQ, vQ);
  float aa = fwidth(length(vQ)) * 1.2 + .002;
  float a = smoothstep(1., 1. - aa * 1.5, sqrt(r2));
  if (a < .004) discard;
  vec3 n = vec3(vQ, sqrt(max(1. - r2, 0.)));
  vec3 o = qr(vec4(-vR.xyz, vR.w), n);
  float st = vI.x;
  vec3 K = uC2, K2 = mix(uC2, uC3, .45), Wh = vec3(.97, .95, .94);
  if (uRain > .5) {
    K = hsv(vI.z);
    K2 = mix(K, vec3(1.), .45);
  }
  float w = 0.;
  float ph = atan(o.y, o.x), th = acos(clamp(o.z, -1., 1.));
  if (uK.y > .5) {
    K = mix(K, uC3 * .7 + .3, step(.72, vI.z));
    w = 0.;
  } else if (st < .5) {
    w = smoothstep(-.10, .10, sin(ph * 6. + th * 3.4));
  } else if (st < 1.5) {
    w = smoothstep(-.12, .12, sin(ph * 4. - th * 5.));
  } else if (st < 2.5) {
    w = smoothstep(-.10, .10, sin(o.y * 11.));
  } else if (st < 3.5) {
    vec3 g = abs(fract(o * 2.2 + .5) - .5);
    w = smoothstep(.30, .24, length(g));
  } else if (st < 4.5) {
    w = smoothstep(-.12, .12, sin(o.y * 10. + sin(ph * 8.) * 1.1));
  } else {
    w = smoothstep(.20, .16, abs(o.y)) * (1. - smoothstep(.07, .04, abs(o.y)));
  }
  vec3 al = mix(mix(K, K2, step(.60, vI.y)), Wh, w);
  vec3 L = normalize(vec3(-.45 + .12 * sin(uT * .4), .72, .62));
  float df = max(dot(n, L), 0.);
  vec3 r = reflect(vec3(0., 0., -1.), n);
  float ao = mix(1., .38, vI.w) * (.62 + .38 * smoothstep(-.9, .35, n.y + n.z * .6));
  vec3 c = al * (.13 + .95 * df) * ao + al * al * .10 * (1. - n.z);
  vec2 wn = vec2(r.x + .50, r.y - .52);
  float win = smoothstep(.20, .15, abs(wn.x)) * smoothstep(.17, .12, abs(wn.y));
  c += vec3(1.) * win * .62 * ao + vec3(1.) * pow(max(dot(r, L), 0.), 90.) * .7 * ao;
  c += mix(vec3(1.), al, .3) * pow(1. - n.z, 3.5) * .30 * ao;
  c += vec3(.6, .75, 1.) * smoothstep(.12, .05, length(vec2(r.x - .62, r.y + .35))) * .16;
  c *= 1. + uBeat * .35;
  oC = vec4(tone(c * 1.32) * a, a);
}
`;
    const init = () => {
      vb = { a: gl.createVertexArray(), b: gl.createBuffer() };
      gl.bindVertexArray(vb.a);
      gl.bindBuffer(gl.ARRAY_BUFFER, vb.b);
      gl.bufferData(gl.ARRAY_BUFFER, dat.byteLength, gl.DYNAMIC_DRAW);
      for (let i = 0; i < 3; i++) {
        gl.enableVertexAttribArray(i);
        gl.vertexAttribPointer(i, 4, gl.FLOAT, false, 48, i * 16);
        gl.vertexAttribDivisor(i, 1);
      }
      gl.bindVertexArray(null);
    };
    const qm = (a, b) => [
      a[3] * b[0] + a[0] * b[3] + a[1] * b[2] - a[2] * b[1],
      a[3] * b[1] - a[0] * b[2] + a[1] * b[3] + a[2] * b[0],
      a[3] * b[2] + a[0] * b[1] - a[1] * b[0] + a[2] * b[3],
      a[3] * b[3] - a[0] * b[0] - a[1] * b[1] - a[2] * b[2],
    ];
    const spin = (b, vx, vy) => {
      const d = Math.hypot(vx, vy);
      if (d < 1e-6) return;
      const an = Math.min(0.5, d / b.r) * 0.5,
        s = Math.sin(an) / d;
      let q = qm([-vy * s, vx * s, -vx * s * 0.9, Math.cos(an)], b.q);
      const l = Math.hypot(...q);
      b.q = q.map(v => v / l);
    };
    return {
      step(o, W, H) {
        if (!vb) init();
        if (!T || T.w !== W || T.h !== H) {
          E.free(T);
          T = E.target(W, H);
        }
        const asp = o.asp,
          r0 = 0.04 + 0.075 * o.k[0],
          kk = asp.toFixed(2) + '|' + r0.toFixed(3);
        if (kk !== key) {
          key = kk;
          B = [];
          ph = 0;
          spawn = 0;
          lc = 0;
        }
        const max = Math.min(N, Math.floor(((asp * 4) / (Math.PI * r0 * r0)) * 0.52)),
          dt = Math.min(o.dt || 1 / 60, 1 / 30);
        ph += dt;
        const cyc = ph % 40,
          drain = cyc > 34.5;
        if (cyc < lc) B = [];
        lc = cyc;
        if (!drain && B.length < max) {
          spawn += dt * (max / 17) * (1 + (o.beat || 0) * 2);
          while (spawn > 1 && B.length < max) {
            spawn--;
            const r = r0 * (0.8 + Math.random() * 0.42),
              x = (Math.random() * 2 - 1) * (asp - r),
              y = 1 + r + Math.random() * 0.35;
            let q = [Math.random() - 0.5, Math.random() - 0.5, Math.random() - 0.5, Math.random() - 0.5];
            const l = Math.hypot(...q) || 1;
            B.push({
              x,
              y,
              px: x + (Math.random() - 0.5) * 0.008,
              py: y + 0.01,
              r,
              q: q.map(v => v / l),
              s: Math.floor(Math.random() * 6),
              v: Math.random(),
              c: Math.random(),
              n: 0,
            });
          }
        }
        const M = o.polys || [],
          sub = 2,
          h = dt / sub,
          cell = r0 * 2.6,
          G = 4.6;
        for (let s = 0; s < sub; s++) {
          for (const b of B) {
            const vx = (b.x - b.px) * 0.995,
              vy = (b.y - b.py) * 0.995;
            b.px = b.x;
            b.py = b.y;
            b.x += vx;
            b.y += vy - G * h * h;
            b.mx = vx;
            b.my = vy;
          }
          for (let it = 0; it < 3; it++) {
            const g = new Map();
            B.forEach((b, i) => {
              b.n = it ? b.n : 0;
              const k = Math.floor(b.x / cell + 400) * 4096 + Math.floor(b.y / cell + 400);
              let a = g.get(k);
              if (!a) g.set(k, (a = []));
              a.push(i);
            });
            for (let i = 0; i < B.length; i++) {
              const b = B[i],
                gx = Math.floor(b.x / cell + 400),
                gy = Math.floor(b.y / cell + 400);
              for (let ox = -1; ox <= 1; ox++)
                for (let oy = -1; oy <= 1; oy++) {
                  const a = g.get((gx + ox) * 4096 + gy + oy);
                  if (!a) continue;
                  for (const j of a) {
                    if (j <= i) continue;
                    const q = B[j],
                      dx = q.x - b.x,
                      dy = q.y - b.y,
                      m = b.r + q.r,
                      d2 = dx * dx + dy * dy;
                    if (d2 > 0 && d2 < m * m) {
                      const d = Math.sqrt(d2),
                        p = (m - d) / 2 / d;
                      b.x -= dx * p;
                      b.y -= dy * p;
                      q.x += dx * p;
                      q.y += dy * p;
                      if (dy > 0) b.n++;
                      else q.n++;
                    }
                  }
                }
            }
            for (const b of B) {
              if (b.x < b.r - asp) b.x = b.r - asp;
              if (b.x > asp - b.r) b.x = asp - b.r;
              if (!drain && b.y < b.r - 1) {
                b.y = b.r - 1;
                b.px += (b.x - b.px) * 0.15;
              }
              for (const P of M) pushOut(b, P);
            }
          }
          for (const b of B) spin(b, b.x - b.px, 0);
        }
        if (drain) B = B.filter(b => b.y > -1 - b.r * 2);
        B.forEach((b, i) => {
          b.ao = (b.ao || 0) + (Math.min(1, b.n / 7) - (b.ao || 0)) * 0.08;
          dat.set([b.x, b.y, b.r, b.ao, ...b.q, b.s, b.v, b.c, 0], i * 12);
        });
        E.to(T);
        gl.clearColor(0, 0, 0, 1);
        gl.clear(gl.COLOR_BUFFER_BIT);
        const P = E.prog('cd', VS, FS2);
        if (!E.ready(P, true)) return T;
        E.use(P);
        const cl =
          o.pal || o.rain
            ? o.cols
            : [
                [0.42, 0, 0.03],
                [0.86, 0.015, 0.07],
                [1, 0.42, 0.56],
              ];
        E.set(P, { ...E.base(o), uC1: cl[0], uC2: cl[1], uC3: cl[2], uR: [W, H] });
        gl.bindVertexArray(vb.a);
        gl.bindBuffer(gl.ARRAY_BUFFER, vb.b);
        gl.bufferSubData(gl.ARRAY_BUFFER, 0, dat.subarray(0, B.length * 12));
        gl.enable(gl.BLEND);
        gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
        gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, B.length);
        gl.disable(gl.BLEND);
        gl.bindVertexArray(null);
        return T;
      },
      free() {
        E.free(T);
        if (vb) {
          gl.deleteBuffer(vb.b);
          gl.deleteVertexArray(vb.a);
        }
      },
    };
  },
);

/* ---------- snow that piles up, with icicles ---------- */
sxd(
  'pile',
  'Snow piling up',
  'Hits your door',
  {
    q: 1,
    ks: [
      ['How fast', 0.5],
      ['Snowfall', 0.5],
    ],
    wall: 1,
    warm: 26,
  },
  E => {
    const gl = E.gl;
    const N = 384,
      R = 10;
    let O,
      tx,
      key = '',
      sf = [],
      age = 0,
      buf = new Float32Array(N * R * 4);
    const mem = {};
    const FR =
      HEAD +
      `
uniform sampler2D uH, uF;
uniform float uAge, uNs;
vec4 hs(float x, int j) {
  x = clamp(x * 384. - .5, 0., 382.99);
  int i = int(x);
  vec4 A = texelFetch(uH, ivec2(i, j), 0), B = texelFetch(uH, ivec2(i + 1, j), 0);
  if (A.x < -5.) return fract(x) > .5 ? B : A;
  if (B.x < -5.) return fract(x) < .5 ? A : B;
  return mix(A, B, fract(x));
}
void main() {
  vec2 p = (vUV - .5) * vec2(2. * uAsp, 2.);
  vec3 c = texture(uF, vUV).rgb;
  float o = texture(uOb, vUV).r;
  c *= 1. - smoothstep(.45, .55, o);
  for (int j = 0; j < int(uNs); j++) {
    vec4 a = hs(vUV.x, j);
    if (a.z > -5.) {
      float q = p.x / .052;
      float id = floor(q);
      for (int k = -1; k <= 1; k++) {
        float i = id + float(k);
        vec3 h = h3(vec3(i, float(j), 5.));
        float cxx = (i + .5 + (h.x - .5) * .6) * .052;
        vec4 s = hs(cxx / (2. * uAsp) + .5, j);
        if (s.z < -5.) continue;
        float ln = (.05 + .26 * h.y * h.y * h.y + .05 * h.z) * sat(uAge * .055 - h.z * .35);
        float y = s.z - p.y;
        if (y < -.004 || y > ln || ln < .012) continue;
        float t = y / ln;
        float w = (.0085 + .011 * h.y) * (1. - t) * (1. + .22 * sin(t * 24. + h.x * 9.)) + .0012;
        float d = abs(p.x - cxx) - w;
        if (d < 0.) {
          float x = (p.x - cxx) / w;
          float z = sqrt(max(1. - x * x, 0.));
          vec3 ic = vec3(.30, .48, .66) * (.25 + .35 * z) +
                    vec3(.85, .95, 1.) * (pow(max(0., 1. - abs(x + .45) * 2.6), 2.) * .85 +
                                          pow(1. - z, 2.) * .40 + .25 * smoothstep(.12, .0, abs(x - .5)));
          ic *= .75 + .35 * sin(t * 24. + h.x * 9.);
          c = mix(c, ic, .90 * smoothstep(0., -.002, d));
        }
      }
    }
    if (a.y > .002) {
      float d = a.x + a.y - p.y;
      float und = p.y - a.x;
      if (d > 0. && und > -.012 - .02 * sat(a.y * 4.)) {
        float e = .012;
        vec4 l = hs(vUV.x - e, j), r = hs(vUV.x + e, j);
        float sp2 = 4.;
        if (l.x < -5.) {
          l = a;
          sp2 = 2.;
        }
        if (r.x < -5.) {
          r = a;
          sp2 = 2.;
        }
        float sl = ((r.x + r.y) - (l.x + l.y)) / (sp2 * e * uAsp);
        float dp = sat(d / max(a.y, .02));
        vec3 n = normalize(vec3(-sl * .9 * (1. - dp * .6), .95 - dp * .85, .55 + dp * .5));
        float gn = fbt(p * 17.) * .6 + vn(p * 120.) * .4;
        n = normalize(n + vec3(vn(p * 60.) - .5, vn(p * 60. + 7.) - .5, 0.) * .34);
        vec3 L = normalize(vec3(-.45, .70, .55));
        float df = max(dot(n, L), 0.);
        vec3 s = mix(vec3(.16, .24, .44), vec3(1., 1., 1.02), df * .95) * (.78 + .26 * gn);
        s += vec3(.35, .45, .65) * exp(-d * 34.) * .55;
        s *= mix(1., .60, smoothstep(.25, 1., dp));
        float gl1 = step(.985, h1(floor(p * 210.))) *
                    pow(.5 + .5 * sin(uT * 2.6 + h1(floor(p * 210.) + 3.) * 60.), 12.);
        s += vec3(1.) * gl1 * .9;
        float a2 = smoothstep(0., .006, d) * smoothstep(-.012 - .02 * sat(a.y * 4.), .004, und);
        c = mix(c, nat(s), a2);
      }
    }
  }
  oC = vec4(tone(c * 1.12), 1.);
}
`;
    return {
      step(o, W, H) {
        if (!O || O.w !== W || O.h !== H) {
          E.free(O);
          O = E.target(W, H);
        }
        if (!tx) {
          tx = gl.createTexture();
          gl.bindTexture(gl.TEXTURE_2D, tx);
          gl.texStorage2D(gl.TEXTURE_2D, 1, gl.RGBA32F, N, R);
          [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER].forEach(f =>
            gl.texParameteri(gl.TEXTURE_2D, f, gl.NEAREST),
          );
        }
        const asp = o.asp,
          kk = polyKey(o);
        if (kk !== key) {
          key = kk;
          const old = sf;
          sf = [];
          const X = i => (((i + 0.5) / N) * 2 - 1) * asp;
          const fl = {
            y: new Float32Array(N).fill(-1),
            b: new Float32Array(N).fill(-9),
            h: new Float32Array(N),
          };
          sf.push(fl);
          const rows = new Map();
          (o.polys || []).forEach((P, pi) => {
            const g = P.g === undefined ? 'p' + pi : P.g;
            let s = rows.get(g);
            if (!s) {
              if (rows.size >= R - 1) return;
              rows.set(
                g,
                (s = {
                  y: new Float32Array(N).fill(-9),
                  b: new Float32Array(N).fill(-9),
                  h: new Float32Array(N),
                }),
              );
              sf.push(s);
            }
            for (let i = 0; i < N; i++) {
              const x = X(i);
              let t = -9,
                b = 9;
              for (let a = 0, j = P.length - 1; a < P.length; j = a++) {
                const p = P[j],
                  q = P[a];
                if (p[0] > x !== q[0] > x) {
                  const y = p[1] + ((q[1] - p[1]) * (x - p[0])) / (q[0] - p[0]);
                  t = Math.max(t, y);
                  b = Math.min(b, y);
                }
              }
              if (t > -8) {
                if (s.y[i] < -8 || b < s.b[i]) s.b[i] = b;
                s.y[i] = Math.max(s.y[i], t);
              }
            }
          });
          if (old.length && old[0]) sf[0].h.set(old[0].h);
          if (sf.length === old.length) sf.forEach((s, i) => s.h.set(old[i].h));
          else age = Math.min(age, 2);
        }
        const dt = Math.min(o.dt || 1 / 60, 1 / 20);
        age += dt;
        const cyc = age % 80,
          melt = cyc > 70;
        const rate = 0.0042 * (0.25 + o.k[0] * 2.4) * (1 + (o.beat || 0));
        sf.forEach((s, si) => {
          const mx = si ? 0.22 : 0.42;
          for (let i = 0; i < N; i++) {
            if (s.y[i] < -8) continue;
            if (melt) {
              s.h[i] *= Math.exp(-dt * 0.7);
              continue;
            }
            let cov = 1;
            for (let j = 1; j < sf.length; j++)
              if (j !== si && sf[j].y[i] > -8 && sf[j].b[i] > s.y[i]) {
                cov = 0.42;
                break;
              }
            const n = 0.55 + 0.9 * Math.random();
            s.h[i] += rate * dt * 3.1 * cov * n * (1 - s.h[i] / mx);
          }
          const q = s.h,
            dx = (2 * asp) / N,
            lim = dx * 1.05;
          for (let it = 0; it < 3; it++)
            for (let i = 0; i < N; i++) {
              if (s.y[i] < -8) continue;
              for (const d of [-1, 1]) {
                const j = i + d;
                if (j < 0 || j >= N) continue;
                if (s.y[j] < -8) {
                  const m = 0.03;
                  if (q[i] > m) q[i] -= (q[i] - m) * 0.25;
                  continue;
                }
                const df = s.y[i] + q[i] - (s.y[j] + q[j]);
                if (df > lim && q[i] > 0) {
                  const mv = Math.min(q[i], (df - lim) * 0.25);
                  q[i] -= mv;
                  q[j] += mv;
                }
              }
            }
          smooth(s, N);
        });
        for (let j = 0; j < R; j++) {
          const s = sf[j];
          for (let i = 0; i < N; i++) {
            const k = (j * N + i) * 4;
            buf[k] = s ? s.y[i] : -9;
            buf[k + 1] = s && s.y[i] > -8 ? s.h[i] : 0;
            buf[k + 2] = s ? s.b[i] : -9;
            buf[k + 3] = 0;
          }
        }
        const F = FXL.find(f => f.id === 'snow'),
          fl = E.draw(F, mem, { ...o, k: [0.25 + 0.75 * o.k[1], 0.25, 0.5, 0.5], obs: null }, true);
        E.bind(0, tx);
        gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, N, R, gl.RGBA, gl.FLOAT, buf);
        E.pass(
          'pl',
          FR,
          O,
          { ...E.base(o), uR: [W, H], uAge: melt ? Math.max(0, (80 - cyc) * 2) : cyc, uNs: sf.length },
          { uH: tx, uF: fl ? fl.tex : E.black, uN: E.noise, uOb: o.obs || E.black },
        );
        return O;
      },
      free() {
        E.free(O);
        if (tx) gl.deleteTexture(tx);
      },
    };
    function smooth(s, n) {
      const q = s.h;
      for (let i = 1; i < n - 1; i++)
        if (s.y[i - 1] > -8 && s.y[i + 1] > -8 && s.y[i] > -8)
          q[i] += (q[i - 1] + q[i + 1] - 2 * q[i]) * 0.06;
    }
  },
);

/* ---------- sparks and rain that bounce off your door ---------- */
function simDrops(M) {
  return E => {
    const gl = E.gl;
    const TR = M ? 2 : 7,
      N = M ? 2600 : 900;
    let T,
      vb,
      key = '',
      G,
      P = [],
      acc = 0;
    const VS = `#version 300 es
precision highp float;
layout(location = 0) in vec2 aP;
layout(location = 1) in vec4 aC;
layout(location = 2) in vec2 aU;
uniform float uAsp;
out vec4 vC;
out vec2 vU;
void main() {
  vC = aC;
  vU = aU;
  gl_Position = vec4(aP.x / uAsp, aP.y, 0., 1.);
}
`;
    const FS2 = `#version 300 es
precision highp float;
in vec4 vC;
in vec2 vU;
out vec4 oC;
void main() {
  float a = exp(-vU.x * vU.x * 5.);
  oC = vec4(vC.rgb * a * vC.a + vec3(1.) * pow(a, 6.) * vC.a * ${M ? '.35' : '.55'}, 1.);
}
`;
    const V = new Float32Array(N * 6 * 8 * (M ? 1 : TR - 1));
    return {
      step(o, W, H) {
        if (!vb) {
          vb = { a: gl.createVertexArray(), b: gl.createBuffer() };
          gl.bindVertexArray(vb.a);
          gl.bindBuffer(gl.ARRAY_BUFFER, vb.b);
          gl.bufferData(gl.ARRAY_BUFFER, V.byteLength, gl.DYNAMIC_DRAW);
          [
            [0, 2, 0],
            [1, 4, 8],
            [2, 2, 24],
          ].forEach(([l, n, f]) => {
            gl.enableVertexAttribArray(l);
            gl.vertexAttribPointer(l, n, gl.FLOAT, false, 32, f);
          });
          gl.bindVertexArray(null);
        }
        if (!T || T.w !== W || T.h !== H) {
          E.free(T);
          T = E.target(W, H);
        }
        const asp = o.asp,
          kk = polyKey(o);
        if (kk !== key) {
          key = kk;
          G = polyGrid(o.polys || [], asp);
        }
        const dt = Math.min(o.dt || 1 / 60, 1 / 30),
          rate = (M ? 620 + 1500 * o.k[0] : 170 + 620 * o.k[0]) * (1 + (o.beat || 0) * 2.5);
        acc += dt * rate;
        while (acc > 1) {
          acc--;
          if (P.length >= N) continue;
          if (M) {
            const x = (Math.random() * 2.2 - 1.1) * asp;
            P.push({
              x,
              y: 1.05 + Math.random() * 0.4,
              vx: -0.1,
              vy: -3.6 - Math.random() * 1.2,
              k: 0,
              l: 9,
              z: 0.4 + 0.6 * Math.random(),
            });
          } else {
            const n = 3,
              i = Math.floor(Math.random() * n),
              x = (((i + 0.5) / n) * 2 - 1) * asp * 0.82 + 0.1 * Math.sin(o.t * 0.7 + i * 2);
            const a = -Math.PI / 2 + (Math.random() - 0.5) * 1.5 + 0.6 * Math.sin(o.t * 0.9 + i * 2.1),
              s = 0.5 + Math.random() * 1.9;
            P.push({
              x,
              y: 1.02,
              vx: Math.cos(a) * s,
              vy: Math.sin(a) * s * 0.6,
              k: 0,
              l: 1.1 + Math.random() * 1.7,
              a: 0,
              h: [[x, 1.02]],
              z: Math.random(),
            });
          }
        }
        const nw = [];
        for (const p of P) {
          p.a = (p.a || 0) + dt;
          p.vy -= (M ? (p.k ? 4.2 : 1.5) : 2.5) * dt;
          const sp = Math.hypot(p.vx, p.vy),
            n = Math.max(1, Math.ceil((sp * dt) / 0.012));
          for (let s = 0; s < n; s++) {
            const x = p.x + (p.vx * dt) / n,
              y = p.y + (p.vy * dt) / n;
            if (G.hit(x, y) || (y < -1 && p.y >= -1)) {
              const nn = y < -1 ? [0, 1] : G.nor(x, y);
              if (M) {
                if (!p.k) {
                  for (let j = 0; j < 3; j++)
                    if (P.length + nw.length < N && Math.random() < 0.75) {
                      const a = Math.atan2(nn[1], nn[0]) + (Math.random() - 0.5) * 2.1,
                        v = 0.35 + Math.random() * 0.75;
                      nw.push({
                        x: p.x,
                        y: p.y + 0.004,
                        vx: Math.cos(a) * v,
                        vy: Math.sin(a) * v,
                        k: 1,
                        l: 0.16 + Math.random() * 0.26,
                        a: 0,
                        z: p.z,
                      });
                    }
                }
                p.l = -1;
                break;
              }
              const d = p.vx * nn[0] + p.vy * nn[1];
              if (d < 0) {
                const e = 1.42 + 0.3 * Math.random();
                p.vx -= d * nn[0] * e;
                p.vy -= d * nn[1] * e;
                p.vx = p.vx * 0.84 + (Math.random() - 0.5) * 0.22;
                p.vy *= 0.92;
                p.b = (p.b || 0) + 1;
                p.l *= 0.86;
              }
              break;
            }
            p.x = x;
            p.y = y;
          }
          if (!M) {
            p.h.unshift([p.x, p.y]);
            if (p.h.length > TR) p.h.pop();
          }
        }
        P = P.filter(p => p.a < p.l && p.y > -1.15).concat(nw);
        let k = 0;
        const C = o.cols,
          seg = (a, b, w, c0, a0, a1) => {
            let dx = b[0] - a[0],
              dy = b[1] - a[1];
            const l = Math.hypot(dx, dy) || 1e-6;
            dx /= l;
            dy /= l;
            const nx = -dy * w,
              ny = dx * w,
              q = [
                [a[0] + nx, a[1] + ny, a0, 1],
                [a[0] - nx, a[1] - ny, a0, -1],
                [b[0] + nx, b[1] + ny, a1, 1],
                [b[0] - nx, b[1] - ny, a1, -1],
              ];
            for (const i of [0, 1, 2, 2, 1, 3]) {
              const v = q[i];
              V[k++] = v[0];
              V[k++] = v[1];
              V[k++] = c0[0];
              V[k++] = c0[1];
              V[k++] = c0[2];
              V[k++] = v[2];
              V[k++] = v[3];
              V[k++] = 0;
            }
          };
        for (const p of P) {
          if (k > V.length - 48 * TR) break;
          if (M) {
            const c = o.pal ? C[1] : [0.62, 0.8, 1];
            if (p.k) {
              seg(
                [p.x, p.y],
                [p.x - p.vx * 0.026, p.y - p.vy * 0.026],
                0.0085,
                c,
                1.9 * (1 - p.a / p.l),
                0.5,
              );
            } else
              seg(
                [p.x, p.y],
                [p.x - p.vx * 0.046 * p.z, p.y - p.vy * 0.046 * p.z],
                0.004 + 0.0035 * p.z,
                c,
                1.25 * p.z,
                0.06,
              );
          } else {
            const f = 1 - p.a / p.l,
              c = o.pal
                ? o.rain
                  ? hs1(p.z)
                  : f > 0.5
                    ? C[2]
                    : C[1]
                : [1, 0.3 + 0.55 * f * f, 0.04 + 0.5 * f * f * f];
            for (let i = 0; i < p.h.length - 1; i++)
              seg(
                p.h[i],
                p.h[i + 1],
                (0.0042 + 0.0035 * f) * (1 - (i / TR) * 0.6),
                c,
                Math.pow(f, 0.7) * 1.35 * (1 - i / TR),
                Math.pow(f, 0.7) * 1.35 * (1 - (i + 1) / TR),
              );
          }
        }
        E.to(T);
        gl.clearColor(0, 0, 0, 1);
        gl.clear(gl.COLOR_BUFFER_BIT);
        const Q = E.prog('dr' + M, VS, FS2);
        if (E.ready(Q, true) && k) {
          E.use(Q);
          E.set(Q, { uAsp: asp });
          gl.bindVertexArray(vb.a);
          gl.bindBuffer(gl.ARRAY_BUFFER, vb.b);
          gl.bufferSubData(gl.ARRAY_BUFFER, 0, V.subarray(0, k));
          gl.enable(gl.BLEND);
          gl.blendFunc(gl.ONE, gl.ONE);
          gl.drawArrays(gl.TRIANGLES, 0, k / 8);
          gl.disable(gl.BLEND);
          gl.bindVertexArray(null);
        }
        return T;
      },
      free() {
        E.free(T);
        if (vb) {
          gl.deleteBuffer(vb.b);
          gl.deleteVertexArray(vb.a);
        }
      },
    };
  };
}
sxd(
  'sparks',
  'Sparks bounce off',
  'Hits your door',
  { ks: [['Amount', 0.5]], wall: 1, warm: 4 },
  simDrops(0),
);
sxd(
  'splash',
  'Rain splashes on it',
  'Hits your door',
  { ks: [['Amount', 0.5]], wall: 1, warm: 3 },
  simDrops(1),
);

/* ---------- ivy that grows around your door ---------- */
sxd('ivy', 'Ivy grows around it', 'Hits your door', { ks: [['Flowers', 0.35]], wall: 1, warm: 14 }, E => {
  const gl = E.gl;
  let T,
    cv,
    g,
    key = '',
    V = [],
    lf = [],
    age = 0,
    leaf = [];
  const mk = () => {
    leaf = [];
    for (let v = 0; v < 6; v++) {
      const c = document.createElement('canvas');
      c.width = c.height = 96;
      const x = c.getContext('2d');
      x.translate(48, 90);
      const G = [
        [34, 86, 28],
        [46, 110, 34],
        [26, 70, 30],
        [62, 122, 40],
        [88, 132, 46],
        [30, 92, 44],
      ][v];
      const p = new Path2D();
      p.moveTo(0, 0);
      p.bezierCurveTo(-14, -6, -30, -4, -40, -22);
      p.bezierCurveTo(-32, -28, -30, -34, -34, -50);
      p.bezierCurveTo(-22, -48, -14, -54, 0, -86);
      p.bezierCurveTo(14, -54, 22, -48, 34, -50);
      p.bezierCurveTo(30, -34, 32, -28, 40, -22);
      p.bezierCurveTo(30, -4, 14, -6, 0, 0);
      const lg = x.createLinearGradient(-36, -70, 34, -6);
      lg.addColorStop(0, `rgb(${G.map(q => Math.min(255, q * 1.75))})`);
      lg.addColorStop(0.5, `rgb(${G})`);
      lg.addColorStop(1, `rgb(${G.map(q => q * 0.42)})`);
      x.fillStyle = lg;
      x.fill(p);
      x.save();
      x.clip(p);
      x.fillStyle = 'rgba(0,0,0,.20)';
      x.fillRect(0, -96, 60, 100);
      x.strokeStyle = `rgba(${G.map(q => Math.min(255, q * 2.3))},.75)`;
      x.lineWidth = 1.8;
      x.beginPath();
      x.moveTo(0, 0);
      x.lineTo(0, -82);
      x.moveTo(0, -16);
      x.lineTo(-36, -22);
      x.moveTo(0, -16);
      x.lineTo(36, -22);
      x.moveTo(0, -30);
      x.lineTo(-30, -48);
      x.moveTo(0, -30);
      x.lineTo(30, -48);
      x.stroke();
      x.lineWidth = 0.8;
      x.beginPath();
      for (let i = 0; i < 6; i++) {
        x.moveTo(0, -22 - i * 9);
        x.lineTo(-14 + i, -32 - i * 9);
        x.moveTo(0, -22 - i * 9);
        x.lineTo(14 - i, -32 - i * 9);
      }
      x.stroke();
      x.restore();
      leaf.push(c);
    }
    for (const col of [
      [255, 240, 246],
      [255, 120, 170],
      [255, 206, 84],
    ]) {
      const c = document.createElement('canvas');
      c.width = c.height = 96;
      const x = c.getContext('2d');
      x.translate(48, 48);
      for (let i = 0; i < 5; i++) {
        x.save();
        x.rotate(i * 1.2566);
        const lg = x.createRadialGradient(0, -8, 2, 0, -22, 26);
        lg.addColorStop(0, `rgb(${col.map(q => q * 0.6)})`);
        lg.addColorStop(0.6, `rgb(${col})`);
        lg.addColorStop(1, `rgb(${col.map(q => q * 0.82)})`);
        x.fillStyle = lg;
        x.beginPath();
        x.moveTo(0, 0);
        x.bezierCurveTo(-24, -14, -18, -42, 0, -38);
        x.bezierCurveTo(18, -42, 24, -14, 0, 0);
        x.fill();
        x.restore();
      }
      x.fillStyle = '#ffd23c';
      x.beginPath();
      x.arc(0, 0, 7, 0, 7);
      x.fill();
      x.fillStyle = '#b8730c';
      for (let i = 0; i < 7; i++) {
        x.beginPath();
        x.arc(Math.cos(i) * 4, Math.sin(i) * 4, 1.3, 0, 7);
        x.fill();
      }
      leaf.push(c);
    }
  };
  const plan = (o, W, H) => {
    V = [];
    lf = [];
    age = 0;
    g.clearRect(0, 0, W, H);
    const px = p => [((p[0] / o.asp) * 0.5 + 0.5) * W, (0.5 - p[1] * 0.5) * H];
    const Ps = (
        o.polys && o.polys.length
          ? o.polys
          : [
              [
                [-o.asp * 0.94, -0.9],
                [o.asp * 0.94, -0.9],
                [o.asp * 0.94, 0.9],
                [-o.asp * 0.94, 0.9],
              ],
            ]
      ).slice(0, 24),
      many = Ps.length > 8 ? 1 : Ps.length > 3 ? 2 : 3;
    Ps.forEach((P, pi) => {
      const Q = P.map(px);
      let L = 0;
      const sg = [];
      for (let i = 0; i < Q.length; i++) {
        const a = Q[i],
          b = Q[(i + 1) % Q.length],
          l = Math.hypot(b[0] - a[0], b[1] - a[1]);
        sg.push([a, b, l]);
        L += l;
      }
      const at = s => {
        s = ((s % L) + L) % L;
        for (const [a, b, l] of sg) {
          if (s <= l)
            return [
              a[0] + ((b[0] - a[0]) * s) / l,
              a[1] + ((b[1] - a[1]) * s) / l,
              (b[0] - a[0]) / l,
              (b[1] - a[1]) / l,
            ];
          s -= l;
        }
        return [...Q[0], 1, 0];
      };
      let lo = 0,
        by = -1;
      for (let s = 0; s < L; s += 6) {
        const y = at(s)[1];
        if (y > by) {
          by = y;
          lo = s;
        }
      }
      const cx = Q.reduce((a, q) => a + q[0], 0) / Q.length,
        cy = Q.reduce((a, q) => a + q[1], 0) / Q.length;
      for (const dir of [1, -1])
        for (let st = 0; st < many; st++) {
          const am = H * (0.008 + 0.013 * Math.random()),
            fr = 6.283 / (H * (0.1 + 0.09 * Math.random())),
            ph = Math.random() * 6.28,
            s0 = lo + (Math.random() - 0.5) * H * 0.1,
            ln = L * (0.44 + 0.12 * Math.random()),
            pts = [];
          for (let s = 0; s < ln; s += 3) {
            const q = at(s0 + dir * s);
            let nx = q[3],
              ny = -q[2];
            if ((q[0] + nx - cx) ** 2 + (q[1] + ny - cy) ** 2 < (q[0] - cx) ** 2 + (q[1] - cy) ** 2) {
              nx = -nx;
              ny = -ny;
            }
            const w = Math.sin(s * fr + ph) * am + H * 0.006 + Math.sin(s * fr * 0.37 + ph * 2) * am * 0.6;
            pts.push([q[0] + nx * w, q[1] + ny * w, nx, ny]);
          }
          V.push({
            pts,
            d: 0,
            sp: H * (0.085 + 0.05 * Math.random()),
            w: H * (0.0052 - 0.001 * st),
            del: st * 0.8 + pi * 0.3,
            nl: 0,
          });
        }
    });
  };
  return {
    step(o, W, H) {
      if (!leaf.length) mk();
      const cap = Math.min(1, 960 / W);
      W = Math.round(W * cap);
      H = Math.round(H * cap);
      const Wc = W,
        Hc = H;
      if (!cv) {
        cv = document.createElement('canvas');
        g = cv.getContext('2d');
      }
      const kk = polyKey(o) + W + 'x' + H;
      if (kk !== key) {
        key = kk;
        cv.width = Wc;
        cv.height = Hc;
        plan(o, Wc, Hc);
        if (!T || T.w !== W || T.h !== H) {
          E.free(T);
          T = E.target(W, H);
        }
      }
      const dt = Math.min(o.dt || 1 / 60, 1 / 20);
      age += dt;
      if (age > 75) {
        plan(o, Wc, Hc);
      }
      if (!this.back) {
        this.back = document.createElement('canvas');
      }
      const bk = this.back;
      if (bk.width !== Wc || bk.height !== Hc || age <= dt) {
        bk.width = Wc;
        bk.height = Hc;
      }
      const b = bk.getContext('2d');
      b.lineCap = 'round';
      for (const v of V) {
        if (age < v.del) continue;
        const n0 = Math.floor(v.d / 3);
        v.d += v.sp * dt * (1 + (o.beat || 0) * 1.5);
        const n1 = Math.min(v.pts.length - 1, Math.floor(v.d / 3));
        for (let i = n0; i < n1; i++) {
          const p = v.pts[i],
            q = v.pts[i + 1];
          b.strokeStyle = '#1d1408';
          b.lineWidth = v.w * 1.9;
          b.beginPath();
          b.moveTo(p[0], p[1]);
          b.lineTo(q[0], q[1]);
          b.stroke();
          b.strokeStyle = '#5a4022';
          b.lineWidth = v.w * 1.1;
          b.beginPath();
          b.moveTo(p[0] - v.w * 0.25, p[1] - v.w * 0.3);
          b.lineTo(q[0] - v.w * 0.25, q[1] - v.w * 0.3);
          b.stroke();
          v.nl -= 3;
          if (v.nl <= 0) {
            v.nl = Hc * (0.012 + 0.018 * Math.random());
            const sd = Math.random() < 0.5 ? 1 : -1,
              fw = Math.random() < o.k[0] * 0.22,
              a = Math.atan2(p[3] * sd, p[2] * sd) + Math.PI / 2 + (Math.random() - 0.5) * 1.3;
            lf.push({
              x: p[0],
              y: p[1],
              a: a + (Math.random() < 0.35 ? 0 : 0.5 * sd),
              s: 0,
              m: Hc * (fw ? 0.034 + 0.02 * Math.random() : 0.032 + 0.04 * Math.random()),
              i: fw ? 6 + Math.floor(Math.random() * 3) : Math.floor(Math.random() * 6),
              b: age,
              p: Math.random() * 6,
            });
          }
        }
      }
      g.setTransform(1, 0, 0, 1, 0, 0);
      g.fillStyle = '#000';
      g.fillRect(0, 0, Wc, Hc);
      g.drawImage(bk, 0, 0);
      for (const l of lf) {
        const k = Math.min(1, (age - l.b) / 1.5),
          s = (l.m * (1 - Math.pow(1 - k, 3))) / 96;
        if (s < 0.004) continue;
        const a = l.a + Math.sin(o.t * 1.3 + l.p) * 0.055 + (o.beat || 0) * 0.1 * Math.sin(l.p * 3),
          c = Math.cos(a) * s,
          n = Math.sin(a) * s,
          fl = l.i > 5;
        g.setTransform(c, n, -n, c, l.x + s * 7, l.y + s * 9);
        g.globalAlpha = 0.5;
        g.filter = 'none';
        g.globalCompositeOperation = 'source-over';
        g.setTransform(c, n, -n, c, l.x, l.y);
        g.globalAlpha = 1;
        g.drawImage(leaf[l.i], -48, fl ? -48 : -90);
      }
      if (o.polys && o.polys.length) {
        g.setTransform(1, 0, 0, 1, 0, 0);
      }
      E.bind(0, T.tex);
      gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, cv);
      gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false);
      return T;
    },
    free() {
      E.free(T);
    },
  };
});

/* ---------- drawings made with a 2D canvas ---------- */
function simDraw(fn, cap) {
  return E => {
    const gl = E.gl;
    let T,
      cv,
      g,
      st = { t: 0 };
    return {
      step(o, W, H) {
        const s = Math.min(1, (cap || 900) / W),
          w = Math.round(W * s),
          h = Math.round(H * s);
        if (!cv || cv.width !== w || cv.height !== h) {
          cv = cv || document.createElement('canvas');
          cv.width = w;
          cv.height = h;
          g = cv.getContext('2d');
          st = { t: 0 };
          E.free(T);
          T = E.target(w, h);
        }
        st.t += o.dt || 1 / 60;
        g.setTransform(1, 0, 0, 1, 0, 0);
        g.globalAlpha = 1;
        g.globalCompositeOperation = 'source-over';
        g.fillStyle = '#000';
        g.fillRect(0, 0, w, h);
        g.save();
        fn(g, st, o, w, h);
        g.restore();
        E.bind(0, T.tex);
        gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, cv);
        gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false);
        return T;
      },
      free() {
        E.free(T);
      },
    };
  };
}
const c255 = c => c.map(v => Math.round(Math.min(1, v) * 255)),
  rga = (c, a) => `rgba(${c[0]},${c[1]},${c[2]},${a})`;
const inkOf = o => (o.pal || o.rain ? (o.rain ? c255(hs1(o.t * 0.05)) : c255(o.cols[1])) : [0, 225, 255]);
function neon(g, p, k, w, a = 1) {
  g.save();
  g.globalCompositeOperation = 'lighter';
  g.lineCap = g.lineJoin = 'round';
  g.strokeStyle = rga(k, 0.07 * a);
  g.lineWidth = w * 7;
  g.stroke(p);
  g.strokeStyle = rga(k, 0.22 * a);
  g.lineWidth = w * 3;
  g.stroke(p);
  g.strokeStyle = rga(
    k.map(v => Math.min(255, v + 60)),
    Math.min(1, 0.95 * a),
  );
  g.lineWidth = w;
  g.stroke(p);
  g.restore();
}
const add3 = (a, b, s = 1) => [a[0] + b[0] * s, a[1] + b[1] * s, a[2] + b[2] * s],
  cross3 = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]],
  nrm3 = a => {
    const l = Math.hypot(a[0], a[1], a[2]) || 1;
    return [a[0] / l, a[1] / l, a[2] / l];
  };
function ring3(c, d, r, n) {
  let u = cross3(d, [0, 0, 1]);
  if (Math.hypot(u[0], u[1], u[2]) < 0.1) u = cross3(d, [1, 0, 0]);
  u = nrm3(u);
  const v = nrm3(cross3(d, u));
  return Array.from({ length: n }, (_, i) => {
    const a = (i / n) * Math.PI * 2;
    return add3(add3(c, u, Math.cos(a) * r), v, Math.sin(a) * r);
  });
}
const FING = [
  [-0.36, [0.34, 0.22, 0.17], 0.075, -0.16],
  [-0.12, [0.45, 0.28, 0.2], 0.085, -0.05],
  [0.12, [0.48, 0.3, 0.22], 0.09, 0.03],
  [0.36, [0.42, 0.26, 0.2], 0.085, 0.12],
];
function digit3(L, base, a, lens, r, cu, th) {
  const N = 8;
  let pos = base,
    phi = 0,
    d = [Math.sin(a), Math.cos(a), 0];
  const R = [ring3(pos, d, r, N)];
  lens.forEach((ln, j) => {
    phi += cu * [1, 1.45, 1.15][j];
    d = th
      ? nrm3([Math.sin(a - phi * 0.8), Math.cos(a - phi * 0.8) * Math.cos(phi * 0.6), -Math.sin(phi * 0.6)])
      : [Math.sin(a) * Math.cos(phi), Math.cos(a) * Math.cos(phi), -Math.sin(phi)];
    pos = add3(pos, d, ln);
    R.push(ring3(pos, d, r * (1 - 0.13 * (j + 1)), N));
  });
  const tip = add3(pos, d, r * 0.7);
  R.forEach(q => L.push([...q, q[0]]));
  for (let i = 0; i < N; i++) L.push([...R.map(q => q[i]), tip]);
}
function hand3(cu, tc) {
  const L = [];
  const R = [
    [-0.9, 0.26, 0.19],
    [-0.45, 0.27, 0.16],
    [0, 0.3, 0.13],
    [0.35, 0.41, 0.14],
    [0.7, 0.48, 0.13],
    [1, 0.49, 0.11],
  ].map(([y, hw, hz]) =>
    Array.from({ length: 12 }, (_, i) => {
      const a = (i / 12) * Math.PI * 2;
      return [Math.cos(a) * hw, y, Math.sin(a) * hz];
    }),
  );
  R.forEach(r => L.push([...r, r[0]]));
  for (let i = 0; i < 12; i++) L.push(R.map(r => r[i]));
  FING.forEach(([x, l, r, a], i) => digit3(L, [x, 1, 0], a, l, r, cu[i], false));
  digit3(L, [0.44, 0.32, -0.04], 1, [0.3, 0.26, 0.22], 0.1, tc, true);
  return L;
}
function prj3(p, ry, rx, cx, cy, s) {
  let [x, y, z] = p;
  const a = Math.cos(ry),
    b = Math.sin(ry);
  [x, z] = [x * a + z * b, -x * b + z * a];
  const e = Math.cos(rx),
    f = Math.sin(rx);
  [y, z] = [y * e - z * f, y * f + z * e];
  const k = 4 / (4 + z);
  return [cx + x * s * k, cy - y * s * k, z];
}
const pose3 = (st, W, H, q) => {
  const T = st.t,
    s = (H * (0.5 + q * 0.7)) / 2.3,
    e = 1 - (1 - Math.min(1, T / 2.2)) ** 3;
  return {
    T,
    s,
    cx: W * 0.5 + Math.sin(T * 0.3) * W * 0.02,
    cy: H * 0.97 + (1 - e) * (2.3 * s + H * 0.1),
    ry: Math.sin(T * 0.5) * 0.45,
    rx: 0.12 + Math.sin(T * 0.37) * 0.08,
  };
};
sxd(
  'hand',
  'Wire hand',
  'Classic',
  { ks: [['Size', 0.5]], warm: 4 },
  simDraw((g, st, o, W, H) => {
    const P = pose3(st, W, H, o.k[0]),
      T = P.T,
      b = o.beat || 0,
      fc = Math.max(0, Math.min(1, ((T % 10) - 6) * 2)) * Math.max(0, Math.min(1, (9 - (T % 10)) * 2)),
      cu = [0, 1, 2, 3].map(i => Math.max(fc, 0.12 + 0.12 * Math.sin(T * 2.2 + i * 0.8) + b * 0.15)),
      p = new Path2D();
    hand3(cu, 0.15 + fc * 0.45).forEach(L =>
      L.forEach((q, j) => {
        const [x, y] = prj3(q, P.ry, P.rx, P.cx, P.cy, P.s);
        if (j) {
          p.lineTo(x, y);
        } else {
          p.moveTo(x, y);
        }
      }),
    );
    neon(g, p, inkOf(o), Math.max(1.2, H / 480), 0.9 + b * 0.3);
  }),
);
sxd(
  'fist',
  'Pixel fist',
  'Classic',
  { ks: [['Size', 0.5]], warm: 4 },
  simDraw((g, st, o, W, H) => {
    if (!st.d) {
      st.d = [];
      hand3([1, 1, 1, 1], 0.6).forEach(L => {
        for (let j = 1; j < L.length; j++) {
          const a = L[j - 1],
            b = L[j],
            d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]],
            n = Math.max(1, Math.ceil(Math.hypot(...d) / 0.035));
          for (let m = 0; m < n; m++) st.d.push(add3(a, d, m / n));
        }
      });
    }
    const P = pose3(st, W, H, o.k[0]),
      pk = o.beat || Math.max(0, Math.sin((P.T * Math.PI) / 1.4)) ** 10,
      s = P.s * 1.05 * (1 + 0.12 * pk),
      ry = Math.sin(P.T * 0.6) * 0.35,
      gs = Math.max(3, Math.round(s * 0.03)),
      M = new Map(),
      k = inkOf(o);
    st.d.forEach(q => {
      const [x, y, z] = prj3(q, ry, 0.1, P.cx, P.cy, s),
        key = Math.round(x / gs) + ',' + Math.round(y / gs),
        a = z < 0 ? 1 : 0.35;
      if ((M.get(key) || 0) < a) M.set(key, a);
    });
    M.forEach((a, key) => {
      const [X, Y] = key.split(',');
      g.fillStyle = rga(k, a * (0.7 + 0.3 * pk));
      g.fillRect(X * gs - gs * 0.4, Y * gs - gs * 0.4, gs * 0.8, gs * 0.8);
    });
  }),
);
sxd(
  'words',
  'Words made of dots',
  'Classic',
  { ks: [['Size', 0.6]], text: 'HELLO', warm: 4 },
  simDraw((g, st, o, W, H) => {
    const tx = (o.text || 'HELLO').slice(0, 40),
      key = tx + '|' + W + H + o.k[0];
    if (st.key !== key) {
      st.key = key;
      const c = document.createElement('canvas');
      c.width = W;
      c.height = H;
      const x = c.getContext('2d');
      let fs = H * (0.15 + 0.5 * o.k[0]);
      x.font = `800 ${fs}px system-ui,sans-serif`;
      const w = x.measureText(tx).width;
      if (w > W * 0.94) {
        fs *= (W * 0.94) / w;
        x.font = `800 ${fs}px system-ui,sans-serif`;
      }
      x.textAlign = 'center';
      x.textBaseline = 'middle';
      x.fillStyle = '#fff';
      x.fillText(tx, W / 2, H / 2);
      const d = x.getImageData(0, 0, W, H).data;
      let gap = Math.max(2, Math.round(fs / 50)),
        pts;
      do {
        pts = [];
        for (let y = 0; y < H; y += gap)
          for (let q = 0; q < W; q += gap) if (d[(y * W + q) * 4 + 3] > 128) pts.push([q, y]);
        gap++;
      } while (pts.length > 4500);
      st.ps = pts.map(([a, b]) => ({
        a,
        b,
        x: Math.random() * W,
        y: Math.random() * H,
        vx: 0,
        vy: 0,
        w: Math.random(),
      }));
      st.last = 99;
    }
    const T = st.t % 9,
      dt = o.dt || 1 / 60;
    if (T < st.last)
      st.ps.forEach(p => {
        p.x = Math.random() * W;
        p.y = Math.random() < 0.5 ? -20 : H + 20;
        p.vx = p.vy = 0;
        p.m = 0;
      });
    st.last = T;
    const al = T < 6.5 ? Math.min(1, T * 1.5) : Math.max(0, 1 - (T - 6.5) / 2.5),
      sz = Math.max(2, H / 300),
      jt = 0.6 + (o.beat || 0) * 4,
      k = inkOf(o);
    st.ps.forEach(p => {
      if (T < 6.5) {
        const f = Math.min(1, dt * (1.5 + p.w * 2));
        p.x += (p.a - p.x) * f + (Math.random() - 0.5) * jt;
        p.y += (p.b - p.y) * f + (Math.random() - 0.5) * jt;
      } else {
        if (!p.m) {
          p.m = 1;
          const an = Math.atan2(p.b - H / 2, p.a - W / 2) + (Math.random() - 0.5),
            v = H * (0.3 + Math.random() * 0.9);
          p.vx = Math.cos(an) * v;
          p.vy = Math.sin(an) * v - H * 0.2;
        }
        p.vy += H * 0.5 * dt;
        p.x += p.vx * dt;
        p.y += p.vy * dt;
      }
    });
    g.fillStyle = rga(k, al);
    st.ps.forEach(p => g.fillRect(p.x - sz / 2, p.y - sz / 2, sz, sz));
  }),
);
sxd(
  'globe',
  'Wire globe',
  'Classic',
  { ks: [['Size', 0.6]] },
  simDraw((g, st, o, W, H) => {
    const R = Math.min(W, H) * (0.2 + 0.36 * o.k[0]) * (1 + (o.beat || 0) * 0.08),
      cx = W / 2,
      cy = H / 2,
      ry = st.t * 0.5,
      F = new Path2D(),
      B = new Path2D(),
      P = (la, lo) =>
        prj3([Math.cos(la) * Math.cos(lo), Math.sin(la), Math.cos(la) * Math.sin(lo)], ry, 0.35, cx, cy, R),
      sg = (a, b) => {
        const p = a[2] + b[2] < 0 ? F : B;
        p.moveTo(a[0], a[1]);
        p.lineTo(b[0], b[1]);
      };
    for (let i = -5; i <= 5; i++) {
      const la = (i * Math.PI) / 12;
      let p = P(la, 0);
      for (let j = 1; j <= 48; j++) {
        const q = P(la, (j / 48) * Math.PI * 2);
        sg(p, q);
        p = q;
      }
    }
    for (let i = 0; i < 12; i++) {
      const lo = (i / 12) * Math.PI * 2;
      let p = P(-Math.PI / 2, lo);
      for (let j = 1; j <= 24; j++) {
        const q = P(-Math.PI / 2 + (j / 24) * Math.PI, lo);
        sg(p, q);
        p = q;
      }
    }
    const k = inkOf(o);
    neon(g, B, k, 1, 0.25);
    neon(g, F, k, Math.max(1.2, H / 500), 1);
  }),
);
sxd(
  'blocks',
  'Falling blocks of light',
  'Classic',
  { ks: [] },
  simDraw((g, st, o, W, H) => {
    const cw = Math.max(8, W / 90),
      ch = cw * 0.9,
      k = inkOf(o),
      dt = o.dt || 1 / 60;
    if (!st.c)
      st.c = Array.from({ length: Math.ceil(W / cw) }, (_, i) => ({
        x: i * cw + cw / 2,
        s: H * (0.25 + Math.random() * 0.6),
        h: Math.random() * H * 2,
        l: 8 + Math.floor(Math.random() * 18),
      }));
    st.c.forEach((c, i) => {
      c.h = (c.h + dt * c.s * (1 + (o.beat || 0))) % (H + c.l * ch + 60);
      for (let j = 0; j < c.l; j++) {
        const y = c.h - j * ch;
        if (y < -ch || y > H) continue;
        const w = cw * 0.2 + ((i * 7 + Math.floor((y + o.t * 3) / ch)) % 3) * cw * 0.15;
        g.fillStyle = j ? rga(k, (1 - j / c.l) * 0.85) : '#fff';
        g.fillRect(c.x - w / 2, y, w, ch * 0.65);
      }
    });
  }),
);
sxd(
  'pulse',
  'Shockwave rings',
  'Classic',
  { ks: [['Speed', 0.5]], warm: 2 },
  simDraw((g, st, o, W, H) => {
    const dt = o.dt || 1 / 60;
    st.r = st.r || [];
    st.n = (st.n || 0) - dt;
    if (o.beatHit || st.n <= 0) {
      st.r.push({ r: 0, a: 1 });
      st.n = o.live ? 2 : 0.7;
      o.beatHit = false;
    }
    const k = inkOf(o);
    st.r = st.r.filter(c => {
      c.r += dt * H * (0.25 + 0.7 * o.k[0]);
      c.a -= dt * 0.35;
      if (c.a <= 0) return false;
      const p = new Path2D();
      p.arc(W / 2, H / 2, c.r, 0, 7);
      neon(g, p, k, (3 * H) / 720, c.a);
      return true;
    });
  }),
);
sxd(
  'fishes',
  'Cartoon fish',
  'Classic',
  { ks: [] },
  simDraw((c, st, o, W, H) => {
    const t = o.t;
    if (!st.f) {
      st.f = [
        [255, 130, 40],
        [40, 220, 200],
        [255, 215, 60],
        [255, 90, 160],
        [120, 170, 255],
      ].map((col, i) => ({
        col,
        y: H * (0.14 + 0.17 * i),
        s: W * (0.05 + Math.random() * 0.06),
        o: Math.random() * 900,
        z: H * (0.05 + Math.random() * 0.05),
        d: i % 2 ? 1 : -1,
      }));
      st.b = Array.from({ length: 26 }, () => ({
        x: Math.random() * W,
        s: H * (0.05 + Math.random() * 0.1),
        o: Math.random() * 900,
        r: H * (0.005 + Math.random() * 0.01),
      }));
    }
    const lg = c.createLinearGradient(0, 0, 0, H);
    lg.addColorStop(0, '#005a90');
    lg.addColorStop(1, '#00142a');
    c.fillStyle = lg;
    c.fillRect(0, 0, W, H);
    c.globalCompositeOperation = 'lighter';
    for (let i = 0; i < 6; i++) {
      const x = ((i + 0.5) * W) / 6 + Math.sin(t * 0.4 + i * 2) * W * 0.05,
        w = W * (0.04 + 0.02 * Math.sin(t * 0.7 + i));
      c.fillStyle = `rgba(120,220,255,${0.05 + 0.03 * Math.sin(t + i)})`;
      c.beginPath();
      c.moveTo(x - w, 0);
      c.lineTo(x + w, 0);
      c.lineTo(x + w + W * 0.16, H);
      c.lineTo(x - w + W * 0.1, H);
      c.fill();
    }
    c.globalCompositeOperation = 'source-over';
    st.f.forEach(f => {
      const sp = W * 1.3,
        x = f.d > 0 ? ((t * f.s + f.o) % sp) - W * 0.15 : W * 1.15 - ((t * f.s + f.o) % sp),
        y = f.y + Math.sin(t * 1.3 + f.o) * H * 0.02,
        z = f.z,
        wg = Math.sin(t * 8 + f.o) * z * 0.28;
      c.save();
      c.translate(x, y);
      c.scale(f.d, 1);
      c.fillStyle = rga(
        f.col.map(v => (v * 0.75) | 0),
        1,
      );
      c.beginPath();
      c.moveTo(-z * 0.8, 0);
      c.lineTo(-z * 1.45, -z * 0.45 + wg * 0.4);
      c.lineTo(-z * 1.3, wg * 0.2);
      c.lineTo(-z * 1.45, z * 0.45 + wg * 0.4);
      c.fill();
      c.fillStyle = rga(f.col, 1);
      c.beginPath();
      c.ellipse(0, 0, z, z * 0.45, 0, 0, 7);
      c.fill();
      c.fillStyle = '#fff';
      c.beginPath();
      c.arc(z * 0.55, -z * 0.08, z * 0.13, 0, 7);
      c.fill();
      c.fillStyle = '#021';
      c.beginPath();
      c.arc(z * 0.59, -z * 0.08, z * 0.07, 0, 7);
      c.fill();
      c.restore();
    });
    st.b.forEach(b => {
      const y = H - ((t * b.s + b.o) % (H * 1.05));
      c.strokeStyle = 'rgba(220,250,255,.7)';
      c.lineWidth = 1.5;
      c.beginPath();
      c.arc(b.x + Math.sin(t * 2 + b.o) * 6, y, b.r, 0, 7);
      c.stroke();
    });
  }),
);
sxd(
  'grid9',
  'Test grid with numbers',
  'Classic',
  { ks: [] },
  simDraw((c, st, o, W, H) => {
    const n = 8,
      s = H / n;
    c.strokeStyle = 'rgba(255,255,255,.5)';
    c.lineWidth = 1;
    c.beginPath();
    for (let x = 0; x <= W; x += s) {
      c.moveTo(x, 0);
      c.lineTo(x, H);
    }
    for (let y = 0; y <= H; y += s) {
      c.moveTo(0, y);
      c.lineTo(W, y);
    }
    c.stroke();
    const k = inkOf(o);
    c.strokeStyle = rga(k, 1);
    c.lineWidth = H * 0.012;
    c.strokeRect(H * 0.006, H * 0.006, W - H * 0.012, H - H * 0.012);
    c.beginPath();
    c.arc(W / 2, H / 2, H * 0.36, 0, 7);
    c.stroke();
    c.fillStyle = '#fff';
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.font = `800 ${H * 0.09}px system-ui`;
    [
      ['1', 0.09, 0.09],
      ['2', 1, 0.09],
      ['3', 1, 0.91],
      ['4', 0.09, 0.91],
    ].forEach(([l, x, y]) => c.fillText(l, x < 1 ? H * x : W - H * 0.09, H * y));
    c.font = `800 ${H * 0.2}px system-ui`;
    c.fillText(o.num || '', W / 2, H / 2);
  }, 1280),
);
