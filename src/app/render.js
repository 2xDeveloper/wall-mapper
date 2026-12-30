/* =============== the picture that goes to the projector =============== */
let O = null,
  outWin = null,
  outMsg = null,
  VW = 1280,
  VH = 720,
  FRAME = 0,
  OBS = { key: null, polys: [], T: null, E: null };
const wallAsp = () =>
  REMOTE && net.wall && net.wall.asp > 0.3 ? net.wall.asp : O && O.W ? O.W / O.H : 16 / 9;

/* ---------- shape drawing: picture, filters, colors, outline ---------- */
const SVS = `#version 300 es
layout(location = 0) in vec4 aV;
uniform mat3 uH;
uniform vec2 uRes;
out vec2 vUV;
out vec2 vD;
void main() {
  vUV = aV.xy;
  vD = aV.zw - aV.xy;
  vec3 p = uH * vec3(aV.zw, 1.);
  gl_Position = vec4(p.x * 2. / uRes.x - p.z, p.z - p.y * 2. / uRes.y, 0., p.z);
}
`;
/* the plain version is tiny so the wall lights up at once. Filters that need more work are added only when they are used */
const SFS = bits =>
  '#version 300 es\n#define WARP ' +
  (bits & 1) +
  '\n#define BLUR ' +
  (bits & 2) +
  '\n#define SPLIT ' +
  (bits & 4) +
  '\n#define EDGE ' +
  (bits & 8) +
  '\n' +
  flt(`
precision highp float;
precision highp int;
in vec2 vUV;
in vec2 vD;
out vec4 oC;
uniform sampler2D uA, uB, uM, uS;
uniform vec4 uRA, uRB;
uniform vec2 uOA, uOB;
uniform int uKA, uKB, uHasM, uHasS;
uniform float uMix, uOp, uSoft, uAsp, uCrush, uBri, uCon, uSat, uHue, uT, uBeat;
uniform mat3 uH;
uniform vec2 uRes;
uniform vec4 uF1, uF2, uF3, uF4;
#define TAU 6.2831853
mat2 rot(float a) {
  float c = cos(a), s = sin(a);
  return mat2(c, -s, s, c);
}
vec3 hsv(float h) {
  return clamp(abs(mod(h * 6. + vec3(0, 4, 2), 6.) - 3.) - 1., 0., 1.);
}
float lum(vec3 c) {
  return dot(c, vec3(.3, .55, .15));
}
vec2 mir(vec2 u) {
  return abs(mod(u + 1., 2.) - 1.);
}
vec4 pic(sampler2D s, int k, vec4 r, vec2 o, vec2 uv) {
  if (k == 0) {
    vec2 c = uv - .5;
    vec2 t = mir(vec2(dot(r.xy, c), dot(r.zw, c)) + o);
    return vec4(texture(s, vec2(t.x, 1. - t.y)).rgb, 1.);
  }
  if (k == 1) {
    vec3 p = uH * vec3(uv + vD, 1.);
    vec2 q = p.xy / p.z / uRes;
    return vec4(texture(s, vec2(q.x, 1. - q.y)).rgb, 1.);
  }
  if (k == 2) {
    vec2 c = uv - .5;
    vec2 t = vec2(dot(r.xy, c), dot(r.zw, c)) + o;
    vec2 e = smoothstep(vec2(0), max(fwidth(t), 1e-5), t) * smoothstep(vec2(0), max(fwidth(t), 1e-5), 1. - t);
    return texture(s, clamp(t, 0., 1.)) * e.x * e.y;
  }
  if (k == 4) return vec4(1);
  return vec4(0, 0, 0, 1);
}
#if WARP
vec2 bendy(vec2 u) {
  vec2 c = (u - .5) * vec2(uAsp, 1.);
  bool on = false;
  if (uF2.x != 0.) {
    c = rot(uT * uF2.x) * c;
    on = true;
  }
  if (uF2.w > 0.) {
    c += .07 * uF2.w * vec2(sin(c.y * 9. + uT * 2.), cos(c.x * 9. + uT * 1.7));
    on = true;
  }
  if (uF1.x > 1.5) {
    float n = TAU / uF1.x, r = length(c), a = atan(c.y, c.x) + n * .5;
    a = abs(mod(a, n) - n * .5);
    c = r * vec2(cos(a), sin(a));
    on = true;
  }
  vec2 q = c / vec2(uAsp, 1.) + .5;
  if (uF1.y > 1.05) {
    q = (q - .5) * uF1.y + .5;
    on = true;
  }
  if (uF1.z != 0. || uF1.w != 0.) {
    q += uT * uF1.zw;
    on = true;
  }
  if (uF4.z > .5) {
    q = vec2(.5 - abs(q.x - .5), q.y);
    on = true;
  }
  if (uF2.y > 0.) {
    float N = mix(150., 9., sqrt(uF2.y));
    vec2 g = vec2(max(1., floor(N * uAsp + .5)), floor(N + .5));
    q = (floor(q * g) + .5) / g;
  }
  return on ? mir(q) : q;
}
#else
#define bendy(u) (u)
#endif
vec4 both(vec2 u) {
  vec4 a = pic(uA, uKA, uRA, uOA, u);
  if (uMix < 1.) a = mix(pic(uB, uKB, uRB, uOB, u), a, uMix);
  return a;
}
void main() {
  vec2 u = bendy(vUV);
  vec4 k = both(u);
#if BLUR
  if (uF4.x > 0.) {
    vec4 q = k;
    float w = 1.;
    for (int i = 0; i < 14; i++) {
      float f = float(i), a = f * 2.399, r = sqrt((f + .5) / 14.) * uF4.x * .09;
      q += both(u + vec2(cos(a) / uAsp, sin(a)) * r);
      w += 1.;
    }
    k = q / w;
  }
#endif
#if SPLIT
  if (uF2.z > 0.) {
    vec2 o = vec2(.022 * uF2.z * (1. + uBeat * 1.6) / uAsp, 0.);
    k.r = both(u + o).r;
    k.b = both(u - o).b;
  }
#endif
#if EDGE
  if (uF4.w > 0.) {
    vec2 e = vec2(.0028 / uAsp, .0028);
    float x = lum(both(u + vec2(e.x, 0.)).rgb) - lum(both(u - vec2(e.x, 0.)).rgb),
          y = lum(both(u + vec2(0., e.y)).rgb) - lum(both(u - vec2(0., e.y)).rgb);
    float g = clamp(length(vec2(x, y)) * 3.2, 0., 1.);
    k.rgb = mix(k.rgb, mix(k.rgb * 1.6, vec3(1.), g * .4) * g * 1.5, uF4.w);
  }
#endif
  vec3 c = k.rgb;
  if (uCrush > 0.) c = max(c - uCrush, 0.) / (1. - uCrush);
  float hu = uHue + uT * uF3.x * .25;
  if (hu != 0.) {
    float a = hu * TAU, cs = cos(a), sn = sin(a);
    vec3 g = vec3(.57735);
    c = c * cs + cross(g, c) * sn + g * dot(g, c) * (1. - cs);
  }
  float l = lum(c);
  c = mix(vec3(l), c, uSat * (1. - uF3.y));
  if (uF3.z > .5) c = vec3(k.a) - c;
  if (uF3.w > 0.) {
    float n = mix(12., 2., uF3.w);
    c = floor(c * n + .5) / n;
  }
  c = (c - .5 * k.a) * uCon + .5 * k.a;
  c *= uBri * (1. + uBeat * .45);
  if (uF4.y > 0.) c *= mix(1., smoothstep(.45, .55, .5 + .5 * sin(uT * TAU * (.3 + uF4.y * 2.2))), .94);
  float al = uOp;
  if (uHasM > 0) al *= texture(uM, vUV).r;
  if (uSoft > 0.) {
    if (uHasS > 0)
      al *= smoothstep(.5, .98, texture(uS, vUV).r);
    else {
      vec2 e = min(vUV, 1. - vUV) * vec2(max(uAsp, 1.), max(1. / uAsp, 1.));
      al *= smoothstep(0., uSoft, min(e.x, e.y));
    }
  }
  oC = vec4(clamp(c, 0., 1.) * al, clamp(k.a, 0., 1.) * al);
}
`);
const shapeP = (E, bits) => E.progs.get('shape' + bits) || E.prog('shape' + bits, SVS, SFS(bits));
const flBits = F =>
  (F.kal > 1.5 || F.tile > 1.05 || F.sx || F.sy || F.spin || F.wob > 0 || F.pix > 0 || F.mir ? 1 : 0) |
  (F.blur > 0 ? 2 : 0) |
  (F.rgb > 0 ? 4 : 0) |
  (F.edge > 0 ? 8 : 0);
/* ---------- light running along an outline ---------- */
const RVS = `#version 300 es
layout(location = 0) in vec4 aV;
uniform vec2 uRes;
uniform float uExt;
out vec2 vUV;
void main() {
  vUV = vec2(aV.w, aV.z * uExt);
  gl_Position = vec4(aV.x * 2. / uRes.x - 1., 1. - aV.y * 2. / uRes.y, 0., 1.);
}
`;
/* squares near the outline. Each one knows which part of the outline is close to it */
const TVS = `#version 300 es
layout(location = 0) in vec4 aV;
uniform vec2 uRes;
out vec2 vUV;
flat out ivec2 vR;
void main() {
  vUV = vec2(0.);
  vR = ivec2(aV.zw + .5);
  gl_Position = vec4(aV.x * 2. / uRes.x - 1., 1. - aV.y * 2. / uRes.y, 0., 1.);
}
`;
/* every style is its own small program, so it is ready almost at once */
const RFS = st =>
  HEAD +
  '#define ST ' +
  st +
  '\n' +
  (st === 5 ? '' : 'flat in ivec2 vR;\n') +
  flt(`
uniform float uLen, uW, uExt, uRb, uSpd, uCl, uSm;
uniform vec3 uC;
uniform vec2 uRes;
uniform highp sampler2D uSg;
uniform int uNs;
vec3 pt(int i) {
  return texelFetch(uSg, ivec2(i, 0), 0).xyz;
}
/* the spot on the outline after s pixels, and which way it goes there */
vec4 at(float s) {
  if (uCl > .5) s = mod(s, uLen);
  int lo = 0, hi = uNs - 1;
  for (int k = 0; k < 10; k++) {
    if (hi - lo < 2) break;
    int m = (lo + hi) / 2;
    if (pt(m).z < s)
      lo = m;
    else
      hi = m;
  }
  vec3 a = pt(lo), b = pt(hi);
  float l = max(b.z - a.z, 1e-3);
  return vec4(mix(a.xy, b.xy, clamp((s - a.z) / l, 0., 1.)), (b.xy - a.xy) / l);
}
vec3 hc(float x) {
  return uRb > .5 ? hsv(x) : uC;
}
/* how far a flame has to reach from a side: easy going up, hard going sideways or down */
float hot(vec2 v, vec2 e, float h) {
  vec2 q = v - e * clamp(h, 0., 1.);
  return length(vec2(q.x * 2.94, max(-q.y, 0.) + max(q.y, 0.) * 16.));
}
void main() {
  const int st = ST;
  float s = vUV.x, d = vUV.y;
  vec2 p = vec2(gl_FragCoord.x, uRes.y - gl_FragCoord.y), q0 = vec2(0.);
  float G = 0., z0 = uW * 3.2, yy = mod(uT * uSpd * .22, 1.9), lim = st == 9 ? min(yy, 1.) * uLen : uLen,
        H = uExt * .94, Df = 1e6, far = 1e12;
#if ST != 5
  {
    float best = 1e12, sd = 0.;
    int N = uNs - 1;
    vec3 a = pt((vR.x - 1) % N);
    vec2 sc = st == 6 ? vec2(1., .34) : vec2(1.);  // flames reach up, so height counts less
    for (int k = vR.x; k <= vR.y; k++) {
      int i = (k - 1) % N + 1;
      if (i == 1) a = pt(0);
      vec3 b = pt(i);
      vec2 e = b.xy - a.xy, v = p - a.xy, es = e * sc;
      float h = clamp(dot(v * sc, es) / max(dot(es, es), 1e-4), 0., 1.);
      vec2 q = v - e * h, qs = q * sc;
      float dd = dot(qs, qs);
#if ST == 4
      float cr = (e.x * v.y - e.y * v.x) * inversesqrt(max(dot(e, e), 1e-6));
      if (dd < best - .05 || (dd < best + .05 && abs(cr) > abs(sd))) {
        best = min(dd, best);
        s = mix(a.z, b.z, h);
        q0 = q;
        sd = cr;
      }  // at a corner two sides are equally near: the one it faces says inside or outside
#else
      if (dd < best) {
        best = dd;
        s = mix(a.z, b.z, h);
        q0 = q;
      }
#endif
      if (st == 6) {
        vec2 y = v - e * clamp(dot(v, e) / max(dot(e, e), 1e-4), 0., 1.);
        far = min(far, dot(y, y));
        vec2 m1 = vec2(2.94, 1.), m2 = vec2(2.94, 16.);
        Df = min(Df, min(hot(v, e, dot(v * m1, e * m1) / max(dot(e * m1, e * m1), 1e-4)),
                         min(hot(v, e, dot(v * m2, e * m2) / max(dot(e * m2, e * m2), 1e-4)),
                             hot(v, e, abs(e.y) > 1e-3 ? v.y / e.y : 0.))));
      }
      if (st == 0 || st == 9) {
        float l = max(length(e), 1e-3);
        vec2 n = e / l;
        float al = dot(v, n), pr = dot(v, vec2(-n.y, n.x)), D = pr * pr + z0 * z0, s1 = -al,
              s2 = min(b.z, lim) - a.z - al;
        if (s2 > s1)
          G += (s2 * inversesqrt(D + s2 * s2) - s1 * inversesqrt(D + s1 * s1)) / D *
               (uSm > .5 ? smoothstep(1., .12, dd / (uExt * uExt)) : 1.);
      }  // on letters every piece of glow fades out by itself, so nothing gets cut off
      a = b;
    }
    if (st == 9 && uCl > .5 && s > uLen - .5) s = 0.;
    d = sqrt(best) * (sd > 0. ? -1. : 1.);
    if (abs(d) > uExt) discard;
    G *= z0 * z0 * .5;
  }
#endif
  float a = abs(d), w = uW, u = s / uLen, t = uT * uSpd;
  vec3 c = vec3(0);
  vec3 k = hc(u - t * .08);
#if ST == 0
  {
    float f = .94 + .06 * sin(t * 3. + u * TAU * 3.);
    c = (mix(k, vec3(1), .80) * exp(-a * a / (w * w) * 1.5) * 1.6 + k * (G * .62 + G * G * .30)) * f;
  }
#elif ST == 1
  {
    c = k * .10 * exp(-a * a / (w * w) * 1.6);
    for (int i = 0; i < 3; i++) {
      float x = fract(t * .11 + float(i) / 3. - u);
      float tl = exp(-x * 11.);
      float r = w * (.30 + .75 * tl);
      float bk = smoothstep(0., w * 7., x * uLen);
      c += k * tl * exp(-a / (w * 2.6)) * .9 * bk +
           mix(k, vec3(1), .6) * tl * exp(-a * a / (r * r) * 1.4) * 1.3 * smoothstep(0., w * 1.2, x * uLen);
      float dh = min(x, 1. - x) * uLen;
      c += vec3(1) * exp(-(dh * dh + a * a) / (w * w * 2.6)) * 1.7 +
           k * exp(-sqrt(dh * dh + a * a) / (w * 3.4)) * .8;
    }
  }
#elif ST == 2
  {
    float n = max(2., floor(uLen / (w * 15.) + .5)), g = uLen / n, x = u * n - t * .9, id = floor(x + .5),
          r = length(vec2(max(abs(x - id) - .24, 0.) * g, a));
    vec3 q = hc(mod(id, n) / n * 2.);
    float i2 = id + (x > id ? 1. : -1.), r2 = length(vec2(max(abs(x - i2) - .24, 0.) * g, a));
    c = mix(q, vec3(1), .7) * exp(-r * r / (w * w) * 1.5) * 1.5 + q * exp(-r / (w * 2.4)) * .75 +
        hc(mod(i2, n) / n * 2.) * exp(-r2 / (w * 2.4)) * .75;
  }
#elif ST == 3
  {
    w *= 1.45;
    float n = max(3., floor(uLen / (w * 4.4) + .5)), g = uLen / n, i0 = floor(s / g), r = 1e9, id = 0.;
    for (int j = -1; j < 2; j++) {
      float i = i0 + float(j);
      if (uCl < .5 && (i < 0. || i >= n)) continue;
      float q = length(p - at((i + .5) * g).xy);
      if (q < r) {
        r = q;
        id = i;
      }
    }
    id = mod(id, n);
    float on = pow(.5 + .5 * sin(id * .42 - t * 5.), 3.);
    vec3 q = hc(id / n * 2. - t * .1);
    c = q * (smoothstep(w * 1.15, w * .8, r) * (.20 + 1.2 * on) + exp(-r / (w * 1.7)) * .8 * on) +
        vec3(1) * smoothstep(w * .75, w * .2, r) * on * .9;
  }
#elif ST == 4
  {
    w *= 1.7;
    float n = max(3., floor(uLen / (w * 8.) + .5)), g = uLen / n, wy = sin(s / g * TAU) * w * .35,
          i0 = floor(s / g);
    c = vec3(.01, .10, .03) * smoothstep(w * .34, w * .16, abs(d - wy));
    for (int j = -1; j < 2; j++) {
      float i = i0 + float(j);
      if (uCl < .5 && (i < 0. || i >= n)) continue;
      float id = mod(i, n);
      vec4 h = at((i + .5) * g);
      vec2 v = p - h.xy;
      float sd = mod(id, 2.) * 2. - 1.;
      vec2 b = vec2(dot(v, h.zw), dot(v, vec2(h.w, -h.z)) * sd - w * 1.55);
      float m = mod(id, 5.);
      vec3 q = uRb > .5 ? (m < .5    ? vec3(1., .10, .06)
                           : m < 1.5 ? vec3(.10, .95, .22)
                           : m < 2.5 ? vec3(1., .68, .12)
                           : m < 3.5 ? vec3(.16, .42, 1.)
                                     : vec3(1., .25, .75))
                        : uC;
      float r = length(b * vec2(1.25, .82)), on = .35 + .75 * smoothstep(-.3, .5, sin(t * 2.2 + id * 2.4));
      c += q * exp(-r / (w * 1.5)) * .85 * on;
      float body = smoothstep(w * 1.12, w * .95, r);
      c = mix(c, q * (.35 + .95 * on) * (1. - .35 * r / w) + vec3(1) * exp(-r * r / (w * w * .16)) * .8 * on,
              body);
      c += vec3(1) * smoothstep(w * .30, w * .10, length(b - vec2(-w * .32, -w * .3))) * .7 * body;
      float cap = smoothstep(w * .42, w * .34, abs(b.x)) * smoothstep(w * .36, w * .28, abs(b.y + w * 1.22));
      c = mix(c, vec3(.05, .16, .07), cap);
    }
  }
#elif ST == 5
  {
    float fl = .7 + .5 * tn(vec2(t * 13., 3.));
    for (int i = 0; i < 4; i++) {
      float f = float(i);
      float o = (tn(vec2(s / (w * 10.) + f * 31., t * 4.6 + f * 5.)) - .5) * w * 9. +
                (tn(vec2(s / (w * 3.2) + f * 13., t * 9. + f * 3.)) - .5) * w * 3.6;
      float q = abs(d - o);
      c += (k * .55 + vec3(.35)) * w * .34 / (q + w * .16) * (i == 0 ? 1. : .55) *
           step(.18 + .12 * f, tn(vec2(t * 7. + f * 9., s / (w * 60.))) + .35);
    }
    c = c * fl * .7 * exp(-a / (w * 7.));
    c += k * exp(-a / (w * 3.)) * .3;
  }
#elif ST == 6
  {
    float D = min(Df / H, 1.),
          x = p.x + (tn(vec2(p.y / (w * 7.) + t * 2.2, p.x / (w * 30.))) - .5) * w * 3. * (.4 + D);
    float n = tn(vec3(x / (w * 3.3), p.y / (w * 11.) + t * 2.5, t * .8)) * .50 +
              tn(vec3(x / (w * 1.6) + 7., p.y / (w * 5.2) + t * 4.3, t * 1.4)) * .32 +
              tn(vec3(x / (w * .8) + 3., p.y / (w * 2.6) + t * 6.4, t * 2.)) * .18;
    float T = 1.18 * (n * 2.1 - .36) * pow(1. - D, .75) - D * .42;
    T = max(T, 0.);
    T *= smoothstep(0., .12, T);
    if (uRb > .5)
      c = bb(T) * 1.05 + vec3(.30, .07, .01) * exp(-a / (w * 7.)) * .35;
    else
      c = k * smoothstep(.04, .45, T) * 1.3 + (vec3(.7) + k * .5) * smoothstep(.6, 1.2, T) +
          k * exp(-a / (w * 7.)) * .10;
  }
#elif ST == 7
  {
    float per = w * 7., q = abs(fract(a / per - t * .55) - .5) * per;
    c = k * exp(-q * q / (w * w) * 1.3) * exp(-a / (uExt * .36)) * 1.1;
    c += mix(k, vec3(1), .7) * exp(-a * a / (w * w) * 1.6) * 1.3;
  }
#elif ST == 8
  {
    float n = max(8., floor(uLen / (w * 4.) + .5)), id = floor(u * n), fx = (fract(u * n) - .5) * uLen / n;
    float v = texture(uSp, vec2(.02 + .7 * abs(fract(id / n * 2.) * 2. - 1.), .5)).r;
    v = max(v, .05 + .04 * sin(id * .7 + uT * 3.));
    float h = uExt * .92 * v;
    vec3 q = hc(id / n + t * .05);
    c = q * smoothstep(w * 1.35, w * 1.1, abs(fx)) * smoothstep(h, h - w, a) * (.55 + .75 * a / max(h, 1.)) +
        q * exp(-a / (w * 2.)) * .35;
  }
#elif ST == 9
  {
    float hd = min(yy, 1.), fo = 1. - smoothstep(1.35, 1.75, yy), on = smoothstep(hd, hd - .003, u) * fo;
    c = mix(k, vec3(1), .80) * exp(-a * a / (w * w) * 1.5) * 1.6 * on + k * (G * .62 + G * G * .30) * fo;
    if (yy < 1.02) {
      float r = length(p - at(hd * uLen * .9999).xy);
      c += vec3(1) * exp(-r * r / (w * w * 5.)) * 2.2 + k * exp(-r / (w * 5.)) * 1.1;
    }
  }
#else
  {
    c = k * .35 * exp(-a * a / (w * w) * 1.4);
    for (int i = 0; i < 3; i++) {
      float f = float(i);
      vec2 g = p / (w * 3.) + f * .37;
      vec2 id = floor(g);
      vec3 h = h3(vec3(id.x, id.y, f + floor(t * 1.6 + h1(vec3(id, f)))));
      float ph = fract(t * 1.6 + h1(vec3(id, f)));
      vec2 q = (fract(g) - .2 - .6 * h.xy) * w * 3.;
      float r = length(q), st2 = exp(-abs(q.x) / (w * .12)) * exp(-abs(q.y) / (w * .9)) +
                                 exp(-abs(q.y) / (w * .12)) * exp(-abs(q.x) / (w * .9));
      c += mix(k, vec3(1), .6) * (st2 + exp(-r * r / (w * w * .10))) * step(.55, h.z) * sin(ph * PI) *
           exp(-a / (w * 2.6)) * 1.6;
    }
  }
#endif
  c *= smoothstep(uExt, uExt * (uSm > .5 ? .45 : .82), st == 6 ? max(a, sqrt(far)) : a) * (1. + uBeat * .8);
  oC = vec4(tone(c * 1.1) * 1.05, 1.);
}
`);
const BORD = {
  neon: [0, 'Neon tube', 22],
  comet: [1, 'Comets', 19],
  chase: [2, 'Moving dashes', 13],
  led: [3, 'Party dots', 11],
  xmas: [4, 'Christmas bulbs', 13],
  zap: [5, 'Electric', 16],
  fire: [6, 'Fire', 30],
  echo: [7, 'Echo waves', 44],
  music: [8, 'Music bars', 26],
  draw: [9, 'Draws itself', 22],
  spark: [10, 'Sparkles', 9],
};

/* ---------- per layer memory ---------- */
const RT = new Map(),
  PIC = new Map();
const rt = L => {
  let r = RT.get(L.id);
  if (!r) {
    r = { fade: 0, mix: 1, old: null };
    RT.set(L.id, r);
  }
  return r;
};
/* call before changing what a shape shows: the old picture fades into the new one */
function startMix(L) {
  const r = rt(L);
  if (L.src === 'none') return;
  r.old = lookOf(L);
  r.mix = 0;
  const k = L.id + '~',
    o = PIC.get(k);
  if (o) freePic(k);
  const p = PIC.get(L.id);
  if (p) {
    PIC.delete(L.id);
    PIC.set(k, p);
  }
}
const freePic = k => {
  const p = PIC.get(k);
  if (p) {
    if (O && O.E && p.E === O.E) O.E.drop(p.I);
    PIC.delete(k);
  }
};
const isWide = L => {
  const D = FX.get(L.fx);
  return L.src === 'fx' && !!D && (L.spread === null || L.spread === undefined ? !!D.flow : !!L.spread);
};
const knobs = L => {
  const D = FX.get(L.fx),
    d = ((D && D.ks) || []).map(x => x[1]);
  const a = [0, 1, 2, 3].map(i =>
    L.k && L.k[i] !== undefined && L.k[i] !== null ? +L.k[i] : d[i] !== undefined ? d[i] : 0.5,
  );
  return a;
};
const lookKey = L =>
  [L.fx, L.pal, L.cols, L.speed, L.size, L.k, FX.get(L.fx) && FX.get(L.fx).text ? L.text : '', L.beat].join(
    '|',
  );

/* ---------- output surfaces ---------- */
function makeOut(win, doc, host) {
  const glc = doc.createElement('canvas'),
    ovc = doc.createElement('canvas');
  [glc, ovc].forEach(c => {
    c.style.cssText = 'position:absolute;left:0;top:0;width:100%;height:100%;display:block';
  });
  host.append(glc, ovc);
  const E = makeEngine(glc, { antialias: true }),
    Q = {
      win,
      doc,
      host,
      glc,
      ovc,
      E,
      gl: E ? E.gl : null,
      o2: ovc.getContext('2d'),
      W: 0,
      H: 0,
      vt: new Map(),
    };
  if (!E) {
    hint('This browser has WebGL turned off, so nothing can draw. Use Chrome.', 9000);
    return Q;
  }
  const gl = E.gl;
  Q.sg = E.tex(512, 1, 'rgba32f', { near: 1 });
  Q.vao = gl.createVertexArray();
  gl.bindVertexArray(Q.vao);
  gl.enableVertexAttribArray(0);
  Q.unit = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, Q.unit);
  gl.bufferData(
    gl.ARRAY_BUFFER,
    new Float32Array([0, 0, 0, 0, 1, 0, 1, 0, 1, 1, 1, 1, 0, 0, 0, 0, 1, 1, 1, 1, 0, 1, 0, 1]),
    gl.STATIC_DRAW,
  );
  Q.dyn = gl.createBuffer();
  Q.ps = shapeP(E, 0);
  Q.po = E.prog(
    'solid',
    SVS,
    '#version 300 es\nprecision highp float;in vec2 vUV;in vec2 vD;out vec4 oC;uniform sampler2D uM;uniform int uHasM;void main(){float a=uHasM>0?texture(uM,vUV).r:1.;oC=vec4(vec3(a),a);}',
  );
  Q.pk = E.prog(
    'dim',
    VFULL,
    '#version 300 es\nprecision highp float;out vec4 oC;uniform float uA;void main(){oC=vec4(0.,0.,0.,uA);}',
  );
  glc.addEventListener('webglcontextlost', e => {
    if (O !== Q) return; // an old picture, closed on purpose by openOut
    e.preventDefault();
    hint('The picture stopped, starting it again...', 3000);
    setTimeout(() => {
      if (outWin && !outWin.closed) openOut();
      else useLocal();
    }, 600);
  });
  return Q;
}
function sizeOut() {
  const full = !outWin && $('localOut').classList.contains('on'),
    d = REMOTE ? 1 : outWin || full ? Math.min(2, O.win.devicePixelRatio || 1) : 1;
  let w = (O.host.clientWidth || 1280) * d,
    h = (O.host.clientHeight || 720) * d;
  const m = Math.min(1, 1920 / w);
  w = Math.max(64, Math.round(w * m));
  h = Math.max(36, Math.round(h * m));
  if (w !== O.W || h !== O.H) {
    O.W = w;
    O.H = h;
    O.glc.width = O.ovc.width = w;
    O.glc.height = O.ovc.height = h;
    statOut();
    stageKey = '';
  }
}
const wasOut = v => {
  if (!REMOTE)
    try {
      localStorage.setItem('wallmapper.out', v);
    } catch (e) {}
};
function useLocal() {
  $('localOut').innerHTML = '';
  PIC.clear();
  RT.forEach(r => {
    r.mt = r.vb = r.st = null;
    r.mk = r.vk = '';
  });
  OBS = { key: null, polys: [], T: null, E: null };
  outWin = null;
  O = makeOut(window, document, $('localOut'));
  if (REMOTE && O.E) O.E.q = 0.6;
  statOut();
}
/* fill the projector from the computer: Chrome lets this page hand its click over to the projector window */
const outFull = () => {
  try {
    return (
      !!outWin &&
      (!!outWin.document.fullscreenElement ||
        (outWin.innerHeight >= outWin.screen.height - 4 && outWin.innerWidth >= outWin.screen.width - 4))
    );
  } catch (e) {
    return true;
  }
};
const syncFill = () => {
  $('fillB').hidden = !outWin || outWin.closed || outFull();
};
function fillOut() {
  if (!outWin || outWin.closed) return;
  audioOn();
  try {
    outWin.postMessage('wm-fill', { targetOrigin: '/', delegate: 'fullscreen' });
  } catch (e) {}
  setTimeout(() => {
    syncFill();
    if (outWin && !outFull()) hint('Click the picture on the wall once to fill the screen.', 6000);
  }, 1500);
}
const hideMsg = () => {
  try {
    if (outMsg) {
      outMsg.remove();
    }
  } catch (e) {}
  outMsg = null;
};
function statOut() {
  if (!O) return;
  if (REMOTE) {
    netStat();
    return;
  }
  const s = $('outStat'),
    b = $('openOut');
  s.innerHTML = outWin ? `<b>On the projector</b> <span>${O.W} × ${O.H}</span>` : '';
  b.hidden = !!outWin;
  s.hidden = !outWin;
  syncFill();
}
async function openOut() {
  const w = window.open('', 'wallmapper_projector', 'popup,width=1280,height=720');
  if (!w) {
    hint(
      'Chrome blocked the window. Click the blocked pop-up icon in the address bar, choose Always allow, then try again.',
      8000,
    );
    return;
  }
  let locked = false;
  try {
    w.document.body;
  } catch (e) {
    locked = true;
  }
  if (locked) {
    try {
      w.location.href = 'about:blank';
    } catch (e) {}
    for (let i = 0; i < 30 && locked; i++) {
      await new Promise(r => setTimeout(r, 100));
      try {
        w.document.body.dataset;
        locked = w.document.readyState !== 'complete';
      } catch (e) {}
    }
    if (locked) {
      hint('Close the projector window and press Open projector again.', 6000);
      return;
    }
  }
  const d = w.document,
    fresh = !d.body.dataset.wm;
  d.title = 'Wall mapper, projector';
  d.body.innerHTML = '';
  d.body.dataset.wm = '1';
  d.documentElement.style.cssText = 'background:#000;height:100%';
  d.body.style.cssText = 'margin:0;height:100%;background:#000;overflow:hidden;cursor:none';
  const host = d.createElement('div');
  host.style.cssText = 'position:fixed;inset:0;background:#000';
  d.body.append(host);
  const msg = d.createElement('div');
  msg.style.cssText =
    'position:fixed;left:50%;top:50%;transform:translate(-50%,-50%);background:#0b1a20;color:#e8fbff;border:2px solid #7fd6ff;border-radius:16px;padding:24px 28px;font:20px/1.4 system-ui,sans-serif;text-align:center;cursor:pointer;z-index:9;max-width:80vw';
  msg.innerHTML =
    '<b style="font-size:26px">Drag this window onto the projector</b><br>Then press Fill the screen on the computer, or click here.';
  if (fresh) {
    d.body.append(msg);
    outMsg = msg;
    setTimeout(hideMsg, 20000);
  }
  const fill = () => {
    hideMsg();
    const r =
      !d.fullscreenElement && d.documentElement.requestFullscreen && d.documentElement.requestFullscreen();
    if (r) r.catch(() => {});
  };
  d.addEventListener('click', () => {
    fill();
    audioOn();
  });
  w.addEventListener('message', e => {
    if (e.data === 'wm-fill' && e.source === window) fill();
  });
  w.addEventListener('resize', () => setTimeout(syncFill, 200));
  d.addEventListener('fullscreenchange', () => {
    hideMsg();
    syncFill();
  });
  d.addEventListener('pointerdown', audioOn);
  d.addEventListener('keydown', onKey);
  PIC.clear();
  RT.forEach(r => {
    r.mt = r.vb = r.st = null;
    r.mk = r.vk = '';
  });
  OBS = { key: null, polys: [], T: null, E: null };
  const old = O;
  outWin = w;
  wasOut('1');
  O = makeOut(w, d, host);
  if (old && old.gl && old !== O) {
    const x = old.gl.getExtension('WEBGL_lose_context');
    old.glc.remove();
    if (x) setTimeout(() => x.loseContext(), 50);
  }
  $('localOut').innerHTML = '';
  $('localOut').classList.remove('on');
  sizeOut();
  statOut();
  kick();
  if (fresh)
    try {
      if ('getScreenDetails' in window) {
        const sd = await window.getScreenDetails(),
          o =
            sd.screens.find(s => s !== sd.currentScreen && s.isPrimary === false) ||
            sd.screens.find(s => s !== sd.currentScreen);
        if (o) {
          w.moveTo(o.availLeft, o.availTop);
          w.resizeTo(o.availWidth, o.availHeight);
          msg.innerHTML = '<b style="font-size:26px">Almost done</b><br>On the computer, press Fill the screen.';
          hint('The window is on the projector. Now press Fill the screen.', 6000);
        } else
          hint(
            "Only one screen found. Set the projector as an extra screen (extend, not mirror) in your computer's display settings.",
            8000,
          );
      }
    } catch (e) {
      hint('Drag the new window onto the projector, then press Fill the screen.', 6000);
    }
}
addEventListener('pagehide', () => {
  saveNow();
  try {
    if (outWin && !outWin.closed) {
      const d = outWin.document;
      d.body.innerHTML = '<div style="position:fixed;inset:0;background:#000"></div>';
      d.body.dataset.wm = '1';
    }
  } catch (e) {}
});

/* ---------- textures: videos, outlines, soft edges ---------- */
function mediaTex(M) {
  const gl = O.gl;
  let t = O.vt.get(M.id);
  if (!t) {
    t = { t: O.E.tex(1, 1, 'rgba8', { data: new Uint8Array([0, 0, 0, 255]) }), src: '' };
    O.vt.set(M.id, t);
    M.fresh = true;
  }
  if (t.src !== M.src) {
    t.src = M.src;
    M.fresh = true;
  }
  if (M.fresh || (M.type === 'video' && !M.rvfc)) {
    try {
      O.E.bind(0, t.t);
      gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, M.type === 'image');
      let el = M.el;
      if (M.type === 'image' && Math.max(el.naturalWidth, el.naturalHeight) > 2560) {
        if (!M.small) {
          const k = 2560 / Math.max(el.naturalWidth, el.naturalHeight),
            c = document.createElement('canvas');
          c.width = Math.round(el.naturalWidth * k);
          c.height = Math.round(el.naturalHeight * k);
          c.getContext('2d').drawImage(el, 0, 0, c.width, c.height);
          M.small = c;
        }
        el = M.small;
      }
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, el);
      t.ok = true;
      M.fresh = false;
    } catch (e) {}
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
  }
  return t.ok ? t.t : null;
}
const FONTS = {
  block: ['Block', '900', '"Arial Black","Helvetica Neue",Impact,sans-serif'],
  tall: ['Tall', '400', 'Impact,"Haettenschweiler","Arial Narrow",sans-serif'],
  fancy: ['Fancy', 'italic 700', '"Snell Roundhand","Segoe Script","Brush Script MT",cursive'],
  old: ['Classic', '700', 'Didot,"Bodoni 72",Georgia,serif'],
  hand: ['Marker', '700', '"Marker Felt","Chalkboard SE","Comic Sans MS",cursive'],
  type: ['Typed', '700', '"Courier New",Menlo,monospace'],
};
const mcv = document.createElement('canvas'),
  mcg = mcv.getContext('2d', { willReadFrequently: true }),
  scv = document.createElement('canvas'),
  scg = scv.getContext('2d', { willReadFrequently: true });
scv.width = scv.height = 128;
/* words fill their box from edge to edge */
function drawWords(g, o, bw, bh) {
  const f = FONTS[o.font] || FONTS.block,
    tx = (o.text || 'HELLO').slice(0, 60);
  g.font = `${f[1]} 200px ${f[2]}`;
  g.textBaseline = 'alphabetic';
  const m = g.measureText(tx),
    l = -m.actualBoundingBoxLeft,
    R = m.actualBoundingBoxRight,
    A = m.actualBoundingBoxAscent,
    D = m.actualBoundingBoxDescent,
    tw = Math.max(1, R - l),
    th = Math.max(1, A + D),
    pd = 0.01;
  g.setTransform(
    (bw * (1 - 2 * pd)) / tw,
    0,
    0,
    (bh * (1 - 2 * pd)) / th,
    bw * pd - (l * bw * (1 - 2 * pd)) / tw,
    bh * pd + (A * bh * (1 - 2 * pd)) / th,
  );
  g.fillText(tx, 0, 0);
  g.setTransform(1, 0, 0, 1, 0, 0);
}
/* the real outline of every letter: candy lands on it, snow piles on it and neon follows it */
const LETT = new Map(),
  isText = L => L.kind === 'shape' && !!L.ol && L.ol.t === 'text';
function letters(o) {
  const tx = (o.text || 'HELLO').slice(0, 60),
    key = (o.font || 'block') + '|' + tx;
  let A = LETT.get(key);
  if (A) return A;
  if (LETT.size > 40) LETT.clear();
  LETT.set(key, (A = { out: [], all: [] }));
  const H = 160,
    W = clamp(tx.length * 60, 240, 1280),
    n = W * H,
    c = document.createElement('canvas');
  c.width = W;
  c.height = H;
  const g = c.getContext('2d', { willReadFrequently: true });
  g.fillStyle = '#fff';
  drawWords(g, o, W, H);
  const d = g.getImageData(0, 0, W, H).data,
    seen = new Uint8Array(n),
    st = [],
    ink = i => d[i * 4 + 3] > 110;
  for (let s = 0; s < n; s++) {
    if (seen[s]) continue;
    const on = ink(s),
      part = new Uint8Array(n);
    let cnt = 0,
      side = false;
    st.push(s);
    seen[s] = 1;
    while (st.length) {
      const i = st.pop(),
        x = i % W;
      part[i] = 1;
      cnt++;
      if (!x || x === W - 1 || i < W || i >= n - W) side = true;
      for (const j of [x ? i - 1 : -1, x < W - 1 ? i + 1 : -1, i - W, i + W])
        if (j >= 0 && j < n && !seen[j] && ink(j) === on) {
          seen[j] = 1;
          st.push(j);
        }
    }
    if (cnt < 24 || (!on && side)) continue;
    const R = simplifyRing(ringOf(part, W, H), 1.2),
      k = R.length;
    if (k < 3) continue; // a letter, or the hole inside an O
    if (on) A.out.push(R.map(p => [p[0] / W, p[1] / H]));
    A.all.push(
      simplifyRing(
        curve(
          R.map((p, i) => {
            const a = R[(i - 1 + k) % k],
              b = R[(i + 1) % k],
              x1 = p[0] - a[0],
              y1 = p[1] - a[1],
              x2 = b[0] - p[0],
              y2 = b[1] - p[1],
              l1 = Math.hypot(x1, y1),
              l2 = Math.hypot(x2, y2);
            return [
              p[0] / W,
              p[1] / H,
              Math.max(l1, l2) < 46 && (x1 * x2 + y1 * y2) / (l1 * l2 || 1) > 0.42 ? 1 : 0,
            ];
          }),
          W / H,
        ).map(p => [p[0] * W, p[1] * H]),
        0.3,
      ).map(p => [p[0] / W, p[1] / H]),
    );
  } // few points, so many letters still run fast
  return A;
}
const letterLoops = (L, k) => {
  const P = toPx(L.p, VW, VH),
    m = hom(P);
  return letters(L.ol)[k].map(R => R.map(q => place(L, m, q[0], q[1])));
};
function maskOf(L, r) {
  const o = L.ol;
  if (!o || ((o.t === 'rect' || !o.t) && !o.r && !o.pts)) return null;
  const P = r.px,
    w0 = Math.max(dist(P[0], P[1]), dist(P[3], P[2])),
    h0 = Math.max(dist(P[0], P[3]), dist(P[1], P[2])),
    lg = 2 ** Math.ceil(Math.log2(clamp(Math.max(w0, h0), 100, 2048))),
    a = clamp(w0 / (h0 || 1), 0.06, 16),
    mw = Math.max(16, Math.round(a >= 1 ? lg : lg * a)),
    mh = Math.max(16, Math.round(a >= 1 ? lg / a : lg)),
    qa = Math.round(r.asp * 25) / 25 || 0.04;
  const bw = Math.round(mw / 64) * 64 || 16,
    bh = Math.round(mh / 64) * 64 || 16,
    key = JSON.stringify(o) + bw + 'x' + bh + '@' + qa;
  if (r.mk !== key || r.mE !== O.E) {
    if (r.mt && r.mE === O.E) O.gl.deleteTexture(r.mt);
    r.mk = key;
    r.mE = O.E;
    r.sk = '';
    mcv.width = bw;
    mcv.height = bh;
    mcg.setTransform(1, 0, 0, 1, 0, 0);
    mcg.clearRect(0, 0, bw, bh);
    mcg.fillStyle = '#fff';
    if (o.t === 'text') drawWords(mcg, o, bw, bh);
    else {
      const p = new Path2D();
      loops(L, r.asp).forEach(lp => {
        lp.forEach((q, i) => (i ? p.lineTo(q[0] * bw, q[1] * bh) : p.moveTo(q[0] * bw, q[1] * bh)));
        p.closePath();
      });
      mcg.fill(p, 'evenodd');
    }
    const gl = O.gl;
    r.mt = O.E.tex(bw, bh);
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, mcv);
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
    scg.clearRect(0, 0, 128, 128);
    scg.drawImage(mcv, 0, 0, 128, 128);
    r.sd = scg.getImageData(0, 0, 128, 128).data;
  }
  if (L.soft > 0) {
    const sk = L.soft.toFixed(3);
    if (r.sk !== sk) {
      r.sk = sk;
      const n = 128,
        s = Math.min(1, r.asp),
        rx = Math.max(1, Math.round(((L.soft * n * s) / r.asp) * 0.9)),
        ry = Math.max(1, Math.round(L.soft * n * s * 0.9));
      let A = new Float32Array(n * n),
        B = new Float32Array(n * n);
      for (let i = 0; i < n * n; i++) A[i] = r.sd[i * 4 + 3];
      const blur = (S1, D1, step, stride, R) => {
        for (let j = 0; j < n; j++) {
          let sum = 0;
          const at = i => (i < 0 || i >= n ? 0 : S1[j * stride + i * step]);
          for (let i = -R; i <= R; i++) sum += at(i);
          for (let i = 0; i < n; i++) {
            D1[j * stride + i * step] = sum / (2 * R + 1);
            sum += at(i + R + 1) - at(i - R);
          }
        }
      };
      for (let p = 0; p < 2; p++) {
        blur(A, B, 1, n, rx);
        blur(B, A, n, 1, ry);
      }
      const u = new Uint8Array(n * n * 4);
      for (let i = 0; i < n * n; i++) {
        u[i * 4] = u[i * 4 + 1] = u[i * 4 + 2] = A[i];
        u[i * 4 + 3] = 255;
      }
      if (r.st && r.sE === O.E) O.gl.deleteTexture(r.st);
      r.sE = O.E;
      r.st = O.E.tex(n, n, 'rgba8', { data: u });
    }
  }
  return r.mt;
}
/* a bent or gridded shape is drawn as many small pieces */
function meshOf(L, r) {
  if (!L.bend && !L.grid) return [O.unit, 6];
  const key = JSON.stringify([L.bend, L.grid, L.fold]);
  if (r.vk !== key || r.vE !== O.E) {
    const nx = L.grid ? (L.fold ? L.grid.n * (L.bend ? 4 : 2) : Math.min(64, L.grid.n * 8)) : 24,
      ny = L.grid ? (L.fold ? L.grid.m * (L.bend ? 4 : 2) : Math.min(64, L.grid.m * 8)) : 24,
      g = [],
      a = new Float32Array(nx * ny * 24);
    let k = 0;
    for (let j = 0; j <= ny; j++)
      for (let i = 0; i <= nx; i++) {
        const u = i / nx,
          v = j / ny,
          q = warp(L, u, v);
        g.push([u, v, q[0], q[1]]);
      }
    for (let j = 0; j < ny; j++)
      for (let i = 0; i < nx; i++) {
        const p = j * (nx + 1) + i;
        for (const q of [p, p + 1, p + nx + 2, p, p + nx + 2, p + nx + 1]) {
          a.set(g[q], k);
          k += 4;
        }
      }
    const gl = O.gl;
    if (!r.vb || r.vE !== O.E) r.vb = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, r.vb);
    gl.bufferData(gl.ARRAY_BUFFER, a, gl.DYNAMIC_DRAW);
    r.vn = nx * ny * 6;
    r.vk = key;
    r.vE = O.E;
  }
  return [r.vb, r.vn];
}
const mat = m => [m.a, m.d, m.g, m.b, m.e, m.h, m.c, m.f, 1];
function drawMesh(L, r) {
  const gl = O.gl,
    [b, n] = meshOf(L, r);
  gl.bindVertexArray(O.vao);
  gl.bindBuffer(gl.ARRAY_BUFFER, b);
  gl.vertexAttribPointer(0, 4, gl.FLOAT, false, 0, 0);
  gl.drawArrays(gl.TRIANGLES, 0, n);
}

/* ---------- things on the wall that fire, snow and candy react to ---------- */
function obstacles() {
  const E = O.E,
    gl = O.gl,
    sol = S.layers.filter(l => l.kind === 'shape' && l.solid && l.vis),
    key = VW + 'x' + VH + '|' + sol.map(l => JSON.stringify([l.p, l.ol, l.bend, l.grid, l.fold])).join(';');
  if (OBS.key === key && OBS.E === E) return;
  if (!E.ready(O.po, true)) return;
  if (!OBS.T || OBS.E !== E || OBS.aspk !== VW / VH) {
    OBS.T = E.target(640, Math.max(64, Math.round((640 * VH) / VW)));
    OBS.E = E;
    OBS.aspk = VW / VH;
  }
  OBS.key = key;
  const A = VW / VH;
  OBS.polys = sol.flatMap((l, g) => {
    let R;
    if (isText(l)) R = letterLoops(l, 'out');
    else {
      let p = wallLoops(l, VW, VH)[0];
      if (p.length > 40) {
        const k = Math.ceil(p.length / 40);
        p = p.filter((_, i) => i % k === 0);
      }
      R = [p];
    }
    return R.map(p => {
      const q = p.map(q => [((q[0] / VW) * 2 - 1) * A, 1 - (q[1] / VH) * 2]);
      q.g = g;
      return q;
    });
  });
  const mt = sol.map(l => maskOf(l, rt(l)));
  E.to(OBS.T);
  gl.clearColor(0, 0, 0, 1);
  gl.clear(gl.COLOR_BUFFER_BIT);
  gl.enable(gl.BLEND);
  gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
  E.use(O.po);
  sol.forEach((l, i) => {
    const r = rt(l);
    if (mt[i]) E.bind(2, mt[i]);
    E.set(O.po, { uH: mat(r.m), uRes: [VW, VH], uM: 2, uHasM: mt[i] ? 1 : 0 });
    drawMesh(l, r);
  });
  gl.disable(gl.BLEND);
}

/* ---------- pictures: every effect that is on, drawn once each ---------- */
function planPics(list) {
  // list: [{L (a look), id (owner), r, wide}]
  const used = [],
    find = (q, k) => used.find(p => p.wide && q.wide && p.fx === q.L.fx && p.key === k);
  list.forEach(q => {
    q.key = lookKey(q.L);
    const own = PIC.get(q.id);
    if (own && own.fx === q.L.fx && own.E === O.E && own.wide === q.wide) {
      const s = find(q, q.key);
      if (s && s !== own) {
        q.p = s;
        return;
      }
      own.key = q.key;
      own.L = q.L;
      own.q = q;
      own.used = FRAME;
      q.p = own;
      used.push(own);
    }
  });
  list.forEach(q => {
    if (q.p) return;
    const s = find(q, q.key);
    if (s) {
      q.p = s;
      return;
    }
    let a = null;
    if (q.wide)
      for (const [k, p] of PIC)
        if (p.used !== FRAME && p.wide && p.fx === q.L.fx && p.E === O.E && !k.endsWith('~')) {
          PIC.delete(k);
          a = p;
          break;
        }
    if (PIC.has(q.id)) freePic(q.id);
    if (!a) a = { fx: q.L.fx, I: {}, t: 12 + Math.random() * 30, E: O.E, wide: q.wide, col: null };
    a.key = q.key;
    a.L = q.L;
    a.q = q;
    a.used = FRAME;
    PIC.set(q.id, a);
    q.p = a;
    used.push(a);
  });
  for (const [k, p] of PIC) if (p.used < FRAME - 150) freePic(k);
  return used;
}
function drawPic(p, dt) {
  const L = p.L,
    D = FX.get(p.fx),
    E = O.E,
    b = L.beat !== false && S.beatGlow ? A.beat : 0,
    C = colsOf(L),
    f = 1 - Math.exp(-dt * 3);
  if (!p.col) {
    p.col = C.c.map(c => c.slice());
    p.rain = C.rain;
  }
  p.col.forEach((c, i) => c.forEach((v, j) => (c[j] = v + (C.c[i][j] - v) * f)));
  p.rain += (C.rain - p.rain) * f;
  p.t += dt * L.speed * (1 + b * 0.6);
  const sc = Math.min(1, 1280 / VW),
    r = p.q.r;
  let w = VW * sc,
    h = VH * sc,
    asp = VW / VH;
  if (!p.wide) {
    const P = r.px,
      w1 = clamp(Math.max(dist(P[0], P[1]), dist(P[3], P[2])) * sc, 64, 1280),
      h1 = clamp(Math.max(dist(P[0], P[3]), dist(P[1], P[2])) * sc, 64, 900),
      lim = drag ? 0.14 : 0.035;
    if (!p.w || Math.abs(w1 / p.w - 1) > lim || Math.abs(h1 / p.h - 1) > lim) {
      p.w = Math.round(w1 / 8) * 8;
      p.h = Math.round(h1 / 8) * 8;
    }
    w = p.w;
    h = p.h;
    asp = w / h;
  }
  const o = {
    w,
    h,
    asp,
    t: p.t,
    dt: dt * clamp(L.speed, 0.05, 3),
    scale: L.size,
    cols: p.col,
    pal: C.on,
    rain: p.rain,
    k: knobs(L),
    beat: b,
    beatHit: A.hit,
    live: A.live,
    aud: A.bands,
    text: L.text,
    num: 1,
    obs: null,
    polys: [],
    touch: null,
    q: E.q,
  };
  if (D.wall && p.wide) {
    o.obs = OBS.T && OBS.polys.length ? OBS.T.tex : null;
    o.polys = OBS.polys;
  }
  if (S.touch && p.wide) o.touch = S.touch;
  else if (S.touch && S.touch[2] === p.q.id) o.touch = S.touch;
  p.T = E.draw(D, p.I, o, false) || null;
}
/* how a video or photo sits inside its shape: 2x2 turn and scale, plus a shift */
function fitOf(L, asp, ma) {
  const q = (((L.rot || 0) % 360) + 360) % 360,
    side = (q > 45 && q < 135) || (q > 225 && q < 315),
    a = (q * Math.PI) / 180,
    bw = side ? 1 : asp,
    bh = side ? asp : 1;
  let cw = bw,
    ch = bh;
  if (ma && L.fit !== 'stretch') {
    const big = L.fit === 'fill' ? ma > bw / bh : ma < bw / bh;
    if (big) {
      ch = bh;
      cw = bh * ma;
    } else {
      cw = bw;
      ch = bw / ma;
    }
  }
  const z = ma ? L.zoom || 1 : 1;
  cw *= z;
  ch *= z;
  const c = Math.cos(a),
    s = Math.sin(a),
    fx = L.flipx ? -1 : 1,
    fy = L.flipy ? -1 : 1;
  return {
    r: [((c * asp) / cw) * fx, (s / cw) * fx, ((-s * asp) / ch) * fy, (c / ch) * fy],
    o: [0.5 - (ma ? L.px || 0 : 0), 0.5 - (ma ? L.py || 0 : 0)],
  };
}
const FIT0 = { r: [1, 0, 0, 1], o: [0.5, 0.5] };
/* what one look puts in the shape: {tex, kind, fit}; null while it is still loading */
function source(L, q, r) {
  if (L.src === 'black') return { k: 3, f: FIT0 };
  if (L.src === 'white') return { k: 4, f: FIT0 };
  if (L.src === 'fx') {
    const p = q && q.p;
    return p && p.T ? { k: p.wide ? 1 : 0, tex: p.T.tex, f: p.wide ? FIT0 : fitOf(L, r.asp, 0) } : null;
  }
  if (L.src === 'media') {
    const M = MEDIA.get(L.media);
    if (!M) return { k: 3, f: FIT0 };
    wake(M);
    if (!mediaReady(M)) return null;
    const t = mediaTex(M);
    if (!t) return null;
    const [w, h] = mediaSize(M);
    return { k: 2, tex: t, f: fitOf(L, r.asp, w / h) };
  }
  if (L.src === 'cam') {
    const M = camera();
    if (!M || !mediaReady(M)) return { k: 3, f: FIT0 };
    const t = mediaTex(M);
    const [w, h] = mediaSize(M);
    return t ? { k: 2, tex: t, f: fitOf(L, r.asp, w / h) } : null;
  }
  return null;
}
let CAM = null;
function camera() {
  if (CAM) return CAM.M;
  if (REMOTE || !navigator.mediaDevices) return null;
  const M = { id: 'cam', type: 'video', el: document.createElement('video'), src: 'cam', fresh: true };
  M.el.muted = true;
  M.el.playsInline = true;
  CAM = { M };
  navigator.mediaDevices
    .getUserMedia({ video: { width: 1280, height: 720 } })
    .then(s => {
      CAM.s = s;
      M.el.srcObject = s;
      M.el.play().catch(() => {});
    })
    .catch(() =>
      hint('Chrome did not get the camera. Click the camera icon in the address bar and allow it.', 6000),
    );
  return M;
}
const F0 = {
  kal: 0,
  tile: 1,
  sx: 0,
  sy: 0,
  spin: 0,
  pix: 0,
  rgb: 0,
  wob: 0,
  cyc: 0,
  mono: 0,
  inv: 0,
  post: 0,
  blur: 0,
  blink: 0,
  mir: 0,
  edge: 0,
};
/* shapes Blip can walk on */
let SH = [],
  blackA = 0;
function drawWall(dt, t) {
  const E = O.E,
    gl = O.gl;
  if (!gl || gl.isContextLost()) return;
  FRAME++;
  E.reset();
  E.setSpec(A.spec);
  const fd = Math.max(0.05, S.fade),
    all = S.layers.filter(l => l.kind === 'shape'),
    list = [];
  SH = [];
  all.forEach(L => {
    const r = rt(L);
    r.px = toPx(L.p, VW, VH);
    r.m = hom(r.px);
    r.asp = aspOf(r.px);
    r.fade = clamp(r.fade + (L.vis ? dt : -dt) / Math.min(fd, 0.8), 0, 1);
    if (L.vis && L.src !== 'black') SH.push(r);
    if (r.fade <= 0) return;
    if (L.src === 'fx') list.push({ L, id: L.id, r, wide: isWide(L) });
    if (r.old) {
      if (r.old.src === 'fx') list.push({ L: r.old, id: L.id + '~', r, wide: isWide(r.old), old: 1 });
    }
  });
  blackA = clamp(blackA + (S.blackout ? dt : -dt) / 0.5, 0, 1);
  if (all.some(l => l.solid)) obstacles();
  else if (OBS.polys.length || OBS.key) OBS = { key: null, polys: [], T: null, E: null };
  if (blackA < 1) planPics(list).forEach(p => drawPic(p, dt));
  gl.bindFramebuffer(gl.FRAMEBUFFER, null);
  gl.viewport(0, 0, VW, VH);
  gl.disable(gl.BLEND);
  gl.clearColor(0, 0, 0, 1);
  gl.clear(gl.COLOR_BUFFER_BIT);
  if (blackA >= 1 || !E.ready(O.ps, false)) return;
  all.forEach(L =>
    guard(L, () => {
      const r = rt(L);
      if (r.fade <= 0 || L.src === 'none') {
        return;
      }
      const a = source(
        L,
        list.find(q => q.id === L.id),
        r,
      );
      let b = null;
      if (r.old) {
        b = source(
          r.old,
          list.find(q => q.id === L.id + '~'),
          r,
        );
        if (a) r.mix += dt / fd;
        if (r.mix >= 1 || (!b && a)) {
          r.mix = 1;
          r.old = null;
          b = null;
        }
      }
      if (!a && !b) return;
      const A1 = a || b,
        B1 = b || a,
        mx = r.old ? (a ? r.mix * r.mix * (3 - 2 * r.mix) : 0) : 1,
        mt = maskOf(L, r),
        F = { ...F0, ...(L.fl || {}) },
        fb = flBits(F),
        PF = fb ? shapeP(E, fb) : O.ps,
        P = fb && !E.ready(PF, false) ? O.ps : PF,
        bt = L.beat !== false && S.beatGlow && A.live ? A.beat : 0;
      E.use(P);
      gl.enable(gl.BLEND);
      switch (L.blend) {
        case 'add':
          gl.blendFunc(gl.ONE, gl.ONE);
          break;
        case 'screen':
          gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_COLOR);
          break;
        case 'multiply':
          gl.blendFunc(gl.DST_COLOR, gl.ONE_MINUS_SRC_ALPHA);
          break;
        default:
          gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
      }
      E.bind(0, A1.tex || E.black);
      E.bind(1, B1.tex || E.black);
      if (mt) E.bind(2, mt);
      const hs = mt && L.soft > 0 && r.st;
      if (hs) E.bind(3, r.st);
      E.set(P, {
        uA: 0,
        uB: 1,
        uM: mt ? 2 : 0,
        uS: hs ? 3 : 0,
        uKA: A1.k,
        uKB: B1.k,
        uRA: A1.f.r,
        uOA: A1.f.o,
        uRB: B1.f.r,
        uOB: B1.f.o,
        uHasM: mt ? 1 : 0,
        uHasS: hs ? 1 : 0,
        uMix: mx,
        uOp: L.op * r.fade,
        uSoft: L.soft,
        uAsp: r.asp,
        uCrush: L.src === 'media' ? L.crush : 0,
        uBri: L.bri,
        uCon: L.con,
        uSat: L.sat,
        uHue: L.hue,
        uT: t % 1000,
        uBeat: L.src === 'black' ? 0 : bt,
        uH: mat(r.m),
        uRes: [VW, VH],
        uF1: [F.kal, F.tile, F.sx, F.sy],
        uF2: [F.spin, F.pix, F.rgb, F.wob],
        uF3: [F.cyc, F.mono ? 1 : 0, F.inv ? 1 : 0, F.post],
        uF4: [F.blur, F.blink, F.mir ? 1 : 0, F.edge],
      });
      drawMesh(L, r);
    }),
  );
  // light along the edges
  S.layers.forEach(L => {
    if (!L.bd) return;
    const r = rt(L);
    if (L.kind === 'line') r.fade = clamp(r.fade + (L.vis ? dt : -dt) / 0.5, 0, 1);
    if (r.fade > 0) guard(L, () => drawBorder(L, r, t));
  });
  if (blackA > 0 || S.master < 1) {
    if (E.ready(O.pk, true)) {
      E.use(O.pk);
      gl.enable(gl.BLEND);
      gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
      E.set(O.pk, { uA: 1 - (1 - blackA) * clamp(S.master, 0, 1) });
      E.tri();
    }
  }
  gl.disable(gl.BLEND);
}
function ribbon(P, closed, ext, sharp) {
  const q = [];
  P.forEach(p => {
    if (!q.length || dist(p, q[q.length - 1]) > 0.4) q.push(p);
  });
  if (closed && q.length > 2 && dist(q[0], q[q.length - 1]) < 0.4) q.pop();
  const n = q.length;
  if (n < 2) return null;
  if (closed) {
    let a = 0;
    for (let i = 0; i < n; i++) {
      const b = q[(i + 1) % n];
      a += q[i][0] * b[1] - b[0] * q[i][1];
    }
    if (a < 0) q.reverse();
  }
  const m = closed ? n + 1 : n,
    out = new Float32Array(m * 8);
  let s = 0,
    k = 0;
  const N = (a, b) => {
    const x = b[0] - a[0],
      y = b[1] - a[1],
      l = Math.hypot(x, y) || 1;
    return [y / l, -x / l];
  };
  for (let i = 0; i < m; i++) {
    const p = q[i % n],
      a = closed ? q[(i - 1 + n) % n] : q[Math.max(0, i - 1)],
      b = closed ? q[(i + 1) % n] : q[Math.min(n - 1, i + 1)];
    let n1 = N(a, p),
      n2 = N(p, b);
    if (!closed && i === 0) n1 = n2;
    if (!closed && i === n - 1) n2 = n1;
    let x = n1[0] + n2[0],
      y = n1[1] + n2[1];
    const l = Math.hypot(x, y) || 1;
    x /= l;
    y /= l;
    const c = Math.max(sharp, x * n1[0] + y * n1[1]);
    x /= c;
    y /= c;
    if (i) s += dist(q[i - 1], p);
    out.set([p[0] + x * ext, p[1] + y * ext, 1, s, p[0] - x * ext, p[1] - y * ext, -1, s], k);
    k += 8;
  }
  return { a: out, n: m * 2, len: s };
}
/* one shape with a problem must never stop the rest of the wall */
const bad = new Set();
function guard(L, f) {
  try {
    f();
  } catch (e) {
    if (!bad.has(L.id)) {
      bad.add(L.id);
      console.error('shape ' + L.id + ' ' + (e.stack || e));
    }
  }
}
const SEG = new Float32Array(512 * 4),
  edgeP = (E, st) => E.progs.get('edge' + st) || E.prog('edge' + st, st === 5 ? RVS : TVS, RFS(st));
const TMAX = 4096,
  TF = new Int16Array(TMAX),
  TL = new Int16Array(TMAX),
  TG = new Int16Array(TMAX),
  TE = new Int16Array(TMAX),
  TV = new Float32Array(TMAX * 24);
/* cut the area around an outline into squares and keep the ones near it. Every square remembers the first and last bit of outline it can see */
function edgeTiles(ns, closed, reach, x0, y0, x1, y1) {
  x0 = Math.floor(Math.max(x0, 0));
  y0 = Math.floor(Math.max(y0, 0));
  x1 = Math.min(x1, VW);
  y1 = Math.min(y1, VH);
  if (x1 <= x0 || y1 <= y0) return 0;
  let z = Math.max(16, Math.round(reach * 0.42)),
    cols,
    rows;
  for (;;) {
    cols = Math.ceil((x1 - x0) / z);
    rows = Math.ceil((y1 - y0) / z);
    if (cols * rows <= TMAX) break;
    z = Math.ceil(z * 1.3);
  }
  const N = ns - 1,
    cnt = cols * rows,
    R2 = (reach + z * 0.7072) ** 2;
  TF.fill(0, 0, cnt);
  for (let i = 1; i <= N; i++) {
    const ax = SEG[i * 4 - 4],
      ay = SEG[i * 4 - 3],
      bx = SEG[i * 4],
      by = SEG[i * 4 + 1],
      ex = bx - ax,
      ey = by - ay,
      l = ex * ex + ey * ey || 1e-6;
    const c0 = Math.max(0, Math.floor((Math.min(ax, bx) - reach - x0) / z)),
      c1 = Math.min(cols - 1, Math.floor((Math.max(ax, bx) + reach - x0) / z)),
      r0 = Math.max(0, Math.floor((Math.min(ay, by) - reach - y0) / z)),
      r1 = Math.min(rows - 1, Math.floor((Math.max(ay, by) + reach - y0) / z));
    for (let r = r0; r <= r1; r++)
      for (let c = c0; c <= c1; c++) {
        const cx = x0 + (c + 0.5) * z - ax,
          cy = y0 + (r + 0.5) * z - ay,
          h = clamp((cx * ex + cy * ey) / l, 0, 1),
          dx = cx - ex * h,
          dy = cy - ey * h;
        if (dx * dx + dy * dy > R2) continue;
        const k = r * cols + c;
        if (!TF[k]) {
          TF[k] = TL[k] = i;
          TG[k] = 0;
        } else {
          const g = i - TL[k];
          if (g > TG[k]) {
            TG[k] = g;
            TE[k] = i;
          }
          TL[k] = i;
        }
      }
  }
  let n = 0;
  for (let k = 0; k < cnt; k++) {
    let a = TF[k],
      b = TL[k];
    if (!a) continue;
    if (closed && TG[k] > a + N - b) {
      a = TE[k];
      b = a - TG[k] + N;
    } // shorter to go around past the start
    const X = x0 + (k % cols) * z,
      Y = y0 + Math.floor(k / cols) * z,
      o = n * 4;
    for (let q = 0; q < 6; q++) {
      TV[o + q * 4] = X + (q === 1 || q === 4 || q === 5 ? z : 0);
      TV[o + q * 4 + 1] = Y + (q === 2 || q === 3 || q === 5 ? z : 0);
      TV[o + q * 4 + 2] = a;
      TV[o + q * 4 + 3] = b;
    }
    n += 6;
  }
  return n;
}
function drawBorder(L, r, t) {
  const b = L.bd,
    B = BORD[b.st] || BORD.neon,
    E = O.E,
    gl = O.gl,
    tx = isText(L),
    w =
      (VH / 720) *
      3 *
      (b.w || 1) *
      (tx
        ? ({ 5: 0.42, 6: 0.4, 7: 0.55 }[B[0]] || 0.9) *
          clamp((dist(L.p[0], L.p[3]) + dist(L.p[1], L.p[2])) / 0.5, 0.35, 1.15)
        : 1),
    ext = w * B[2] * (tx ? { 0: 0.76, 9: 0.76, 1: 0.75, 2: 0.85, 7: 0.7 }[B[0]] || 1 : 1),
    closed = L.kind !== 'line',
    LP = tx ? letterLoops(L, 'all') : wallLoops(L, VW, VH);
  const PR = edgeP(E, B[0]);
  if (!E.ready(PR, false)) return;
  LP.forEach(lp => {
    const R = ribbon(lp, closed, ext, tx ? 0.8 : 0.42);
    if (!R) return;
    let V = R.a,
      n = R.n,
      ns = 0,
      how = gl.TRIANGLE_STRIP;
    if (B[0] !== 5) {
      // everything but electric: the shader measures the real distance to the outline
      const all = R.a.length / 8,
        st = Math.ceil(all / 511);
      let x0 = 1e9,
        y0 = 1e9,
        x1 = -1e9,
        y1 = -1e9;
      for (let i = 0; i < all; i += st) {
        const k = (i + st >= all ? all - 1 : i) * 8,
          x = (V[k] + V[k + 4]) / 2,
          y = (V[k + 1] + V[k + 5]) / 2;
        SEG[ns * 4] = x;
        SEG[ns * 4 + 1] = y;
        SEG[ns * 4 + 2] = V[k + 3];
        ns++;
        x0 = Math.min(x0, x);
        x1 = Math.max(x1, x);
        y0 = Math.min(y0, y);
        y1 = Math.max(y1, y);
      }
      E.bind(2, O.sg);
      gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, ns, 1, gl.RGBA, gl.FLOAT, SEG, 0);
      const far = !tx && (B[0] === 0 || B[0] === 9) ? ext * 1.25 : ext;
      n = edgeTiles(ns, closed, far, x0 - ext, y0 - ext, x1 + ext, y1 + ext);
      if (!n) return;
      V = TV.subarray(0, n * 4);
      how = gl.TRIANGLES;
    }
    gl.bindVertexArray(O.vao);
    gl.bindBuffer(gl.ARRAY_BUFFER, O.dyn);
    gl.bufferData(gl.ARRAY_BUFFER, V, gl.STREAM_DRAW);
    gl.vertexAttribPointer(0, 4, gl.FLOAT, false, 0, 0);
    E.use(PR);
    E.bind(0, E.noise);
    E.bind(1, E.spec);
    E.bind(2, O.sg);
    const c = b.c === 'rainbow' ? [1, 1, 1] : hex01(b.c || '#7fd6ff');
    E.set(PR, {
      uN: 0,
      uSp: 1,
      uSg: 2,
      uNs: ns,
      uCl: closed ? 1 : 0,
      uSm: tx && B[0] !== 6 && B[0] !== 8 ? 1 : 0,
      uRes: [VW, VH],
      uExt: ext,
      uLen: R.len,
      uW: w,
      uRb: b.c === 'rainbow' ? 1 : 0,
      uC: c.map(v => v * r.fade),
      uT: t % 500,
      uSpd: num(b.sp, 1),
      uBeat: S.beatGlow && A.live ? A.beat : 0,
    });
    gl.enable(gl.BLEND);
    if (r.fade < 1) {
      gl.blendColor(r.fade, r.fade, r.fade, 1);
      gl.blendFunc(gl.CONSTANT_COLOR, gl.ONE);
    } else gl.blendFunc(gl.ONE, gl.ONE);
    gl.drawArrays(how, 0, n);
  });
}

/* =============== Blip, the little guy who walks on your shapes =============== */
const B = {
    si: 0,
    u: 0.2,
    dir: 1,
    mode: 'walk',
    k: 0,
    from: null,
    to: null,
    dur: 1,
    land: 0,
    hp: 0,
    hopT: 4,
    blink: 3,
  },
  spriteCache = {};
function sprite(rgb) {
  const key = rgb.join();
  if (spriteCache[key]) return spriteCache[key];
  const cv = document.createElement('canvas');
  cv.width = cv.height = 64;
  const x = cv.getContext('2d'),
    g = x.createRadialGradient(32, 32, 0, 32, 32, 32);
  [
    [0, 1],
    [0.4, 0.5],
    [1, 0],
  ].forEach(([p, a]) => g.addColorStop(p, `rgba(${rgb.join()},${a})`));
  x.fillStyle = g;
  x.fillRect(0, 0, 64, 64);
  return (spriteCache[key] = cv);
}
const floorPt = (si, u) => hp(SH[si].m, u, 0.96),
  sizeAt = (si, u) =>
    clamp(dist(floorPt(si, u), hp(SH[si].m, u, 0.64)) * 0.8, (26 * VH) / 720, (240 * VH) / 720);
function startJump() {
  const n = SH.length,
    next = (B.si + 1) % n,
    here = floorPt(B.si, B.u),
    right = floorPt(next, 0.5)[0] >= here[0];
  B.from = { si: B.si, u: B.u };
  B.to = { si: next, u: right ? 0.15 : 0.85, dir: right ? 1 : -1 };
  B.dur = 0.8 + dist(floorPt(next, B.to.u), here) / ((1400 * VH) / 720);
  B.mode = 'jump';
  B.k = 0;
}
function stepBlip(dt) {
  const n = SH.length;
  if (B.si >= n) {
    B.si = 0;
    B.mode = 'walk';
  }
  B.blink -= dt;
  if (B.blink < -0.12) B.blink = 2 + Math.random() * 4;
  B.land = Math.max(0, B.land - dt * 3);
  if (B.hp > 0) {
    B.hp += dt * 1.6;
    if (B.hp >= 1) {
      B.hp = 0;
      B.land = 1;
    }
  }
  if (B.mode === 'walk') {
    B.u += B.dir * dt * 0.09;
    B.hopT -= dt;
    if (B.hopT < 0 && !B.hp) {
      B.hp = 0.001;
      B.hopT = 4 + Math.random() * 4;
    }
    if ((B.dir > 0 && B.u > 0.85) || (B.dir < 0 && B.u < 0.15)) {
      if (n > 1 && !B.hp) startJump();
      else {
        B.dir *= -1;
        B.u = clamp(B.u, 0.15, 0.85);
      }
    }
  } else {
    if (B.from.si >= n || B.to.si >= n) {
      B.mode = 'walk';
      B.si = 0;
      B.u = 0.2;
      return;
    }
    B.k += dt / B.dur;
    if (B.k >= 1) {
      B.mode = 'walk';
      B.si = B.to.si;
      B.u = B.to.u;
      B.dir = B.to.dir;
      B.land = 1;
    }
  }
}
function blipPos() {
  if (B.mode === 'walk') {
    const [x, y] = floorPt(B.si, B.u),
      s = sizeAt(B.si, B.u);
    return { x, y: y - Math.sin(B.hp * Math.PI) * s * 0.9, s, air: B.hp > 0 };
  }
  const a = floorPt(B.from.si, B.from.u),
    b = floorPt(B.to.si, B.to.u),
    k = B.k,
    e = k < 0.5 ? 2 * k * k : 1 - (-2 * k + 2) ** 2 / 2,
    arc = Math.max((140 * VH) / 720, dist(a, b) * 0.45);
  return {
    x: a[0] + (b[0] - a[0]) * k,
    y: a[1] + (b[1] - a[1]) * e - 4 * k * (1 - k) * arc,
    s: sizeAt(B.from.si, B.from.u) * (1 - k) + sizeAt(B.to.si, B.to.u) * k,
    air: true,
  };
}
function drawBlip(c, t) {
  const { x, y, s, air } = blipPos(),
    dir = B.mode === 'jump' ? B.to.dir : B.dir,
    sx = air ? 0.9 : 1 + 0.22 * B.land,
    sy = air ? 1.12 : 1 - 0.22 * B.land,
    bob = air ? 0 : Math.abs(Math.sin(t * 9)) * s * 0.05,
    step = air ? 0 : Math.sin(t * 9) * s * 0.07;
  c.save();
  c.translate(x, y);
  c.fillStyle = '#1d86b8';
  [
    [-1, step],
    [1, -step],
  ].forEach(([d, o]) => {
    c.beginPath();
    c.ellipse(d * s * 0.17 + o, -s * 0.05 - (air ? s * 0.04 : 0), s * 0.13, s * 0.07, 0, 0, 7);
    c.fill();
  });
  c.translate(0, -s * 0.5 - bob);
  c.scale(sx, sy);
  c.strokeStyle = '#7cf3ff';
  c.lineWidth = Math.max(2, s * 0.035);
  c.beginPath();
  c.moveTo(0, -s * 0.44);
  c.quadraticCurveTo(-dir * s * 0.05, -s * 0.62, -dir * s * 0.1 + Math.sin(t * 4) * s * 0.05, -s * 0.72);
  c.stroke();
  c.drawImage(
    sprite([255, 210, 80]),
    -dir * s * 0.1 + Math.sin(t * 4) * s * 0.05 - s * 0.14,
    -s * 0.86,
    s * 0.28,
    s * 0.28,
  );
  const g = c.createRadialGradient(-s * 0.16, -s * 0.2, s * 0.04, 0, 0, s * 0.5);
  g.addColorStop(0, '#f0ffff');
  g.addColorStop(0.35, '#7cf3ff');
  g.addColorStop(0.8, '#1aa7d6');
  g.addColorStop(1, '#0b4a8c');
  c.fillStyle = g;
  c.beginPath();
  c.arc(0, 0, s * 0.47, 0, 7);
  c.fill();
  const ex = dir * s * 0.07,
    open = B.blink < 0 ? 0.12 : 1;
  [-1, 1].forEach(d => {
    c.fillStyle = '#fff';
    c.beginPath();
    c.ellipse(ex + d * s * 0.14, -s * 0.06, s * 0.1, s * 0.13 * open, 0, 0, 7);
    c.fill();
    if (open > 0.5) {
      c.fillStyle = '#04202c';
      c.beginPath();
      c.arc(ex + d * s * 0.14 + dir * s * 0.035, -s * 0.04, s * 0.058, 0, 7);
      c.fill();
      c.fillStyle = '#fff';
      c.beginPath();
      c.arc(ex + d * s * 0.14 + dir * s * 0.05, -s * 0.075, s * 0.02, 0, 7);
      c.fill();
    }
  });
  c.strokeStyle = '#04202c';
  c.lineWidth = Math.max(1.5, s * 0.025);
  c.beginPath();
  c.arc(ex, s * 0.08, s * 0.07, 0.15 * Math.PI, 0.85 * Math.PI);
  c.stroke();
  c.restore();
}

/* =============== the loop =============== */
let lastT = performance.now(),
  loopId = 0,
  lastFrame = 0,
  slow = 0,
  fastN = 0,
  avgMs = 16;
function frame() {
  const now = performance.now(),
    raw = Math.max(0, now - lastT),
    dt = Math.min(0.05, raw / 1000),
    t = now / 1000;
  lastT = now;
  lastFrame = now;
  if (outWin && outWin.closed) {
    useLocal();
    wasOut('0');
    hint('Projector window closed.');
  }
  sizeOut();
  VW = O.W;
  VH = O.H;
  stepSound(now, dt);
  stepShow(dt);
  drawWall(dt, t);
  // too slow for this computer: draw effects a little smaller, and go back up when there is room
  if (raw < 200) {
    avgMs += (raw - avgMs) * 0.05;
    if (O.E && !document.hidden) {
      if (avgMs > 23) {
        if (++slow > 70 && O.E.q > 0.45) {
          O.E.q = Math.max(0.45, O.E.q * 0.86);
          slow = 0;
        }
        fastN = 0;
      } else {
        slow = 0;
        if (avgMs < 18 && O.E.q < (REMOTE ? 0.6 : 1)) {
          if (++fastN > 600) {
            O.E.q = Math.min(REMOTE ? 0.6 : 1, O.E.q * 1.1);
            fastN = 0;
          }
        }
      }
    }
  }
  const g = O.o2;
  g.setTransform(1, 0, 0, 1, 0, 0);
  g.clearRect(0, 0, VW, VH);
  if (S.hero && SH.length && !S.blackout) {
    stepBlip(dt);
    drawBlip(g, t);
  }
  drawWallMarks(g, VW, VH);
  drawStage(t);
}
function tick(id) {
  if (id !== loopId) return;
  try {
    frame();
  } catch (e) {
    if (!tick.e || tick.e !== e.message) {
      tick.e = e.message;
      console.error(e);
    }
  }
  const w = outWin && !outWin.closed ? outWin : window;
  w.requestAnimationFrame(() => tick(id));
}
function kick() {
  loopId++;
  const id = loopId;
  requestAnimationFrame(() => tick(id));
}
setInterval(() => {
  if (performance.now() - lastFrame > 600) kick();
}, 500);
