/* =============== effects: light with shadows, and simple flat patterns =============== */
fxd(
  'shadow',
  'Light and shadows',
  'Hits your door',
  {
    flow: 1,
    q: 0.8,
    wall: 1,
    ks: [
      ['How far they stick out', 0.5],
      ['Brick or plain', 0.8],
    ],
  },
  `
float O1(vec2 q) {
  vec2 u = q / vec2(2. * uAsp, 2.) * uScale + .5;
  return textureLod(uOb, u, 0.).r;
}
vec3 bk(vec2 p) {
  vec2 g = p * vec2(2.7, 6.9);
  float row = floor(g.y);
  g.x += .5 * mod(row, 2.);
  vec2 id = vec2(floor(g.x), row), f = fract(g);
  vec2 e2 = min(f, 1. - f) / vec2(2.7, 6.9);
  vec2 cr = max(.020 - e2, 0.);
  float d = min(e2.x, e2.y) - length(cr) * .55 + (vn(p * 34.) - .5) * .009;
  float n = h1(id);
  float b = smoothstep(.006, .022, d);
  return vec3(b * (1. + (n - .5) * .4) + (fbm(p * vec2(20., 26.)) * .55 + vn(p * 110.) * .16) * .45, b, n);
}
vec3 fx(vec2 p, vec2 uv) {
  float D = mix(.04, .34, uK.x);
  float h = O1(p);
  float e = .0055;
  vec2 og = vec2(O1(p + vec2(e, 0)) - O1(p - vec2(e, 0)), O1(p + vec2(0, e)) - O1(p - vec2(0, e)));
  vec3 a = bk(p);
  float bx = bk(p + vec2(e, 0)).x - a.x, by = bk(p + vec2(0, e)).x - a.x;
  float R = .016 * uK.y;
  vec3 n = normalize(vec3(-bx * R, -by * R, e));
  vec3 al = mix(
      vec3(.62, .60, .57) * (.86 + .24 * fbm(p * 8.)),
      mix(vec3(.46, .44, .41),
          mix(vec3(.36, .125, .075), vec3(.58, .26, .15), a.z) * (.62 + .75 * fbm(p * 9. + a.z * 20.)), a.y),
      step(.5, uK.y));
  if (h > .5) {
    n = normalize(vec3(-og * 2.2, .5));
    al = vec3(.70, .69, .67) * (.9 + .12 * vn(p * 90.));
  } else
    n = normalize(n);
  vec3 c = al * .030;
  float W = uAsp / uScale, Y = 1. / uScale;
  for (int i = 0; i < 2; i++) {
    float f = float(i);
    vec3 L = vec3(sin(uT * (.40 + f * .17) + f * 2.6) * W * 1.02,
                  sin(uT * (.29 + f * .12) + f * 1.3 + 1.) * Y * .95, .62 + .12 * sin(uT * .5));
    vec3 o = vec3(p, h * D + .002);
    vec3 v = L - o;
    float dl = length(v);
    vec3 l = v / dl;
    float sh = 1.;
    float zt = (D - o.z) / v.z;
    zt = min(zt, 1.);
    if (zt > 0.) {
      float jt = h1(vec3(floor(p * uR.y), f)) * .8;
      for (int k = 0; k < 34; k++) {
        float s = (float(k) + jt + .35) / 34. * zt;
        vec3 q = o + v * s;
        float oh = O1(q.xy) * D;
        float cl = (q.z - oh) / (s * dl + .004);
        sh = min(sh, sat(cl * 7. + 1.0));
        if (sh < .01) break;
      }
    }
    float df = max(dot(n, l), 0.);
    float sp = pow(max(dot(normalize(l + vec3(0, 0, 1)), n), 0.), 24.);
    vec3 lc = cx(i == 0 ? vec3(1., .80, .52) : vec3(.38, .58, 1.), i + 1);
    c += lc * (al * df * 3.4 + sp * .18) * sh / (1. + dl * dl * 1.35) * (1. + uBeat * .6);
  }
  return tone(c * 1.45);
}
`,
);

/* flat patterns: they share this small set of helpers, and y points down in them */
const FLAT = `
float nz(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  f = f * f * (3. - 2. * f);
  return mix(mix(h1(i), h1(i + vec2(1., 0.)), f.x), mix(h1(i + vec2(0., 1.)), h1(i + vec2(1., 1.)), f.x),
             f.y);
}
float fb(vec2 p) {
  float v = 0., a = .5;
  for (int i = 0; i < 5; i++) {
    v += a * nz(p);
    p = p * 2.03 + vec2(1.7, 9.2);
    a *= .5;
  }
  return v;
}
vec2 gC() {
  return vec2(uAsp, 1.) / uScale;
}
`;
const pattern = (id, n, o, body) =>
  FXL.push({
    id,
    n,
    cat: 'Classic',
    flow: 1,
    q: 0.8,
    pal: 'purple',
    ks: [],
    ...o,
    src:
      FLAT +
      `
vec3 fx(vec2 q0, vec2 uv0) {
  vec2 gc = gC();
  vec2 p = vec2(q0.x, -q0.y) + gc;
  vec2 uv = vec2(uv0.x, 1. - uv0.y);
  float t = uT;
  float gw = gc.x * 2.;
  vec3 k = vec3(0.);
  ${body}
  return k * (1. + uBeat * .4);
}
`,
  });
pattern(
  'marble',
  'Marble flow',
  {},
  `
vec2 q = vec2(fb(p + t * .08), fb(p + vec2(5.2, 1.3) - t * .07));
vec2 r = vec2(fb(p + 3. * q + vec2(1.7, 9.2) + t * .05), fb(p + 3. * q + vec2(8.3, 2.8)));
float f = fb(p + 3. * r);
float v = pow(1. - abs(sin((f * 6. + r.x * 3.) * 3.1416)), 6.);
vec3 c = mix(uC1 * .35, uC2, smoothstep(.2, .8, f));
c = mix(c, ramp(f + t * .02) * .6 + uC3 * .4, clamp(length(q) - .6, 0., 1.) * .5);
k = c + uC3 * v * .9;
`,
);
pattern(
  'waves',
  'Color waves',
  { pal: 'neon' },
  `
float f = p.y * 1.6 + sin(p.x * 2.2 + t) * .6 + fb(p * 1.5 + t * .15) * 2.5;
float s = .5 + .5 * sin(f * 14.);
k = ramp(f * .25 + t * .05) * mix(.15, 1., smoothstep(.25, .75, s));
`,
);
pattern(
  'dots',
  'Bubble dots',
  { pal: 'rainbow' },
  `
vec2 g = p * 2.6;
g.y += t * .15;
vec2 id = floor(g);
vec2 c = fract(g) - .5;
c += (vec2(h1(id), h1(id + 7.)) - .5) * .25;
float rr = .3 + .1 * h1(id + 3.);
float d = length(c);
vec3 bg = ramp(p.x * .3 + p.y * .2 + t * .05);
vec3 bb1 = ramp(d * 2.5 - t * .2 + h1(id));
k = mix(bg * .8, bb1, smoothstep(rr, rr - .03, d));
`,
);
pattern(
  'rings',
  'Moving rings',
  { pal: 'redwhite' },
  `
vec2 a = gc + vec2(sin(t * .3), cos(t * .23)) * .8;
vec2 b = gc + vec2(cos(t * .27), sin(t * .31)) * .9;
float f = sin(length(p - a) * 28. - t * 3.) + sin(length(p - b) * 26. + t * 2.);
k = mix(uC1, uC3, smoothstep(-.15, .15, f));
`,
);
pattern(
  'plasma',
  'Plasma',
  { pal: 'rainbow' },
  `
float v = sin(p.x * 3. + t) + sin(p.y * 3.4 + t * 1.3) + sin((p.x + p.y) * 2.6 + t * .7) +
          sin(length(p * 2. - gc) - t * 1.1);
k = ramp(v * .2 + t * .03);
`,
);
pattern(
  'tiles',
  'Glow tiles',
  { pal: 'neon' },
  `
vec2 g = p * 3.;
vec2 id = floor(g), f = fract(g);
float h = h1(id);
float ph = sin(t * 1.5 + h * 6.28) * .5 + .5;
vec3 c = ramp(h * .5 + t * .05) * (.35 + .65 * ph);
float e2 = min(min(f.x, 1. - f.x), min(f.y, 1. - f.y));
c *= smoothstep(0., .06, e2);
c += vec3(1.) * pow(1. - smoothstep(0., .12, e2), 3.) * .3 * ph;
k = c;
`,
);
pattern(
  'kaleido',
  'Kaleidoscope',
  { pal: 'rainbow', flow: 0 },
  `
vec2 c = p - gc;
float r = length(c), a = atan(c.y, c.x) + t * .1;
a = mod(a, 6.2832 / 8.);
a = abs(a - 3.1416 / 8.);
vec2 q = vec2(cos(a), sin(a)) * r;
float f = fb(q * 4. - t * .2) + .5 * sin(r * 12. - t * 2.);
k = ramp(f + r * .5 - t * .05) * (.65 + .35 * sin(q.x * 30. + t));
`,
);
pattern(
  'liquid',
  'Ink flow',
  { pal: 'fire' },
  `
vec2 q = p + vec2(fb(p * 1.2 + t * .1), fb(p * 1.2 - t * .12)) * 1.5;
float f = fb(q * 1.8);
k = ramp(f * 1.5 + t * .04) * smoothstep(.25, .55, f) * 1.3;
`,
);
pattern(
  'gridscan',
  'Light grid',
  { pal: 'ice' },
  `
vec2 f = abs(fract(p * 3.) - .5);
float l = min(f.x, f.y);
float ln = exp(-l * l * 900.) + exp(-l * 30.) * .2;
float sx = mod(t * .35, gw + 1.) - .5;
float sw = exp(-pow(p.x - sx, 2.) * 6.);
k = uC2 * ln * (.25 + 1.2 * sw) + vec3(ln) * sw * .5;
`,
);
pattern(
  'scan',
  'Scan line',
  { pal: 'neon' },
  `
float b = fract(p.y * .4 - t * .35);
float bd = exp(-pow(b - .5, 2.) * 300.);
float tr = exp(-pow(b - .47, 2.) * 20.) * step(b, .5);
k = uC2 * (bd * 1.5 + tr * .35) + vec3(bd) * .6;
`,
);
pattern(
  'edge',
  'Edge glow',
  { pal: 'neon', flow: 0 },
  `
float d = min(min(uv.x, 1. - uv.x), min(uv.y, 1. - uv.y));
float per;
if (d == uv.y)
  per = uv.x * .25;
else if (d == 1. - uv.x)
  per = .25 + uv.y * .25;
else if (d == 1. - uv.y)
  per = .5 + (1. - uv.x) * .25;
else
  per = .75 + (1. - uv.y) * .25;
float g = exp(-d * 60.) * 1.2 + exp(-d * 12.) * .25;
float a1 = fract(per - t * .2), a2 = fract(per - t * .2 + .5);
float cm = (exp(-a1 * 14.) + exp(-a2 * 14.)) * exp(-d * 35.) * 2.;
k = uC2 * g * (.7 + .3 * sin(t * 2.)) + vec3(1.) * cm;
`,
);
pattern('solid', 'Plain color', { pal: 'neon' }, `k=uC2*(.85+.15*sin(t*2.));`);
