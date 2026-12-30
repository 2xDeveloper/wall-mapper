/* =============== effects: party and Christmas =============== */
fxd(
  'disco',
  'Disco ball',
  'Party',
  {
    q: 0.9,
    ks: [
      ['Ball size', 0.45],
      ['Light dots', 0.7],
    ],
  },
  `
const float NR = 26.;
vec3 cell(vec3 d, float N, out vec2 id, out vec2 f) {
  float la = asin(clamp(d.y, -1., 1.)), lo = atan(d.x, d.z);
  float v = (la / PI + .5) * N;
  id.y = floor(v);
  f.y = v - id.y;
  float lc = ((id.y + .5) / N - .5) * PI;
  float M = max(3., floor(cos(lc) * N * 2. + .5));
  float u = (lo / TAU + .5) * M;
  id.x = floor(u);
  f.x = u - id.x;
  float oc = ((id.x + .5) / M - .5) * TAU;
  return vec3(sin(oc) * cos(lc), sin(lc), cos(oc) * cos(lc));
}
vec3 lc3(int i) {
  return cx(i == 0 ? vec3(1., .20, .45) : i == 1 ? vec3(.20, .55, 1.) : vec3(1., .80, .42), i);
}
vec3 room(vec3 r) {
  vec3 c = vec3(.015, .016, .024) + vec3(.05, .05, .07) * sat(r.y);
  for (int i = 0; i < 3; i++) {
    float a = float(i) * 2.1 + .6 + uT * .06;
    vec3 l = normalize(vec3(sin(a) * .8, .35 + .25 * float(i - 1), .75 * cos(a) + .45));
    float k = max(dot(r, l), 0.);
    c += lc3(i) * (pow(k, 90.) * 9. + pow(k, 9.) * .42);
  }
  c += vec3(1.) * smoothstep(.09, .05, abs(r.y - .55)) * smoothstep(.5, .3, abs(r.x + .2)) * 1.3;
  return c;
}
vec3 fx(vec2 p, vec2 uv) {
  float R = mix(.22, .78, uK.x);
  vec2 c0 = vec2(0, .10);
  vec2 q = p - c0;
  float r = length(q);
  float a = uT * .38;
  vec3 col = vec3(.020, .018, .030) * (.7 + .5 * fbt(p * 2.));
  for (int i = 0; i < 3; i++) {
    float fi = float(i);
    vec3 d = normalize(vec3(q + vec2(fi - 1., .3 * fi) * .35, -1.05 - .12 * fi));
    d.xz = rot(-a * (1. + fi * .13) + fi * 1.7) * d.xz;
    d.yz = rot(.16 * (fi - 1.)) * d.yz;
    vec2 id, f;
    cell(d, 19. + fi * 3., id, f);
    vec3 h = h3(vec3(id, fi));
    vec2 g = (f - .5 - (h.xy - .5) * .34);
    g = rot((h.z - .5) * .9) * g;
    float s = max(abs(g.x) * 1.05, abs(g.y));
    float dt = smoothstep(.25, .13, s);
    float hl = exp(-dot(g, g) * 22.);
    float on = step(.30, h.z) * (.55 + .7 * h.x);
    col += lc3(i) * (dt * 1.0 + hl * .22) * on * uK.y * (1. + uBeat * 1.1);
  }
  col *= 1. - .55 * smoothstep(R * 1.5, R * .9, length(q - vec2(.05, -.07) * R * 2.));
  float st = smoothstep(.006, .002, abs(q.x)) * step(R * .9, q.y);
  col = mix(col, vec3(.16), st);
  if (r < R) {
    vec3 n = vec3(q / R, 0.);
    n.z = sqrt(max(1. - dot(n.xy, n.xy), 0.));
    vec3 m = n;
    m.xz = rot(-a) * m.xz;
    vec2 id, f;
    vec3 cn = cell(m, NR, id, f);
    vec3 h = h3(vec3(id, 9.));
    cn = normalize(cn + (h - .5) * .085);
    cn.xz = rot(a) * cn.xz;
    float M = 1.;
    vec2 e2 = min(f, 1. - f);
    float gap = smoothstep(.02, .10, min(e2.x, e2.y));
    vec3 rf = reflect(vec3(0, 0, -1), cn);
    rf = normalize(rf + vec3((f - .5) * .05, 0.));
    vec3 b = room(rf) * 1.35 + vec3(.035, .037, .05);
    b += lc3(int(mod(id.x + id.y, 3.))) * pow(h.x, 14.) * 1.3 * (.5 + .5 * sin(uT * 5. + h.y * 40.));
    b *= mix(.10, 1., gap);
    b *= .42 + .7 * n.z;
    b = mix(b, b * .4, smoothstep(.93, 1., r / R));
    col = b;
  }
  float ga = 0.;
  for (int i = 0; i < 3; i++) {
    float an = float(i) * 2.09 + uT * .3;
    vec2 g = q - R * .55 * vec2(cos(an), sin(an) * .7);
    float s = pow(.5 + .5 * sin(uT * 2.1 + float(i) * 2.3), 10.);
    ga = s * (.0014 / (abs(g.x * g.y) * 34. + dot(g, g) * 2. + .0012));
    col += mix(lc3(i), vec3(1), .5) * min(ga, 2.) * step(r, R * 1.6);
  }
  return tone(col * 1.45);
}
`,
);

fxd(
  'lasers',
  'Laser show',
  'Party',
  {
    flow: 1,
    q: 0.8,
    ks: [
      ['Haze', 0.6],
      ['Beams', 0.5],
    ],
  },
  `
vec3 fan(vec2 p, vec2 o, float dir, float spread, float N, vec3 col, float seed) {
  vec2 v = p - o;
  float r = length(v);
  float a = atan(v.x * sign(dir) * -1., v.y * sign(dir)) * -1.;
  float sw = sin(uT * .62 + seed) * .42 + sin(uT * .23 + seed * 2.) * .22;
  float sp = spread * (.55 + .45 * sin(uT * .41 + seed * 1.7));
  float k = (a - sw) / max(sp, .02) * (N - 1.) * .5;
  float i = clamp(floor(k + .5), -(N - 1.) * .5, (N - 1.) * .5);
  float da = (k - i) / ((N - 1.) * .5) * sp;
  float d = abs(sin(clamp(da, -1.5, 1.5))) * r;
  float on = step(.18, h1(vec3(i, seed, floor(uT * 2. + seed)))) * step(abs(da), 1.4);
  float w = .0032 + .0016 * r;
  float core = exp(-d * d / (w * w));
  float gl = .0042 / (d + .006);
  float hz = mix(.35, 1.55, fbt(p * 2.1 + vec2(uT * .16, -uT * .07) + seed));
  float fl = .86 + .14 * sin(uT * 50. + i * 3.);
  return (col * (gl * .75 * hz * uK.x * 1.4 + core * 1.25) + vec3(1.) * core * .55) * on * fl *
         exp(-r * .22) * (1. + uBeat * .9);
}
vec3 fx(vec2 p, vec2 uv) {
  float W = uAsp / uScale, Y = 1. / uScale;
  float N = floor(mix(5., 17., uK.y));
  vec3 g = cx(vec3(.06, 1., .22), 0), b = cx(vec3(.12, .32, 1.), 1), r = cx(vec3(1., .06, .24), 2);
  vec3 c = vec3(.004, .005, .010);
  c += fan(p, vec2(-W * .72, -Y * 1.04), 1., .85, N, g, 1.);
  c += fan(p, vec2(W * .72, -Y * 1.04), 1., .85, N, g, 4.);
  c += fan(p, vec2(0., -Y * 1.04), 1., 1.15, N, b, 7.3);
  c += fan(p, vec2(-W * .4, Y * 1.04), -1., .8, N, r, 2.6);
  c += fan(p, vec2(W * .4, Y * 1.04), -1., .8, N, r, 5.9);
  float hz = fbt(p * 1.4 + vec2(uT * .10, 0.));
  c += (g + b + r) * .016 * hz * uK.x * 2.;
  return tone(c * 1.4);
}
`,
);

fxd(
  'fireworks',
  'Fireworks',
  'Party',
  {
    q: 1,
    np: 9450,
    ks: [['How many', 0.6]],
    pts: `
void main() {
  float i = float(gl_VertexID);
  const float TR = 9., SP = 150.;
  float tr = mod(i, TR), k = floor(i / TR), sp = mod(k, SP), s = floor(k / SP);
  float per = 2.7 + h1(s + 3.) * .9;
  float T = uT / per + s / 7. * 1. + h1(s * 7. + 1.) * .2;
  float cy = floor(T), f = fract(T) * per;
  vec3 r = h3(vec3(s, cy, 1.)), r2 = h3(vec3(s, cy, 5.));
  const float RI = .85;
  vec2 B = vec2((r.x * 2. - 1.) * uAsp * .78, .02 + .66 * r.y) / uScale;
  float on = step(r2.z, .30 + uK.x * 1.05);
  vec2 q = vec2(9.);
  float b = 0.;
  vec3 c = vec3(0);
  float sz = .004;
  if (f < RI) {
    if (sp < 4.) {
      float x = clamp(f / RI - tr * .018 - sp * .004, 0., 1.);
      float e = 1. - (1. - x) * (1. - x);
      q = vec2(B.x + (r.z - .5) * .5 * (1. - e), mix(-1.15 / uScale, B.y, e)) +
          (h3(vec3(sp, tr, floor(uT * 30.))).xy - .5) * .008;
      b = .55 * (1. - tr / TR) * (1. - .55 * x);
      c = vec3(1., .68, .32);
      sz = .0055;
    }
  } else {
    float ty = r2.x;
    float ag = f - RI - tr * mix(.022, .050, step(.72, ty));
    if (ag > 0.) {
      vec3 d = h3(vec3(sp, s, cy + 20.));
      float z = d.x * 2. - 1., a = d.y * TAU;
      vec3 v = vec3(sqrt(1. - z * z) * vec2(cos(a), sin(a)), z);
      float sd = .86 + .14 * d.z;
      if (ty < .18) {
        a = sp / SP * TAU;
        v = vec3(cos(a), sin(a) * .42, sin(a) * .9);
        v.xy = rot(r2.y * 2.) * v.xy;
        sd = 1.;
      }
      if (ty > .40 && ty < .55 && mod(sp, 3.) < 1.) sd *= .45;
      float V = mix(.62, 1.05, r.z);
      float dr = mix(2.1, 1.5, step(.72, ty));
      float tr1 = (1. - exp(-dr * ag)) / dr;
      q = B + v.xy * V * sd * tr1 * 1.5;
      q.y -= .085 * ag * ag * (1. + step(.72, ty) * .9);
      float pz = 1. / (1. - v.z * tr1 * .35);
      float life = mix(1.55, 2.35, step(.72, ty)) * (.75 + .4 * d.z);
      float l = sat(1. - ag / life);
      b = pow(l, 1.25) * pow(1. - tr / TR, 1.6);
      float tw =
          step(.45, l) + step(l, .45) * step(.42, fract(sin(sp * 17.3 + floor(uT * 22.) * 3.7) * 43.7));
      b *= tw;
      float hu = r2.y;
      vec3 c1 = uPal < .5 ? mix(hsv(hu), vec3(1.), .10) : pal3(hu),
           c2 = uPal < .5 ? mix(hsv(hu + .36), vec3(1.), .10) : pal3(hu + .4);
      if (ty > .72) c1 = c2 = uPal < .5 ? vec3(1., .66, .26) : pal3(hu);
      c = mix(c1, c2, step(.55, d.z) * step(ty, .55));
      c = mix(vec3(1., .96, .88), c, sat(ag * 3.2));
      b *= 1. + 2.6 * exp(-ag * 7.);
      sz = .0048 * pz * (1. + .7 * exp(-ag * 5.));
    }
  }
  q *= uScale;
  gl_Position = vec4(q.x / uAsp, q.y, 0., 1.);
  gl_PointSize = b * on > .004 ? max(2., sz * 2.6 * uR.y * uScale) : 0.;
  vC = vec4(c * b * on * (1. + uBeat * .6), 1.);
  vA = vec4(0);
  vS = 0.;
}
`,
    dot: `
void main() {
  vec2 q = gl_PointCoord * 2. - 1.;
  float r = dot(q, q);
  if (r > 1.) discard;
  float g = exp(-r * 5.);
  oC = vec4(vC.rgb * (g * 1.25) + vec3(1.) * lum3(vC.rgb) * exp(-r * 26.) * .9, 1.);
}
`,
  },
  `
vec3 fx(vec2 p, vec2 uv) {
  vec3 c = mix(vec3(.010, .014, .036), vec3(.002, .003, .010), uv.y);
  float sm1 = fbt(p * 1.7 + vec2(uT * .03, -uT * .02));
  for (int i = 0; i < 7; i++) {
    float s = float(i);
    float per = 2.7 + h1(s + 3.) * .9;
    float T = uT / per + s / 7. * 1. + h1(s * 7. + 1.) * .2;
    float cy = floor(T), f = fract(T) * per - .85;
    vec3 r = h3(vec3(s, cy, 1.)), r2 = h3(vec3(s, cy, 5.));
    if (f < 0. || r2.z > .30 + uK.x * 1.05) continue;
    vec2 B = vec2((r.x * 2. - 1.) * uAsp * .78, .02 + .66 * r.y) / uScale;
    vec3 k = uPal < .5 ? mix(hsv(r2.y), vec3(1.), .2) : pal3(r2.y);
    if (r2.x > .72 && uPal < .5) k = vec3(1., .66, .3);
    float d = length(p - B);
    c += k * (exp(-f * 9.) * .40 / (1. + d * d * 9.) +
              exp(-f * 1.7) * .085 * exp(-d * d * 2.2) * (.4 + 1.5 * sm1));
    c += vec3(1.) * exp(-f * 16.) * exp(-d * d * 70.) * .9;
  }
  return c;
}
`,
);

fxd(
  'confetti',
  'Gold confetti',
  'Party',
  {
    q: 1,
    np: 1500,
    over: 1,
    ks: [
      ['Amount', 0.6],
      ['Gold only', 1],
    ],
    pts: `
void main() {
  float i = float(gl_VertexID);
  vec3 a = h3(vec3(i, 1., 3.)), b = h3(vec3(i, 4., 6.)), c = h3(vec3(i, 8., 2.));
  float z = mix(.30, 1., i / uN0);
  float W = uAsp / uScale + .1, Y = 1. / uScale + .08;
  float v = (.20 + .22 * b.x) * (.5 + .6 * z);
  float y = Y - mod(a.y * 2. * Y + uT * v, 2. * Y);
  float x =
      (a.x * 2. - 1.) * W + sin(uT * (.7 + b.y) + b.z * TAU) * .075 * z + sin(uT * .21 + a.z * TAU) * .10;
  x = mod(x + W, 2. * W) - W;
  y += sin(uT * (1.6 + b.y * 1.4) + b.z * 9.) * .018 * z;
  float t1 = uT * (1.8 + 2.6 * c.x) * (c.y < .5 ? -1. : 1.) + c.z * TAU,
        t2 = uT * (1.2 + 1.9 * b.x) + a.z * TAU;
  vec3 n = vec3(sin(t1) * cos(t2 * .5), sin(t2) * .75, cos(t1));
  n = normalize(n);
  vec3 L = normalize(vec3(-.4, .65, .75));
  float df = abs(dot(n, L));
  vec3 r = reflect(vec3(0, 0, -1), n * sign(n.z + 1e-4));
  float sp = pow(max(dot(r, L), 0.), 16.);
  vec3 g = uPal < .5 ? mix(vec3(1., .62, .16), vec3(1., .80, .42), c.x) : pal3(a.z);
  if (uPal < .5 && uK.y < .5) g = mix(hsv(a.z), vec3(1.), .06);
  vec3 k = g * (.16 + .72 * df) + mix(g, vec3(1.), .55) * sp * 1.7 + g * smoothstep(.2, .95, r.y) * .35;
  k *= mix(.40, 1., z) * (1. + uBeat * .3);
  float on = step(b.z, .12 + uK.x * .95);
  vec2 q = vec2(x, y) * uScale;
  float s = mix(.020, .050, z * z) * (.75 + .5 * c.y) * uScale;
  gl_Position = vec4(q.x / uAsp, q.y, 0., 1.);
  gl_PointSize = on * s * uR.y;
  vC = vec4(k, 1.);
  vA = vec4(n, c.y);
  vS = c.z * TAU + uT * (c.x - .5) * 2.;
}
`,
    dot: `
void main() {
  vec2 q = gl_PointCoord * 2. - 1.;
  q.y = -q.y;
  float c = cos(vS), s = sin(vS);
  vec3 n = vA.xyz;
  vec3 u = normalize(cross(n, vec3(c, s, .13))), v = cross(n, u);
  mat2 M = mat2(u.x, u.y, v.x, v.y);
  float dt = M[0][0] * M[1][1] - M[1][0] * M[0][1];
  if (abs(dt) < .05) dt = .05 * sign(dt + 1e-5);
  vec2 w = vec2(M[1][1] * q.x - M[1][0] * q.y, -M[0][1] * q.x + M[0][0] * q.y) / dt;
  vec2 hs = vA.w < .75 ? vec2(.66, .42) : vec2(.5);
  float d = vA.w < .75 ? max(abs(w.x) - hs.x, abs(w.y) - hs.y) : length(w) - .52;
  float a = smoothstep(.06, -.06, d * max(abs(dt), .35));
  if (a < .01) discard;
  oC = vec4(vC.rgb * (.88 + .24 * w.y) * a, a);
}
`,
  },
  `
vec3 fx(vec2 p, vec2 uv) {
  vec3 c = cx(vec3(.10, .045, .012), 0) * (.18 + .5 * exp(-dot(p - vec2(0, .5), p - vec2(0, .5)) * .8));
  return c * .55;
}
`,
);

fxd(
  'eq',
  '3D sound bars',
  'Party',
  {
    q: 1,
    ks: [
      ['Bars', 0.4],
      ['Glass floor', 0.6],
    ],
  },
  `
float sv(float i, float N) {
  float x = (i + .5) / N;
  float s = texture(uSp, vec2(x, .5)).r;
  float id =
      .40 + .20 * sin(uT * 1.7 + i * .55) + .17 * sin(uT * 2.9 - i * .83) + .10 * sin(uT * 5.3 + i * 2.1);
  float any = texture(uSp, vec2(.05, .5)).r + texture(uSp, vec2(.3, .5)).r + texture(uSp, vec2(.6, .5)).r;
  return mix(id, pow(s, 1.25) * 1.25, smoothstep(.02, .15, any));
}
vec3 kc(float x, float y) {
  return uPal < .5 ? mix(mix(vec3(.05, .55, 1.), vec3(.65, .15, 1.), sat(y * 1.3)), vec3(1., .16, .5),
                         smoothstep(.55, 1.05, y))
                   : mix(uC1, uC2, sat(y * 1.2)) * (1. - uRain) + hsv(x * .8 + uT * .03) * uRain;
}
bool bxh(vec3 o, vec3 d, vec3 c, vec3 b, inout float t, out vec3 n, out vec3 q) {
  vec3 m = 1. / d, k = abs(m) * b;
  vec3 oc = o - c;
  vec3 t1 = -m * oc - k, t2 = -m * oc + k;
  float a = max(max(t1.x, t1.y), t1.z), e = min(min(t2.x, t2.y), t2.z);
  if (a > e || a < 0. || a > t) return false;
  t = a;
  n = -sign(d) * step(t1.yzx, t1.xyz) * step(t1.zxy, t1.xyz);
  q = oc + d * a;
  return true;
}
vec3 tr(vec3 o, vec3 d, float N, float W, out float T) {
  T = 40.;
  vec3 col = vec3(0);
  float bw = W / N;
  float g = 0.;
  for (int i = 0; i < 32; i++) {
    float f = float(i);
    if (f >= N) break;
    float h = max(sv(f, N), .015) * 1.45;
    float x = (f + .5 - N * .5) * 2. * bw;
    vec3 n, q;
    vec3 c = vec3(x, h * .5, 0.);
    if (bxh(o, d, c, vec3(bw * .74, h * .5, bw * .74), T, n, q)) {
      float y = q.y + h * .5;
      float sg = fract(y * 13.);
      float sl = smoothstep(.06, .14, sg) * smoothstep(.96, .88, sg);
      vec3 k = kc(f / N, y / 1.45);
      float fr = pow(1. - abs(dot(n, d)), 3.);
      vec2 e2 = n.z != 0.   ? vec2(bw * .74 - abs(q.x), 9.)
                : n.x != 0. ? vec2(bw * .74 - abs(q.z), 9.)
                            : vec2(bw * .74 - abs(q.x), bw * .74 - abs(q.z));
      float eg = smoothstep(.012, .0, min(e2.x, e2.y));
      float cor = .55 + .45 * smoothstep(bw * .74, 0., abs(n.z != 0. ? q.x : q.z));
      if (abs(n.y) > .5) {
        col = k * 1.7 + .35;
      } else
        col = k * (.16 + 1.15 * sl * cor) * (n.z != 0. ? 1. : .62) + vec3(1.) * fr * .12;
      col += mix(k, vec3(1.), .4) * eg * .55;
    }
  }
  return col;
}
vec3 fx(vec2 p, vec2 uv) {
  float N = floor(mix(10., 30., uK.x)), W = uAsp * .98;
  vec3 ro = vec3(.55 * sin(uT * .22), .98, 3.35), ta = vec3(0., .52, 0.);
  vec3 w = normalize(ta - ro), u = normalize(cross(w, vec3(0, 1, 0))), v = cross(u, w);
  vec3 rd = normalize(p.x * u + p.y * v + 3.25 * w);
  float t;
  vec3 c = tr(ro, rd, N, W, t);
  vec3 bg = vec3(.006, .007, .014);
  for (int i = 0; i < 8; i++) {
    float f = (float(i) + .5) / 8.;
    float s = sv(floor(f * N), N);
    vec3 q = ro + rd * (-ro.z / rd.z);
    float dx = (q.x - (f * 2. - 1.) * W) / (W * .28);
    bg += kc(f, s) * exp(-dx * dx) * exp(-max(q.y, 0.) * 1.1) * s * .11;
  }
  if (t > 39.) {
    if (rd.y < -.001) {
      float tf = -ro.y / rd.y;
      vec3 q = ro + rd * tf;
      vec3 r = rd;
      r.y = -r.y;
      r = normalize(r + vec3((tn(q.xz * 7.) - .5) * .02, 0., 0.));
      float t2;
      vec3 k = tr(q, r, N, W, t2);
      float fr = .18 + .82 * pow(1. - abs(rd.y), 4.);
      c = bg * .4 + k * fr * uK.y * 1.05 * exp(-(t2 < 39. ? t2 : 0.) * .25);
      for (int i = 0; i < 8; i++) {
        float f = (float(i) + .5) / 8.;
        float s = sv(floor(f * N), N);
        vec2 d = vec2(q.x - (f * 2. - 1.) * W, q.z);
        c += kc(f, .4) * s * .10 / (1. + dot(d, d) * 5.);
      }
    } else
      c = bg;
  }
  return tone(c * 1.45 * (1. + uBeat * .25));
}
`,
);

fxd(
  'synth',
  'Synthwave drive',
  'Party',
  { q: 0.9, ks: [['Speed', 0.5]] },
  `
float mt(float x, float s) {
  return pow(
      tn(vec2(x * 1.7 + s * 9., s)) * .62 + tn(vec2(x * 4.1, s + 4.)) * .26 + tn(vec2(x * 9.7, s + 7.)) * .12,
      1.45);
}
vec3 fx(vec2 p, vec2 uv) {
  float hz = -.12;
  float sp = mix(.6, 3.4, uK.x);
  vec3 A = cx(vec3(1., .16, .58), 0), B = cx(vec3(.12, .80, 1.), 1), S = cx(vec3(1., .78, .18), 2);
  vec3 c;
  vec2 q = p - vec2(0, hz);
  if (q.y > 0.) {
    c = mix(cx(vec3(.42, .05, .42), 0) * .62, vec3(.018, .010, .065), smoothstep(0., .95, q.y));
    vec2 g = p * 26.;
    vec2 id = floor(g);
    vec3 h = h3(id);
    c += vec3(.9, .95, 1.) * smoothstep(.10, .0, length(fract(g) - .2 - .6 * h.xy)) * step(.80, h.z) *
         (.5 + .5 * sin(uT * 3. + h.x * 30.)) * smoothstep(.15, .6, q.y);
    float R = .50 * (1. + uBeat * .05);
    vec2 s = p - vec2(0, hz + .34);
    float d = length(s);
    float y = (s.y + R) / (2. * R);
    float cut = 1.;
    float ln = fract((s.y) * 9.5 - uT * .25);
    float wd = mix(.62, .0, sat(y * 1.55));
    cut = smoothstep(wd - .03, wd + .03, ln);
    vec3 su = mix(A * 1.15, S * 1.25, smoothstep(.12, .92, y));
    float in1 = smoothstep(R + .006, R - .006, d);
    c = mix(c, su, in1 * mix(1., cut, step(y, .66)));
    c += A * exp(-max(d - R, 0.) * 4.2) * .52 * (1. - in1 * .8);
    float cl = fbt(vec2(p.x * 1.3 + uT * .012, q.y * 7.));
    c += A * smoothstep(.52, .85, cl) * smoothstep(.0, .12, q.y) * smoothstep(.55, .12, q.y) * .30;
    for (int i = 0; i < 2; i++) {
      float f = float(i);
      float m = mt(p.x * (.85 + f * .5) + uT * .006 * (1. + f), f + 1.) * (.50 - .17 * f) *
                    smoothstep(.02, .65, abs(p.x) + f * .16) +
                .012;
      float dm = q.y - m;
      if (dm < 0.) {
        float e = .012;
        float sl = (mt((p.x + e) * (.85 + f * .5) + uT * .006 * (1. + f), f + 1.) -
                    mt(p.x * (.85 + f * .5) + uT * .006 * (1. + f), f + 1.)) /
                   e;
        float fa = .5 + .5 * clamp(-sl * .38 * sign(p.x), -1., 1.);
        c = mix(vec3(.030, .012, .085), A * .42, fa * sat(q.y / max(m, .01)) * .62) * (1. - .35 * f);
        float gx = abs(fract(p.x * 12. + q.y * 5.) - .5), gy = abs(fract(q.y * 20. - p.x * 3.) - .5);
        c += B * (smoothstep(.46, .5, gx) + smoothstep(.45, .5, gy)) * .10;
      }
      c += mix(A, B, .6) * exp(-abs(dm) * 170.) * .85;
    }
  } else {
    float z = .34 / (-q.y + .006);
    vec2 g = vec2(p.x * z, z * 1.02 + uT * sp);
    float aa = fwidth(g.y) * .5 + .002;
    vec2 l = abs(fract(g * 1.25 + .5) - .5) / 1.25;
    float wx = .012 + z * .0042, wy = .018 + z * z * .0024;
    float gx = exp(-pow(l.x / wx, 2.)) + .30 * exp(-l.x / (wx * 4.)),
          gy = (exp(-pow(l.y / wy, 2.)) + .30 * exp(-l.y / (wy * 4.)));
    float fd = exp(-z * .085);
    vec3 ln = mix(A, B, .62 + .38 * sin(g.y * .3));
    c = mix(vec3(.018, .006, .055), A * .30, exp(-z * -.0) * sat(z * .045)) +
        ln * (gx + gy) * fd * (1.15 + uBeat * .8);
    float R = .50;
    vec2 s = vec2(p.x + (tn(vec2(p.x * 9., z * 3. + uT * sp * 2.)) - .5) * .05 * -q.y * 6., -q.y * 1.35);
    float dd = length(vec2(s.x, s.y - .30));
    c += mix(A, S, .35) * smoothstep(R, .0, dd) * .40 * (1. - sat(-q.y * 1.05));
  }
  c += A * exp(-abs(q.y) * 24.) * .55 + vec3(1., .7, .85) * exp(-abs(q.y) * 110.) * .35;
  return tone(c * 1.32);
}
`,
);

fxd(
  'code',
  'Code rain',
  'Party',
  { flow: 1, q: 1, ks: [['Letter size', 0.4]] },
  `
float gly(vec2 f, float id, float lod) {
  f = clamp(f, vec2(.03), vec2(.97));
  vec2 c = vec2(mod(id, 8.), floor(id / 8.));
  return textureLod(uAt, (c + vec2(f.x, 1. - f.y)) / 8., lod).r;
}
vec3 fx(vec2 p, vec2 uv) {
  vec3 A = cx(vec3(.10, 1., .36), 0), H = cx(vec3(.80, 1., .90), 2);
  vec3 c = A * .010;
  for (int L = 0; L < 3; L++) {
    float l = float(L);
    float s = mix(30., 9., uK.x) * (1.9 - l * .52);
    vec2 g = vec2(p.x * s * 1.15 + l * 7.3, p.y * s);
    float x = floor(g.x);
    vec2 f = fract(g);
    float lod = max(0., log2(64. * s * uScale * 2. / uR.y * .8));
    for (int k = 0; k < 2; k++) {
      vec3 h = h3(vec3(x, l, float(k)));
      float len = mix(9., 30., h.y);
      float sp = mix(3.5, 11., h.x) * (1. + l * .22);
      float per = (2. * s / uScale + len) * (1.05 + h.z * .5);
      float hd = s / uScale - mod(uT * sp + h.z * per * 3., per);
      float cy = floor(g.y), d = cy - floor(hd);
      if (d < 0. || d > len) continue;
      float ch = floor(h1(vec3(x, cy, l + floor(uT * (1. + 3. * h1(vec2(x, cy))) * .6))) * 56.);
      float m = gly(f, ch, lod);
      float fd = pow(1. - d / len, 1.5);
      float head = step(d, .5);
      vec3 k2 = mix(A * fd, H * 1.9, head);
      float gl = exp(-dot(f - .5, f - .5) * 5.) * .22;
      c += (k2 * m * 1.35 + k2 * gl * (.35 + head * 1.1)) * mix(.26, 1., l * .5) * (1. + uBeat * .7 * fd);
    }
  }
  return tone(c * 1.35);
}
`,
);

fxd(
  'portal2',
  'Spark portal',
  'Party',
  {
    q: 1,
    np: 8400,
    ks: [['Size', 0.55]],
    pts: `
void main() {
  float i = float(gl_VertexID);
  const float TR = 7.;
  float tr = mod(i, TR), k = floor(i / TR);
  vec3 a = h3(vec3(k, 2., 4.)), b = h3(vec3(k, 7., 1.));
  float R = mix(.35, .92, uK.x) * (1. + .02 * sin(uT * 2.));
  float life = .35 + .75 * a.x * a.x;
  float T = uT / life + a.y;
  float cy = floor(T), ag = fract(T) * life - tr * .011;
  vec3 c = h3(vec3(k, cy, 9.));
  float t0 = uT - fract(T) * life;
  float an = c.x * TAU;
  float ty = step(.72, b.x);
  an = mix(an, (-t0 * 3.4 + floor(b.y * 5.) * TAU / 5. + c.y * .5), ty);
  vec2 u = vec2(cos(an), sin(an)), tg = vec2(u.y, -u.x);
  float w = (1. + .05 * sin(an * 3. + uT * 3.)) * R;
  float V = mix(.35, 1.75, c.z * c.z) * (1. + uBeat * .8);
  ag = max(ag, 0.);
  vec2 q =
      u * w * (1. + (b.z - .5) * .05) + (tg * V * .85 + u * V * (c.y * .55 - .03)) * ag * (1. - .35 * ag);
  q.y -= .75 * ag * ag;
  float l = 1. - ag / life;
  float br = pow(sat(l), 1.4) * pow(1. - tr / TR, 1.3) * (.5 + .7 * c.y);
  br *= .65 + .35 * fract(sin(k * 3.1 + floor(uT * 30.)) * 91.7);
  vec3 h = uPal < .5 ? mix(vec3(1., .20, .02), vec3(1., .60, .16), l)
                     : mix(uC1, uC2, l) * (1. - uRain) + hsv(an / TAU) * uRain;
  h = mix(h, vec3(1., .93, .78), pow(sat(l), 6.));
  q *= uScale;
  gl_Position = vec4(q.x / uAsp, q.y, 0., 1.);
  float s = (.0042 + .0050 * c.z) * uScale;
  gl_PointSize = max(2., s * 2.4 * uR.y);
  vC = vec4(h * br * 1.15, 1.);
  vA = vec4(0);
  vS = 0.;
}
`,
    dot: `
void main() {
  vec2 q = gl_PointCoord * 2. - 1.;
  float r = dot(q, q);
  if (r > 1.) discard;
  oC = vec4(vC.rgb * exp(-r * 4.2) + vec3(1., .9, .7) * lum3(vC.rgb) * exp(-r * 20.) * .8, 1.);
}
`,
  },
  `
vec3 fx(vec2 p, vec2 uv) {
  float R = mix(.35, .92, uK.x) * (1. + .02 * sin(uT * 2.));
  float a = atan(p.y, p.x), r = length(p);
  vec2 u = p / max(r, 1e-3);
  float w = R * (1. + .05 * sin(a * 3. + uT * 3.));
  float n = fb3(vec3(rot(uT * 2.4) * u * 2.4, r * 3. - uT * 1.2));
  float d = r - w + (n - .5) * .10;
  vec3 O = cx(vec3(1., .36, .05), 0), Y = cx(vec3(1., .72, .28), 1);
  vec3 c = O * exp(-abs(d) * 13.) * .85 * (.5 + n) + Y * exp(-abs(d) * 62.) * 1.9 * (.35 + 1.3 * n) +
           vec3(1., .95, .85) * exp(-abs(d) * 170.) * .9;
  c += O * exp(-max(d, 0.) * 3.4) * .16;
  float in1 = smoothstep(.0, -.10, d);
  float sw = fb3(vec3(rot(-uT * .9 - 1.6 * log(r + .15)) * p * 2.6, uT * .25));
  c += in1 * (O * pow(sw, 3.2) * 1.15 * smoothstep(0., w, r));
  return tone(c * 1.25);
}
`,
);

fxd(
  'arcs',
  'Electric arcs',
  'Party',
  { flow: 1, q: 0.85, ks: [['How wild', 0.5]] },
  `
float bolt(vec2 p, vec2 a, vec2 b, float s, out float al) {
  vec2 d = b - a;
  float L = length(d);
  d /= L;
  vec2 q = p - a;
  float x = dot(q, d), y = dot(q, vec2(-d.y, d.x));
  al = clamp(x / L, 0., 1.);
  float en = sin(al * PI);
  en = pow(en, .55);
  float t = uT * 2.2 + s * 3.;
  float k = floor(uT * 9. + s);
  float n = 0., am = .30 * (.35 + uK.x * 1.3), f = 1.7;
  for (int i = 0; i < 6; i++) {
    n += (tn(vec2(x * f + s * 7. + k * 3.1 * step(1., float(i)), t * (.6 + float(i) * .5) + s * 13.)) - .5) *
         am;
    am *= .56;
    f *= 2.05;
  }
  float o = max(max(-x, x - L), 0.);
  return length(vec2(y - n * en * min(L, 1.6), o));
}
vec3 fx(vec2 p, vec2 uv) {
  float W = uAsp / uScale, Y = 1. / uScale;
  vec3 B = cx(vec3(.22, .45, 1.), 0), V = cx(vec3(.55, .28, 1.), 1);
  vec3 c = vec3(.004, .005, .012);
  c += V * .05 * fbt(p * 1.5 + uT * .1) * (1. + .5 * sin(uT * 7.));
  for (int i = 0; i < 6; i++) {
    float f = float(i);
    float k = floor(uT * (.9 + f * .17) + f * 3.7);
    float ph = fract(uT * (.9 + f * .17) + f * 3.7);
    vec3 h = h3(vec3(k, f, 2.)), g = h3(vec3(k, f, 6.));
    vec2 a, b;
    if (h.z < .5) {
      a = vec2(-W * 1.02, (h.x * 2. - 1.) * Y * .9);
      b = vec2(W * 1.02, (h.y * 2. - 1.) * Y * .9);
    } else {
      a = vec2((h.x * 2. - 1.) * W * .9, Y * 1.02);
      b = vec2((h.y * 2. - 1.) * W * .9, -Y * 1.02);
    }
    float al, al2;
    float d = bolt(p, a, b, f * 5. + k, al);
    float fl = (.45 + .55 * h1(vec2(floor(uT * 26.), f))) * smoothstep(0., .05, ph) * smoothstep(1., .55, ph);
    float th = .0028 + .0016 * g.x;
    vec3 co = mix(B, V, g.y);
    c += (vec3(.92, .95, 1.) * th / (d + .0012) * .46 + co * (.013 / (d + .010) * .55 + exp(-d * 7.) * .20)) *
         fl * (1. + uBeat);
    if (g.z > .35) {
      float m = .25 + .5 * g.x;
      vec2 s = mix(a, b, m);
      vec2 e = s + rot((g.y - .5) * 2.6) * (b - a) * .42;
      float d2 = bolt(p, s, e, f * 9. + k + 2., al2);
      c += (vec3(.9, .94, 1.) * .0016 / (d2 + .0012) * .40 + co * .0075 / (d2 + .010) * .6) * fl *
           (1. - al2 * .7);
    }
    c += mix(co, vec3(1), .5) * fl * (.010 / (dot(p - a, p - a) + .004) + .010 / (dot(p - b, p - b) + .004)) *
         .35;
  }
  return tone(c * 1.35);
}
`,
);

fxd(
  'spots',
  'Concert lights',
  'Party',
  {
    flow: 1,
    q: 0.6,
    ks: [
      ['Haze', 0.6],
      ['Speed', 0.45],
    ],
  },
  `
vec3 fx(vec2 p, vec2 uv) {
  float W = uAsp / uScale, Y = 1. / uScale;
  vec3 c = vec3(.004, .004, .010);
  float t = uT * mix(.35, 1.5, uK.y);
  float hz = .35 + 1.15 * fbt(p * 1.7 + vec2(uT * .09, -uT * .04));
  float h2 = .5 + .9 * tn(p * 5. + vec2(uT * .2, uT * .1));
  for (int i = 0; i < 8; i++) {
    float f = float(i);
    float top = step(f, 4.5);
    float n = top > .5 ? 5. : 3.;
    float j = top > .5 ? f : f - 5.;
    vec2 o = vec2(((j + .5) / n * 2. - 1.) * W * .92, top > .5 ? Y * 1.03 : -Y * 1.03);
    float dir = top > .5 ? -1. : 1.;
    float a = sin(t * (.7 + .11 * f) + f * 1.9) * .62 + sin(t * .31 + f) * .22;
    vec2 d = vec2(sin(a), cos(a) * dir);
    vec2 v = p - o;
    float z = dot(v, d);
    float x = abs(v.x * d.y - v.y * d.x);
    if (z < -.05) continue;
    float w = .020 + z * .115;
    float e = x / w;
    float cone = smoothstep(1., .55, e) * .65 + exp(-e * e * 3.5) * .75;
    float go = .72 + .28 * step(.45, fract(atan(v.x * d.y - v.y * d.x, z) * 46. + t));
    float at = 1. / (1. + z * z * .55) * (.30 + .030 / (w));
    vec3 k =
        uPal < .5 ? mix(hsv(fract(f * .173 + floor(t * .22) * .31)), vec3(1.), .12) : pal3(f * .21 + t * .03);
    c += k * cone * at * go * hz * h2 * uK.x * 1.15 * (1. + uBeat * .8);
    float l = length(v);
    c += (k * .5 + .5) * (.0022 / (l * l + .0012) + .012 / (l + .05) * .5) * smoothstep(.9, .0, l) *
         (.6 + .4 * max(d.y * -dir, 0.));
    c += k * exp(-pow(v.y / .010, 2.)) * exp(-abs(v.x) * 3.4) * .30;
  }
  return tone(c * 1.45);
}
`,
);

fxd(
  'ice',
  'Frozen lake',
  'Nature',
  { flow: 1, q: 0.65, ks: [['Cracks', 0.6]] },
  `
vec2 vor(vec2 p) {
  vec2 i = floor(p), f = p - i;
  vec2 mr, mg;
  float m = 9.;
  for (int y = -1; y <= 1; y++)
    for (int x = -1; x <= 1; x++) {
      vec2 g = vec2(x, y);
      vec2 r = g + h3(i + g).xy * .9 + .05 - f;
      float d = dot(r, r);
      if (d < m) {
        m = d;
        mr = r;
        mg = g;
      }
    }
  m = 9.;
  for (int y = -1; y <= 1; y++)
    for (int x = -1; x <= 1; x++) {
      vec2 g = mg + vec2(x, y);
      vec2 r = g + h3(i + g).xy * .9 + .05 - f;
      vec2 df = r - mr;
      if (dot(df, df) > 1e-4) m = min(m, dot(.5 * (mr + r), normalize(df)));
    }
  return vec2(m, h1(i + mg));
}
vec3 fx(vec2 p, vec2 uv) {
  vec2 q = p * 1.15 + vec2(uT * .018, uT * .008);
  vec2 vw = vec2(.22 * sin(uT * .13) + p.x * .14, -.42 + p.y * .12);
  vec2 wb = vec2(fbt(q * 2.1), fbt(q * 2.1 + 7.)) - .5;
  vec3 dp = cx(vec3(.0, .085, .19), 0), md = cx(vec3(.02, .36, .52), 1);
  float n = fbt(q * 1.1);
  vec3 c = mix(dp, md, smoothstep(.30, .75, n) * .75);
  c += cx(vec3(.10, .55, .62), 1) * pow(n, 3.) * .55;
  float sh = 0., cr = 0.;
  float amt = mix(.3, 1., uK.x);
  for (int i = 0; i < 9; i++) {
    float z = (float(i) + .5) / 9.;
    vec2 u = q + vw * z * .55 + wb * .30;
    float d = vor(u * 1.12 + 3.).x;
    float w = mix(.010, .034, z) * (1. + .9 * tn(u * 9.));
    float s = smoothstep(w, 0., d) * (1. - z * .82);
    sh += s * (.35 + 1.1 * tn(u * 13. + z * 4.)) * .155;
    if (i < 4) {
      float d2 = vor(u * 2.7 + 11.).x;
      float g = smoothstep(.45, .62, fbt(u * 1.2 + 4.));
      sh += smoothstep(.022, 0., d2) * g * (1. - z) * .17 * (.4 + tn(u * 20.));
    }
  }
  float d0 = vor((q + wb * .30) * 1.12 + 3.).x;
  cr = smoothstep(.014, .002, d0);
  float d1 = vor((q + wb * .30) * 2.7 + 11.).x;
  cr = max(cr, smoothstep(.014, .002, d1) * smoothstep(.45, .62, fbt((q + wb * .3) * 1.2 + 4.)) * .7);
  c += cx(vec3(.72, .93, 1.), 2) * (sh * amt * 1.0 + cr * amt * .55);
  for (int i = 0; i < 5; i++) {
    float z = float(i) / 5.;
    vec2 u = (q + vw * z * .42) * 3.4 + 17.;
    vec2 id = floor(u), f = fract(u);
    vec3 h = h3(id);
    if (h.z < .66) continue;
    float r = .12 + .24 * h.x * (1. - z * .45);
    vec2 o = .32 + .36 * h.xy;
    float d = length((f - o) * vec2(1., 1.25)) + (tn(u * 5.) - .5) * .05;
    float b = smoothstep(r, r - .05, d);
    float ri = smoothstep(r - .08, r - .01, d) * b;
    c = mix(c, mix(vec3(.62, .84, .92), vec3(.92, .98, 1.), ri) * (.95 - z * .55),
            b * (.42 + .35 * ri) * (1. - z * .6));
  }
  float e = .01;
  vec2 g = vec2(tn((q + vec2(e, 0)) * 5.) - tn(q * 5.), tn((q + vec2(0, e)) * 5.) - tn(q * 5.)) / e * .016;
  vec3 nn = normalize(vec3(-g, 1.));
  vec3 r = reflect(normalize(vec3(p * .35, -1.)), nn);
  float sp = pow(max(dot(r, normalize(vec3(.35 * sin(uT * .2), .55, .8))), 0.), 48.);
  c += vec3(1., .97, .9) * sp * .40;
  c += vec3(.35, .5, .6) * smoothstep(.55, .8, fbt(q * 3.4 + 20.)) * .12;
  return tone(c * 1.38);
}
`,
);

fxd(
  'stained',
  'Stained glass',
  'Party',
  { flow: 1, q: 0.9, ks: [['Glass size', 0.5]] },
  `
vec4 vr(vec2 p) {
  vec2 i = floor(p), f = p - i;
  vec2 mr, mg;
  float m = 9.;
  for (int y = -1; y <= 1; y++)
    for (int x = -1; x <= 1; x++) {
      vec2 g = vec2(x, y);
      vec2 r = g + .12 + .76 * h3(i + g).xy - f;
      float d = dot(r, r);
      if (d < m) {
        m = d;
        mr = r;
        mg = g;
      }
    }
  m = 9.;
  vec2 nn = vec2(0);
  for (int y = -2; y <= 2; y++)
    for (int x = -2; x <= 2; x++) {
      vec2 g = mg + vec2(x, y);
      vec2 r = g + .12 + .76 * h3(i + g).xy - f;
      vec2 df = r - mr;
      if (dot(df, df) > 1e-4) {
        float d = dot(.5 * (mr + r), normalize(df));
        if (d < m) {
          m = d;
          nn = normalize(df);
        }
      }
    }
  return vec4(m, nn, h1(i + mg) + floor(h1(i + mg + .0) * 0.));
}
vec3 fx(vec2 p, vec2 uv) {
  float S = mix(5.2, 1.7, uK.x);
  vec4 v = vr(p * S + vec2(3., 1.));
  float lead = .050 + .02 * S * .12;
  vec3 G = uPal < .5 ? mix(hsv(fract(v.w * 3.7 + .55)), vec3(1.), .05) : pal3(v.w * 2.3);
  G = pow(G, vec3(1.35));
  if (uPal < .5 && fract(v.w * 17.) > .93) G = vec3(.98, .88, .62);
  float e = .006;
  vec2 q = p * S;
  float b0 = fbt(q * 2.4 + v.w * 50.), bx = fbt((q + vec2(e * S, 0)) * 2.4 + v.w * 50.),
        by = fbt((q + vec2(0, e * S)) * 2.4 + v.w * 50.);
  vec2 g = vec2(bx - b0, by - b0) / e * .055;
  vec2 sun = vec2(sin(uT * .27) * uAsp * .85, .35 + .45 * cos(uT * .21));
  vec2 rf = p + g * .55;
  float d = length(rf - sun);
  float li = .20 + 1.75 * exp(-d * d * 1.35) + .35 * exp(-d * .9);
  li *= .72 + .55 * fbt(rf * 3.1 + vec2(uT * .05, 0.));
  li *= 1. + uBeat * .5;
  vec3 c = G * li * (.78 + .5 * b0) + vec3(1., .95, .85) * pow(li * .5, 3.) * .16;
  float sd = smoothstep(lead * .7, lead * 3.6, v.x);
  c *= .42 + .58 * sd;
  c += G * G * exp(-d * d * 4.) * .7;
  vec3 n = normalize(vec3(-g * .8, 1.));
  c += vec3(1.) * pow(max(dot(reflect(vec3(0, 0, -1), n), normalize(vec3(-.4, .6, .7))), 0.), 40.) * .14;
  float l = smoothstep(lead, lead * .82, v.x);
  float hp = sqrt(max(1. - pow(v.x / lead, 2.), 0.));
  vec3 ln = normalize(vec3(v.yz * (1. - hp) * 1.4 * (v.x / lead), hp + .15));
  float lm = .055 + .30 * max(dot(ln, normalize(vec3(-.5, .65, .6))), 0.) +
             .35 * pow(max(dot(ln, normalize(vec3(-.35, .5, .8))), 0.), 18.);
  vec3 lc = vec3(.62, .62, .66) * lm * (.75 + .5 * vn(p * 60.));
  c = mix(c, lc, l);
  return tone(c * 1.4);
}
`,
);

/* ---------- Christmas ---------- */
fxd(
  'knit',
  'Christmas sweater',
  'Christmas',
  {
    flow: 1,
    q: 1,
    ks: [
      ['Stitch size', 0.45],
      ['Move', 0.4],
    ],
    is: [48, 64],
    inear: 1,
    img(x, w, h) {
      x.fillStyle = '#000';
      x.fillRect(0, 0, w, h);
      const P = (ox, oy, rows, c) =>
        rows.forEach((r, j) => {
          [...r].forEach((k, i) => {
            if (k !== '.') {
              x.fillStyle = k === 'o' ? '#f00' : k === 'g' ? '#0f0' : c;
              x.fillRect((ox + i) % w, oy + j, 1, 1);
            }
          });
        });
      // red = white yarn, green channel only = green yarn, both = gold yarn
      const deer = [
          '..o.o......',
          '.o.o.o.....',
          '..ooo......',
          '...oo......',
          '.oooo......',
          '.o.oo......',
          '...oooooooo',
          '...oooooooo',
          '...ooooooo.',
          '...o.o.o.o.',
          '...o.o.o.o.',
          '...o.o.o.o.',
        ],
        flake = [
          '.....o.....',
          '...o.o.o...',
          '.o..ooo..o.',
          '..o..o..o..',
          '.o.o.o.o.o.',
          '..ooooooo..',
          '.o.o.o.o.o.',
          '..o..o..o..',
          '.o..ooo..o.',
          '...o.o.o...',
          '.....o.....',
        ],
        tree = [
          '.....g.....',
          '....ggg....',
          '....ggg....',
          '...ggggg...',
          '....ggg....',
          '...ggggg...',
          '..ggggggg..',
          '...ggggg...',
          '..ggggggg..',
          '.ggggggggg.',
          '.....o.....',
          '.....o.....',
        ],
        heart = ['.oo.oo.', 'ooooooo', 'ooooooo', '.ooooo.', '..ooo..', '...o...'];
      for (let i = 0; i < w; i++) {
        if (i % 2) {
          x.fillStyle = '#f00';
          x.fillRect(i, 0, 1, 1);
        }
        x.fillStyle = '#0f0';
        x.fillRect(i, 2, 1, 1);
        const z = [0, 1, 2, 1][i % 4];
        x.fillStyle = '#f00';
        x.fillRect(i, 4 + z, 1, 1);
        x.fillRect(i, 20 + [2, 1, 0, 1][i % 4], 1, 1);
        x.fillStyle = '#ff0';
        x.fillRect(i, 24, 1, 1);
        if (i % 2) {
          x.fillStyle = '#f00';
          x.fillRect(i, 39, 1, 1);
        }
        x.fillStyle = '#0f0';
        x.fillRect(i, 41, 1, 1);
        x.fillStyle = '#f00';
        x.fillRect(i, 57 + [0, 1, 2, 1][i % 4], 1, 1);
      }
      for (let k = 0; k < 4; k++) P(k * 12, 8, k % 2 ? tree : deer, '#f00');
      for (let k = 0; k < 4; k++) P(k * 12, 26, flake, '#f00');
      for (let k = 0; k < 6; k++) P(k * 8, 45, k % 2 ? heart : heart, '#f00');
    },
  },
  `
float leg(vec2 q, float s, out float al, out float ac) {
  q = rot(s * .50) * q;
  ac = q.x / .265;
  al = q.y / .66;
  float d = ac * ac + al * al * al * al;
  return sqrt(max(1. - d, 0.));
}
vec3 fx(vec2 p, vec2 uv) {
  float S = mix(34., 9., uK.x);
  vec2 g = vec2(p.x * S, p.y * S * 1.12);
  float best = -1., ba = 0., bc = 0., sd = 1.;
  vec2 bid = vec2(0);
  for (int j = -1; j <= 1; j++) {
    float row = floor(g.y) + float(j);
    float x = g.x;
    float col = floor(x);
    for (int k = 0; k < 2; k++) {
      float s = k == 0 ? 1. : -1.;
      vec2 q = vec2(fract(x) - .5 + s * .235, g.y - row - .5);
      float al, ac;
      float h = leg(q, s, al, ac);
      float z = h - .30 * al;
      if (h > 0. && z > best) {
        best = z;
        ba = al;
        bc = ac;
        sd = s;
        bid = vec2(col, row);
      }
    }
  }
  vec3 R = cx(vec3(.66, .022, .035), 0), Wh = cx(vec3(.93, .90, .83), 2), G = cx(vec3(.03, .36, .12), 1),
       Go = cx(vec3(.92, .62, .16), 2);
  vec2 sc = bid;
  float mv = uT * uK.y * 2.2;
  float band = floor(mod(bid.y, 64.) / 21.);
  sc.x += floor(mv * (mod(band, 2.) < .5 ? 1. : -1.));
  vec4 im = texelFetch(uIm, ivec2(mod(sc.x, 48.), mod(sc.y, 64.)), 0);
  vec3 al3 = im.r > .5 ? (im.g > .5 ? Go : Wh) : im.g > .5 ? G : R;
  vec3 c = al3 * .018;
  if (best > -1.) {
    float tw = sin((ba * 7. + bc * 2.6 * sd) * 3.1 + h1(bid) * 6.);
    float fz = vn(vec2(g.x * 19., g.y * 19.));
    float h = sqrt(max(1. - bc * bc, 0.));
    vec3 n =
        normalize(vec3(bc * .85 * cos(.5 * sd) + tw * .16, -bc * .4 * sd + ba * .35 + tw * .10, h + .12));
    vec3 L = normalize(vec3(-.5 + .35 * sin(uT * .35), .62, .62));
    float df = max(dot(n, L), 0.);
    float ao = smoothstep(-.42, .72, best);
    float gr = h1(bid + .5) * .14 + .90;
    c = al3 * (.12 + 1.02 * df) * ao * gr * (.80 + .17 * tw + .22 * fz) + al3 * pow(1. - h, 2.) * .16 * ao;
    c += vec3(1.) * pow(max(dot(n, normalize(L + vec3(0, 0, 1))), 0.), 12.) * .035;
  }
  float fl = .80 + .26 * fbt(p * 1.1 + uT * .03);
  return tone(c * 1.65 * fl * (1. + uBeat * .15));
}
`,
);

fxd(
  'cane',
  'Candy canes',
  'Christmas',
  { q: 0.9, ks: [['Size', 0.45]] },
  `
vec3 fx(vec2 p, vec2 uv) {
  float N = mix(9., 2.2, uK.x);
  float x = p.x * N * .62;
  float id = floor(x);
  float f = (fract(x) - .5) * 2.;
  float w = .93;
  vec3 c = cx(vec3(.05, .0, .008), 0) * .5;
  float dir = mod(id, 2.) < .5 ? 1. : -1.;
  if (abs(f) < w) {
    float s = f / w;
    float th = asin(s);
    vec3 n = vec3(s, 0., cos(th));
    float u = (p.y * N * .62 * 1.35 * dir + th * .62 + uT * .35) * .5;
    float k = fract(u);
    float bump = 0.;
    float aa = .012 * N * .4;
    float red = smoothstep(.0, aa, k) * smoothstep(.40 + aa, .40, k);
    float thn = smoothstep(.52, .52 + aa, k) * smoothstep(.565 + aa, .565, k) +
                smoothstep(.83, .83 + aa, k) * smoothstep(.875 + aa, .875, k);
    float gb = 0.;
    vec3 al = mix(vec3(.96, .95, .93), cx(vec3(.80, .012, .035), 0), max(red, thn));
    if (uPal < .5 && mod(id, 3.) > 1.5)
      al = mix(vec3(.96, .95, .93), mix(vec3(.80, .012, .035), vec3(.01, .45, .13), step(.5, k)),
               max(red, thn));
    else if (uPal > .5)
      al = mix(uC3 * .3 + .7, mix(uC1, uC2, step(.5, k)), max(red, thn));
    float gv = cos(k * TAU * 2.) * .05;
    n = normalize(n + vec3(gv * .4, gv * dir, 0.));
    vec3 L = normalize(vec3(-.5, .6, .75));
    float df = max(dot(n, L), 0.);
    vec3 r = reflect(vec3(0, 0, -1), n);
    float ss = .18 * (1. - df);
    c = al * (.16 + .92 * df) + al * al * ss;
    float y = p.y * 1.3;
    float bx1 =
        smoothstep(.055, .03, abs(r.x + .66)) * (.55 + .45 * smoothstep(.2, .8, abs(sin(y * 2.2 + id))));
    float bx2 = smoothstep(.035, .015, abs(r.x - .80)) * .4;
    c += vec3(1.) * (bx1 * .62 + bx2 * .5);
    c += vec3(1.) * pow(max(dot(r, L), 0.), 50.) * .6;
    float fr = pow(1. - n.z, 3.);
    c += fr * .12;
    c *= .55 + .45 * smoothstep(1., .78, abs(s));
  } else
    c *= smoothstep(w, 1.08, abs(f)) * .5;
  return tone(c * 1.32 * (1. + uBeat * .2));
}
`,
);

fxd(
  'tree',
  'Tree of lights',
  'Christmas',
  {
    q: 1,
    np: 7200,
    ks: [['Twinkle', 0.6]],
    pts: `
void main() {
  float i = float(gl_VertexID);
  vec3 a = h3(vec3(i, 3., 1.)), b = h3(vec3(i, 6., 2.));
  float ty = i < 4300. ? 0. : i < 6700. ? 1. : 2.;
  float y, r, an;
  float H = 1.55;
  if (ty < .5) {
    y = 1. - sqrt(a.x);
    float br = .62 + .38 * fract(y * 9.);
    r = (1. - y) * .62 * (.55 + .5 * br) * sqrt(.25 + .75 * a.y);
    an = a.z * TAU;
  } else if (ty < 1.5) {
    float k = (i - 4300.) / 2400.;
    y = 1. - sqrt(1. - k) * 1.;
    y = k;
    r = (1. - y) * .66 + .012;
    an = y * TAU * 9.5 + a.z * .10;
    y += (a.x - .5) * .012;
  } else {
    y = (a.x * 2.6 - .6);
    r = .8 + a.y * 1.6;
    an = a.z * TAU;
  }
  an += uT * .42;
  vec3 q = vec3(cos(an) * r, -.80 + y * H, sin(an) * r);
  if (ty > 1.5) {
    q = vec3((a.x * 2. - 1.) * uAsp * 1.05, 1.1 - mod(a.y * 2.2 + uT * (.05 + .09 * b.x), 2.2), b.y - .5);
    q.x += sin(uT * .5 + b.z * 9.) * .05;
  }
  float pz = 1. / (1. - q.z * .26);
  vec2 s = q.xy * pz;
  s.y += .02;
  float dp = .5 + .5 * q.z / (.7);
  float tw = .45 + .55 * pow(.5 + .5 * sin(uT * (1.5 + 4. * b.x) + b.y * TAU), 2.);
  tw = mix(1., tw, uK.x);
  vec3 c;
  float sz, br;
  if (ty < .5) {
    c = uPal < .5 ? mix(vec3(.02, .30, .10), vec3(.10, .55, .20), b.x) : pal3(b.x * .3) * .5;
    br = (.10 + .42 * dp * dp) * (.5 + .5 * b.z);
    sz = .0042;
  } else if (ty < 1.5) {
    float m = floor(b.z * 5.);
    c = uPal < .5 ? (m < 1.   ? vec3(1., .10, .08)
                     : m < 2. ? vec3(1., .66, .18)
                     : m < 3. ? vec3(.12, .50, 1.)
                     : m < 4. ? vec3(.10, 1., .30)
                              : vec3(1., .25, .75))
                  : pal3(m * .2);
    if (b.y > .62) c = uPal < .5 ? vec3(1., .74, .38) : c;
    br = (.16 + 1.05 * dp * dp) * tw * (1. + uBeat * .8);
    sz = .0085 + .006 * b.x;
  } else {
    c = vec3(.9, .95, 1.);
    br = .55;
    sz = .0036 + .004 * b.x;
  }
  s *= uScale;
  gl_Position = vec4(s.x / uAsp, s.y, 0., 1.);
  gl_PointSize = max(2., sz * 3.4 * pz * uR.y * uScale);
  vC = vec4(c * br, 1.);
  vA = vec4(ty, 0, 0, 0);
  vS = 0.;
}
`,
    dot: `
void main() {
  vec2 q = gl_PointCoord * 2. - 1.;
  float r = dot(q, q);
  if (r > 1.) discard;
  float g = vA.x > .5 && vA.x < 1.5 ? exp(-r * 3.6) * .42 + exp(-r * 20.) * 1.1 : exp(-r * 3.5) * .8;
  oC = vec4(vC.rgb * g + vec3(1.) * lum3(vC.rgb) * exp(-r * 34.) * step(.5, vA.x) * .8, 1.);
}
`,
  },
  `
vec3 fx(vec2 p, vec2 uv) {
  vec3 c = mix(vec3(.010, .020, .050), vec3(.003, .005, .018), uv.y);
  vec2 q = p - vec2(0, .80);
  float r = length(q), a = atan(q.x, q.y);
  float s = .5 + .5 * cos(a * 5.);
  float st = .075 * mix(.42, 1., pow(s, 1.6)) * (1. + .06 * sin(uT * 2.));
  vec3 G = cx(vec3(1., .74, .26), 2);
  float in1 = smoothstep(st, st - .008, r);
  float fc = .65 + .35 * cos(a * 5. + PI * step(0., sin(a * 5.)));
  c += G * (.018 / (r * r * 9. + .03) * .45) * (1. + .3 * sin(uT * 3.) + uBeat);
  c = mix(c, G * (1.05 + .5 * fc) + .18, in1);
  c += G * exp(-abs(q.x) * 60.) * exp(-abs(q.y) * 7.) * .45 +
       G * exp(-abs(q.y) * 60.) * exp(-abs(q.x) * 7.) * .45;
  float fl = p.y + .80;
  vec2 e = vec2(p.x, (p.y + .84) * 3.6);
  c += vec3(.42, .55, .85) * .22 * exp(-dot(e, e) * 1.6);
  c += cx(vec3(1., .55, .25), 1) * .16 * exp(-dot(e, e) * 4.);
  float tk = smoothstep(.040, .034, abs(p.x)) * step(-.90, p.y) * step(p.y, -.76);
  c = mix(c, vec3(.10, .05, .025), tk * .9);
  return c;
}
`,
);

fxd(
  'santa',
  'Santa over the moon',
  'Christmas',
  {
    q: 1,
    ks: [['Snow', 0.6]],
    is: [1024, 256],
    img(x, w, h) {
      x.clearRect(0, 0, w, h);
      x.fillStyle = '#fff';
      x.strokeStyle = '#fff';
      x.lineCap = 'round';
      x.lineJoin = 'round';
      const deer = (X, Y, s, ph) => {
        x.save();
        x.translate(X, Y);
        x.scale(s, s);
        x.beginPath();
        x.ellipse(0, 0, 31, 13, -0.06, 0, 7);
        x.fill();
        x.beginPath();
        x.ellipse(-22, 2, 15, 14, 0, 0, 7);
        x.fill();
        x.beginPath();
        x.moveTo(16, -8);
        x.quadraticCurveTo(32, -16, 38, -37);
        x.lineTo(50, -33);
        x.quadraticCurveTo(46, -8, 28, 8);
        x.fill();
        x.beginPath();
        x.ellipse(51, -38, 13, 6.5, 0.35, 0, 7);
        x.fill();
        x.beginPath();
        x.ellipse(38, -45, 3, 7, -0.9, 0, 7);
        x.fill();
        x.lineWidth = 3.2;
        const an = dx => {
          x.beginPath();
          x.moveTo(44 + dx, -43);
          x.quadraticCurveTo(38 + dx, -58, 46 + dx, -72);
          x.moveTo(41.5 + dx, -56);
          x.lineTo(33 + dx, -65);
          x.moveTo(42 + dx, -62);
          x.lineTo(52 + dx, -68);
          x.stroke();
        };
        an(0);
        an(5);
        x.lineWidth = 5.5;
        const lg = (a, b, c, d, e, f) => {
          x.beginPath();
          x.moveTo(a, b);
          x.lineTo(c, d);
          x.lineTo(e, f);
          x.stroke();
        };
        if (ph) {
          lg(20, 6, 40, 16, 52, 8);
          lg(16, 8, 32, 24, 46, 20);
          lg(-24, 8, -38, 22, -52, 30);
          lg(-18, 8, -28, 28, -42, 38);
        } else {
          lg(20, 6, 36, 22, 28, 36);
          lg(14, 8, 26, 28, 14, 38);
          lg(-24, 8, -30, 26, -18, 36);
          lg(-18, 8, -20, 28, -6, 34);
        }
        x.beginPath();
        x.ellipse(-35, -6, 6, 3.5, 0.7, 0, 7);
        x.fill();
        x.restore();
      };
      for (let i = 0; i < 4; i++) deer(430 + i * 150, 118 - i * 13 + (i % 2) * 5, 1, i % 2);
      x.lineWidth = 2.4;
      x.beginPath();
      x.moveTo(212, 112);
      for (let i = 0; i < 4; i++) x.lineTo(405 + i * 150, 108 - i * 13);
      x.stroke();
      x.beginPath();
      x.moveTo(222, 96);
      x.quadraticCurveTo(380, 74, 870, 58);
      x.stroke();
      x.beginPath();
      x.moveTo(64, 96);
      x.quadraticCurveTo(58, 150, 92, 158);
      x.lineTo(196, 158);
      x.quadraticCurveTo(232, 152, 226, 112);
      x.quadraticCurveTo(212, 132, 190, 128);
      x.lineTo(150, 126);
      x.quadraticCurveTo(122, 126, 112, 88);
      x.quadraticCurveTo(98, 70, 64, 78);
      x.fill();
      x.lineWidth = 6;
      x.beginPath();
      x.moveTo(62, 184);
      x.lineTo(212, 184);
      x.quadraticCurveTo(256, 182, 248, 146);
      x.stroke();
      x.lineWidth = 5;
      [88, 132, 180].forEach(k => {
        x.beginPath();
        x.moveTo(k, 156);
        x.lineTo(k - 4, 184);
        x.stroke();
      });
      x.beginPath();
      x.ellipse(164, 104, 27, 31, 0, 0, 7);
      x.fill();
      x.beginPath();
      x.arc(170, 64, 15, 0, 7);
      x.fill();
      x.beginPath();
      x.moveTo(155, 60);
      x.quadraticCurveTo(160, 36, 140, 30);
      x.quadraticCurveTo(178, 24, 186, 58);
      x.fill();
      x.beginPath();
      x.arc(139, 32, 6.5, 0, 7);
      x.fill();
      x.lineWidth = 11;
      x.beginPath();
      x.moveTo(176, 92);
      x.lineTo(206, 98);
      x.lineTo(222, 90);
      x.stroke();
      x.beginPath();
      x.ellipse(94, 74, 36, 42, -0.15, 0, 7);
      x.fill();
      x.beginPath();
      x.ellipse(100, 34, 12, 9, -0.3, 0, 7);
      x.fill();
    },
  },
  `
float sil(vec2 q) {
  return q.x < 0. || q.x > 1. || q.y < 0. || q.y > 1. ? 0. : texture(uIm, q).a;
}
float hill(float x, float s) {
  return tn(vec2(x * .9 + s * 5., s)) * .34 + tn(vec2(x * 2.3, s * 3.)) * .09;
}
vec3 fx(vec2 p, vec2 uv) {
  float W = uAsp / uScale, Y = 1. / uScale;
  vec3 c = mix(vec3(.055, .10, .27), vec3(.010, .018, .075), smoothstep(-.5, .9, p.y));
  vec2 g = p * 21.;
  vec2 id = floor(g);
  vec3 h = h3(id);
  c += vec3(.9, .95, 1.) * smoothstep(.10, .0, length(fract(g) - .2 - .6 * h.xy)) * step(.72, h.z) *
       (.55 + .45 * sin(uT * 2. + h.x * 40.));
  vec2 m = p - vec2(min(W * .30, .62), .30);
  float R = .46;
  float d = length(m);
  c += vec3(.55, .66, 1.) * exp(-max(d - R, 0.) * 3.1) * .42;
  if (d < R) {
    float z = sqrt(1. - d * d / (R * R));
    vec2 u = m / R * (1.2 - .25 * z);
    float mr = fbt(u * 1.7 + 3.);
    float cr = 0.;
    for (int i = 0; i < 2; i++) {
      vec2 k = u * (5. + float(i) * 6.);
      vec2 j = floor(k);
      vec3 e = h3(j + float(i) * 9.);
      float l = length(fract(k) - .25 - .5 * e.xy) / (.10 + .16 * e.z);
      cr += (smoothstep(1.15, .95, l) * smoothstep(.62, 1., l) - smoothstep(1., .2, l) * .45) * .11;
    }
    vec3 mo =
        vec3(1.02, .98, .88) * (.80 + .28 * smoothstep(.62, .36, mr) - .20 * smoothstep(.48, .66, mr) + cr);
    mo *= .72 + .34 * pow(z, .5);
    c = mix(c, mo, smoothstep(R, R - .008, d));
  }
  float cl = fbt(vec2(p.x * 1.1 + uT * .025, p.y * 3.4));
  float ca = smoothstep(.50, .80, cl) * smoothstep(-.35, .05, p.y) * .62;
  vec3 cc = mix(vec3(.10, .14, .30), vec3(.70, .74, .88), exp(-d * 2.1));
  c = mix(c, cc, ca * smoothstep(R * .55, R * 1.3, d + .25));
  float per = 15.;
  float t = fract(uT / per + .28);
  float x0 = mix(-W - 1.5, W + .3, t);
  float y0 = .24 + .12 * sin(t * 5. + .4) + .25 * (t - .5);
  vec2 q = p - vec2(x0, y0);
  q = rot(.11 * cos(t * 5. + .4) + .10) * q;
  q.y += .018 * sin(q.x * 9. - uT * 6.) * smoothstep(.3, .6, q.x);
  float sl = sil(vec2(q.x / 1.28, q.y / .32 + .5));
  vec3 dk = vec3(.022, .020, .045);
  c = mix(c, dk, sl);
  c += vec3(1., .10, .06) * (exp(-dot(q - vec2(1.160, .136), q - vec2(1.160, .136)) * 9000.) * 1.6 +
                             exp(-length(q - vec2(1.160, .136)) * 26.) * .35);
  for (int i = 0; i < 26; i++) {
    float f = float(i);
    vec3 e = h3(vec3(f, 3., 3.));
    float ag = fract(uT * .42 + e.x);
    vec2 o =
        vec2(.10 - ag * 1.05 * (.4 + .8 * e.y), .02 + (e.z - .5) * .16 - ag * .12 + .02 * sin(f + uT * 3.));
    float l = length(q - o);
    c += mix(vec3(1., .80, .38), vec3(.75, .9, 1.), e.y) * .000060 / (l * l + .00003) * (1. - ag) *
         (.4 + .6 * sin(uT * 9. + f * 7.));
  }
  for (int k = 0; k < 3; k++) {
    float f = float(k);
    float hy = -.98 + hill(p.x, f + 1.) * (1.3 - f * .30) + (2. - f) * .17 - .06;
    if (p.y < hy) {
      float e = .01;
      float sl2 = (hill(p.x + e, f + 1.) - hill(p.x, f + 1.)) / e;
      vec3 sn = mix(vec3(.13, .19, .42), vec3(.55, .66, .95), sat(.55 - sl2 * .75)) * (.42 + .26 * f);
      sn += vec3(.5, .6, .9) * pow(sat(1. - (hy - p.y) * 7.), 3.) * .18;
      sn *= .9 + .2 * vn(p * 90.);
      c = sn;
    }
    float cx1 = floor(p.x * 2.3 * (1.4 - f * .2) + .5 + f * .37);
    float hx = (cx1 - f * .37) / (2.3 * (1.4 - f * .2));
    vec3 e = h3(vec3(cx1, f, 2.));
    float by = -.98 + hill(hx, f + 1.) * (1.3 - f * .30) + (2. - f) * .17 - .06;
    vec2 b = p - vec2(hx + (e.x - .5) * .12, by - .015);
    float s = (.055 + .035 * f) * (.8 + .4 * e.y);
    if (e.z > .52) {
      vec2 u = b / s;
      float bd = max(abs(u.x) - .72, abs(u.y - .42) - .46);
      float rf = max(abs(u.x) * .66 + (u.y - 1.55) * 1., -(u.y - .80));
      if (bd < 0.) c = vec3(.045, .035, .065);
      if (rf < 0.) c = mix(vec3(.50, .60, .86) * .75, vec3(.03, .03, .06), step(u.y, .86));
      float ch = max(abs(u.x - .38) - .09, abs(u.y - 1.35) - .22);
      if (ch < 0. && rf > 0.) c = vec3(.05, .04, .07);
      vec2 wn = abs(vec2(abs(u.x) - .34, u.y - .40)) - vec2(.15, .17);
      float wi = max(wn.x, wn.y);
      float fk = .85 + .15 * sin(uT * 3. + cx1 * 5.);
      if (wi < 0.) c = vec3(1., .66, .24) * 1.15 * fk;
      c += vec3(1., .55, .18) * exp(-max(wi, 0.) * 4.) * .28 * fk * step(-.4, u.y);
    } else if (e.z > .10) {
      vec2 u = b / (s * 1.25);
      float tr = 9.;
      for (int j = 0; j < 3; j++) {
        float yj = .35 + float(j) * .52;
        float w = (.52 - .12 * float(j)) * (1. - (u.y - yj + .28) / .80);
        tr = min(tr, max(abs(u.x) - max(w, 0.), abs(u.y - yj - .12) - .40));
      }
      if (tr < 0.) {
        c = mix(vec3(.012, .035, .045), vec3(.55, .66, .92) * .62,
                smoothstep(.35, .95, fract((u.y + .05) / .52) + .35 * (vn(u * 12.) - .5))) *
            (.6 + .2 * f);
      }
    }
  }
  for (int i = 0; i < 4; i++) {
    float f = float(i);
    float s = 6. + f * 5.;
    vec2 k = p * s + vec2(sin(uT * .4 + f) * .5 + uT * .25, uT * (1.5 + f * .55));
    vec2 j = floor(k);
    vec3 e = h3(j + f * 17.);
    float l = length(fract(k) - .2 - .6 * e.xy);
    c += vec3(.92, .96, 1.) * smoothstep(.115 - .012 * f, .0, l) * step(e.z, uK.x * .75) * (.85 - .12 * f);
  }
  return nat(tone(c * 1.28));
}
`,
);

fxd(
  'gift',
  'Wrapped present',
  'Christmas',
  {
    q: 1,
    ks: [['Pattern size', 0.5]],
    is: [512, 512],
    img(x, w, h) {
      x.fillStyle = '#000';
      x.fillRect(0, 0, w, h);
      const fl = (X, Y, r, a, c) => {
        x.save();
        x.translate(X, Y);
        x.rotate(a);
        x.strokeStyle = c;
        x.lineCap = 'round';
        x.lineWidth = r * 0.11;
        for (let i = 0; i < 6; i++) {
          x.rotate(Math.PI / 3);
          x.beginPath();
          x.moveTo(0, 0);
          x.lineTo(0, r);
          x.moveTo(0, r * 0.45);
          x.lineTo(r * 0.24, r * 0.68);
          x.moveTo(0, r * 0.45);
          x.lineTo(-r * 0.24, r * 0.68);
          x.moveTo(0, r * 0.72);
          x.lineTo(r * 0.17, r * 0.9);
          x.moveTo(0, r * 0.72);
          x.lineTo(-r * 0.17, r * 0.9);
          x.stroke();
        }
        x.restore();
      };
      const all = (X, Y, f) => {
        for (let i = -1; i < 2; i++) for (let j = -1; j < 2; j++) f(X + i * w, Y + j * h);
      };
      [
        [128, 128, 78, 0.1],
        [384, 384, 78, 0.4],
        [384, 110, 46, 0.3],
        [120, 390, 50, 0.7],
      ].forEach(k => all(k[0], k[1], (a, b) => fl(a, b, k[2], k[3], '#f00')));
      let s = 5;
      const rn = () => (s = (s * 16807) % 2147483647) / 2147483647;
      x.fillStyle = '#ff0';
      for (let i = 0; i < 70; i++) {
        const X = rn() * w,
          Y = rn() * h,
          r = 3 + rn() * 5;
        all(X, Y, (a, b) => {
          x.beginPath();
          x.arc(a, b, r, 0, 7);
          x.fill();
        });
      }
    },
  },
  `
float loop(vec2 q, float s, out float u) {
  q.x *= s;
  q = rot(-.34) * q;
  vec2 c = vec2(.215, .0);
  vec2 k = (q - c) / vec2(.235, .118 + .05 * smoothstep(-.02, .4, q.x));
  u = atan(k.y, k.x);
  return length(k);
}
float bow(vec2 p, out vec3 n, out float ao) {
  float h = -1.;
  n = vec3(0, 0, 1);
  ao = 1.;
  for (int i = 0; i < 2; i++) {
    float s = i == 0 ? 1. : -1.;
    vec2 q = p;
    q.x *= s;
    vec2 t = rot(.95) * q;
    float ty = -t.y;
    float w = .055 + .045 * smoothstep(0., .5, ty) + .012 * sin(ty * 16. + uT);
    float dd = abs(t.x + .05 * sin(ty * 7.) * ty) - w;
    float end = ty - (.44 + abs(t.x) * .55);
    if (dd < 0. && ty > 0. && end < 0.) {
      float fo = sin(t.x * 95. + ty * 6.) * .35;
      h = .12;
      n = normalize(vec3((fo + t.x * 4.) * s, .35 * cos(ty * 9.), 1.));
      ao = smoothstep(0., .15, ty) * (.55 + .45 * smoothstep(0., -.02, dd));
    }
  }
  for (int i = 0; i < 2; i++) {
    float s = i == 0 ? 1. : -1.;
    float u;
    float d = loop(p, s, u);
    if (d < 1.) {
      float in1 = smoothstep(.60, .52, d);
      float rr = (d - .55) / .45;
      float fo = sin(u * 13. + d * 3.) * .20;
      vec2 dr = vec2(cos(u), sin(u));
      dr = rot(.34) * dr;
      dr.x *= s;
      if (in1 > .5) {
        h = .18;
        n = normalize(vec3(dr * -.9, .55));
        ao = .20 + .35 * d;
      } else {
        h = .25 + .2 * (1. - rr * rr);
        n = normalize(vec3(dr * (rr * 1.55 - .35) + fo * vec2(-dr.y, dr.x), 1. - .5 * rr * rr));
        ao = .62 + .38 * smoothstep(1., .86, d);
        ao *= smoothstep(.02, .16, length(p));
      }
    }
  }
  vec2 k = abs(p) / vec2(.075, .092);
  float kd = pow(k.x, 3.) + pow(k.y, 3.);
  if (kd < 1.) {
    h = .6;
    n = normalize(vec3(p.x * 9. + .25 * sin(p.y * 80.), p.y * 7., 1.));
    ao = .75 + .25 * (1. - kd);
  }
  return h;
}
vec3 rb(vec3 n, vec3 al, float ao) {
  vec3 L = normalize(vec3(-.45 + .35 * sin(uT * .4), .65, .65));
  float df = max(dot(n, L), 0.);
  vec3 r = reflect(vec3(0, 0, -1), n);
  float an = pow(max(dot(r, L), 0.), 9.);
  return (al * (.14 + .85 * df) + mix(al, vec3(1.), .5) * an * .75 +
          vec3(1.) * pow(max(dot(r, L), 0.), 60.) * .35) *
         ao;
}
vec3 fx(vec2 p, vec2 uv) {
  vec3 P = cx(vec3(.60, .018, .040), 0), I = cx(vec3(.97, .95, .90), 2), G = cx(vec3(1., .70, .24), 1),
       Rb = cx(vec3(1., .72, .26), 1);
  float S = mix(2.4, .7, uK.x);
  vec4 im = texture(uIm, p * S * .5);
  vec2 w = p * 1.3;
  float c1 = fbt(w * 1.1 + 3.);
  float e = .006;
  float cr = 0., cxx = 0., cy = 0.;
  for (int i = 0; i < 3; i++) {
    vec2 o = i == 0 ? vec2(0) : i == 1 ? vec2(e, 0) : vec2(0, e);
    vec2 q = (p + o) * 1.3;
    float v = abs(tn(q * 1.5 + 7.) * 2. - 1.) * .5 + abs(tn(q * 3.3 + 2.) * 2. - 1.) * .22;
    if (i == 0)
      cr = v;
    else if (i == 1)
      cxx = v;
    else
      cy = v;
  }
  vec3 n = normalize(vec3(-(cxx - cr) / e * .085, -(cy - cr) / e * .085, 1.));
  vec3 L = normalize(vec3(-.45 + .35 * sin(uT * .4), .65, .65));
  float df = max(dot(n, L), 0.);
  vec3 r = reflect(vec3(0, 0, -1), n);
  float sp = pow(max(dot(r, L), 0.), 26.);
  vec3 al = mix(P, I, im.r * (1. - im.g));
  float gd = im.g * im.r;
  al = mix(al, G, gd);
  vec3 c = al * (.13 + .95 * df) + vec3(1.) * sp * (.16 + .9 * gd) + al * smoothstep(.3, 1., r.y) * .15;
  float W = .105;
  vec2 o = vec2(0., .0);
  vec2 a = abs(p - o);
  float sh =
      min(smoothstep(W - .01, W + .05, abs(p.x - .022)), smoothstep(W - .01, W + .05, abs(p.y + .022)));
  c *= mix(.35, 1., sh);
  float hb = step(a.y, W), vb = step(a.x, W);
  if (hb + vb > 0.) {
    bool V = vb > .5 && (hb < .5 || a.y > 0.);
    float x = V ? p.x : p.y;
    float y = V ? p.y : p.x;
    float fo = sin(x * 150.) * .05 + sin(y * 5. + x * 20.) * .10;
    vec3 n2 = V ? vec3(x * 3.2 + fo, .10 * sin(y * 4.), 1.) : vec3(.10 * sin(y * 4.), x * 3.2 + fo, 1.);
    float eg = smoothstep(W, W - .012, abs(x));
    c = rb(normalize(n2), Rb * .92, .55 + .45 * eg);
    float wv = .93 + .07 * sin(y * 420.);
    c *= wv;
  }
  vec3 bn;
  float ao;
  float bs = 1.12;
  float hs = bow((p - vec2(.030, -.045)) / bs, bn, ao);
  if (hs > -.5) c *= .42;
  float h = bow(p / bs, bn, ao);
  if (h > -.5) c = rb(bn, Rb, ao);
  float gl = pow(sat(1. - abs(p.x * .8 + p.y - (fract(uT * .13) * 6. - 3.)) * 2.2), 3.);
  c += c * gl * .55;
  return tone(c * 1.55 * (1. + uBeat * .2));
}
`,
);

fxd(
  'bulbs',
  'Christmas lights',
  'Christmas',
  {
    q: 1,
    ks: [
      ['Rows', 0.4],
      ['Blink', 0.6],
    ],
  },
  `
vec3 bc(float i) {
  float m = mod(i, 5.);
  return uPal < .5 ? (m < 1.   ? vec3(1., .06, .04)
                      : m < 2. ? vec3(1., .58, .08)
                      : m < 3. ? vec3(.04, .80, .18)
                      : m < 4. ? vec3(.05, .28, 1.)
                               : vec3(1., .10, .62))
                   : pal3(m * .2);
}
float on(float i, float r) {
  float md = mod(floor(uT / 7.), 3.);
  float a = .5 + .5 * sin(uT * 3.2 - i * 1.25 + r * 2.);
  float b = step(.42, h1(vec3(i, r, floor(uT * 2.4))));
  float c = .5 + .5 * sin(uT * 2.2 + mod(i, 2.) * PI);
  float v = md < .5 ? smoothstep(.15, .75, a) : md < 1.5 ? b : smoothstep(.2, .8, c);
  return mix(1., v, uK.y) * (1. + uBeat * .6);
}
float wy(float x, float r) {
  float s = x * .62 + r * .37;
  float f = fract(s) - .5;
  return .10 * (4. * f * f) - .10 + .006 * sin(uT * 1.1 + x * 3.);
}
vec3 fx(vec2 p, vec2 uv) {
  float N = floor(mix(2., 6.6, uK.x));
  float Y = 1. / uScale;
  float rh = 2. * Y / N;
  vec3 wl = vec3(.050, .052, .064) * (.7 + .5 * fbt(p * 3.)) * (.85 + .3 * vn(p * 70.));
  vec3 c = wl * .35;
  vec3 li = vec3(0), fr = vec3(0);
  float ma = 0.;
  float sp = .165 * mix(1.25, .72, uK.x);
  for (int k = -1; k <= 1; k++) {
    float r = floor((p.y + Y) / rh) + float(k);
    if (r < -0.5 || r > N + .5) continue;
    float ry = -Y + (r + .80) * rh;
    float i0 = floor(p.x / sp + .5);
    for (int j = -3; j <= 3; j++) {
      float i = i0 + float(j);
      float bx1 = i * sp;
      float by = ry + wy(bx1, r);
      vec3 h = h3(vec3(i, r, 1.));
      float tl = (h.x - .5) * .42 + .07 * sin(uT * 1.3 + i);
      vec2 q = p - vec2(bx1, by - .012);
      float o = on(i, r);
      vec3 k3 = bc(i + r * 2.);
      vec2 lc = vec2(sin(tl), -cos(tl)) * .075;
      float d = length(q - lc);
      li += k3 * o * (.0105 / (d * d + .012) + .05 * exp(-d * 3.6));
      vec2 u = rot(tl) * q;
      float t = (-u.y - .030) / .105;
      float w = .034 * sqrt(max(t * (1.12 - t) * 3.4, 0.)) * (1. - .38 * t);
      float bd = abs(u.x) - w;
      if (t > 0. && t < 1.12 && bd < .002) {
        float x = u.x / max(w, .001);
        float nz = sqrt(max(1. - x * x, 0.));
        float a = smoothstep(.002, -.002, bd);
        float hot = exp(-pow(x * 1.5, 2.) - pow((t - .45) * 2.1, 2.));
        vec3 g = k3 * (.10 + .16 * nz) +
                 o * (k3 * (.62 + .75 * nz) + mix(k3, vec3(1., .95, .8), .72) * hot * 1.35);
        g += vec3(1.) * smoothstep(.13, .05, length(vec2(x + .42, (t - .36) * 1.5))) * .55 +
             vec3(1.) * pow(1. - nz, 3.) * .10;
        fr = mix(fr, g, a);
        ma = max(ma, a);
      }
      float so = max(abs(u.x) - .0165, abs(u.y + .020) - .020);
      if (so < 0.) {
        float x = u.x / .0165;
        fr = vec3(.022, .060, .032) * (.5 + 1.2 * sqrt(max(1. - x * x, 0.))) + k3 * o * .05;
        ma = 1.;
      }
    }
    float yy = ry + wy(p.x, r);
    float dw = abs(p.y - yy + .004 * sin(p.x * 120.));
    if (dw < .0085 && ma < .5) {
      float x = dw / .0085;
      fr = vec3(.018, .050, .027) * (.5 + .9 * sqrt(1. - x * x)) * (.8 + .3 * sin(p.x * 240.));
      ma = 1.;
    }
  }
  c += wl * li * 5.2 + li * .045;
  c = mix(c, fr, ma);
  return tone(c * 1.35);
}
`,
);

fxd(
  'orn',
  'Glass ornaments',
  'Christmas',
  { q: 0.9, ks: [['Size', 0.5]] },
  `
vec3 en(vec3 d) {
  vec3 c = mix(vec3(.030, .020, .022), vec3(.10, .085, .075), sat(d.y * .6 + .5));
  float a = atan(d.x, d.z);
  vec2 w = vec2(a + .62, d.y - .42);
  vec2 k = abs(w) - vec2(.26, .24);
  float win = smoothstep(.03, .0, max(k.x, k.y)) * (1. - smoothstep(.018, .008, abs(w.x)) * .9) *
              (1. - smoothstep(.018, .008, abs(w.y)) * .9);
  c += vec3(1., .95, .88) * win * 2.1;
  for (int i = 0; i < 14; i++) {
    float f = float(i);
    vec3 h = h3(vec3(f, 1., 1.));
    vec2 q = vec2(mod(a - h.x * TAU + PI, TAU) - PI, d.y + .1 - h.y * 1.1 + .35);
    float o = .55 + .45 * sin(uT * (1. + h.z * 2.) + f);
    c += mix(hsv(h.z), vec3(1., .7, .3), .45) * exp(-dot(q, q) * 150.) * 1.7 * o;
  }
  c += vec3(1., .42, .12) * smoothstep(.5, .0, length(vec2(a - 1.5, d.y + .45))) * .5 *
       (.8 + .2 * sin(uT * 7.));
  return c;
}
vec3 fx(vec2 p, vec2 uv) {
  float W = uAsp / uScale, Y = 1. / uScale;
  vec3 c = vec3(.012, .020, .018) * (.6 + .7 * fbt(p * 1.5));
  for (int i = 0; i < 16; i++) {
    vec3 h = h3(vec3(float(i), 7., 7.));
    vec2 o = vec2((h.x * 2. - 1.) * W, (h.y * 2. - 1.) * Y);
    float r = .05 + .10 * h.z;
    float d = length(p - o);
    float tw = .5 + .5 * sin(uT * (.6 + h.x) + h.y * 9.);
    c += mix(hsv(h.z * 3.), vec3(1., .62, .25), .55) * smoothstep(r, r - .012, d) * .085 * tw *
         (1. + .8 * smoothstep(r - .03, r - .008, d));
  }
  float S = mix(.12, .34, uK.x);
  float n = ceil(W / S * .95);
  for (int L = 0; L < 2; L++) {
    for (int i = 0; i < 12; i++) {
      float f = float(i);
      if (f >= n) break;
      vec3 h = h3(vec3(f, float(L), 4.));
      float x = ((f + .5 + (h.x - .5) * .35 + .5 * float(L)) / n * 2. - 1.) * W;
      float len = (.25 + 1.15 * h.y) * Y * (L == 0 ? .8 : 1.05);
      float R = S * (.62 + .45 * h.z) * (L == 0 ? .72 : 1.);
      float sw = (.035 + .03 * h.x) * sin(uT * (.8 + .3 * h.y) + f * 2. + float(L));
      vec2 top = vec2(x, Y + .05);
      vec2 dr = vec2(sin(sw), -cos(sw));
      vec2 ce = top + dr * len;
      vec2 q = p - top;
      float al = dot(q, dr), ac = q.x * dr.y - q.y * dr.x;
      if (al < len - R * 1.1) c = mix(c, vec3(.75, .58, .25) * .7, smoothstep(.0035, .0015, abs(ac)));
      vec2 b = rot(-sw) * (p - ce);
      vec3 K = cx(h.z < .28   ? vec3(.80, .015, .04)
                  : h.z < .5  ? vec3(1., .62, .15)
                  : h.z < .72 ? vec3(.02, .42, .16)
                  : h.z < .88 ? vec3(.82, .86, .92)
                              : vec3(.05, .16, .72),
                  int(mod(f, 3.)));
      float dim = L == 0 ? .55 : 1.;
      vec2 cp = vec2(b.x, b.y - R * 1.06);
      vec2 ca = abs(cp) - vec2(R * .15, R * .11);
      if (max(ca.x, ca.y) < 0.) {
        float xx = cp.x / (R * .15);
        c = vec3(1., .72, .30) *
            (.25 + .9 * pow(sqrt(max(1. - xx * xx, 0.)), 2.) * (.7 + .3 * sin(cp.x / R * 70.))) * dim;
      }
      float rg = abs(length(cp - vec2(0, R * .17)) - R * .075);
      if (rg < R * .018 && cp.y > R * .08) c = vec3(.95, .72, .32) * .8 * dim;
      float r2 = dot(b, b) / (R * R);
      if (r2 < 1.) {
        float z = sqrt(1. - r2);
        vec3 nn = vec3(b / R, z);
        vec3 r = reflect(vec3(0, 0, -1), nn);
        vec3 e = en(r);
        float fr = .72 + .28 * pow(1. - z, 4.);
        vec3 g = K * (.10 + .10 * nn.y) + e * mix(K * 1.25, vec3(1.), pow(1. - z, 3.) * .7 + .06) * fr * 1.05;
        float yb = nn.y;
        float ph = atan(nn.x, z) + uT * .10 + f;
        if (h.y > .45) {
          float bn = smoothstep(.20, .18, abs(yb));
          float zz = abs(fract(ph * 2.2) - .5) * .55 - .14;
          float ln = smoothstep(.030, .012, abs(yb - zz)) + smoothstep(.016, .006, abs(abs(yb) - .19));
          vec3 gt = vec3(1., .86, .55) *
                    (.30 +
                     .9 * pow(h1(floor(vec2(ph * 60., yb * 60.))), 4.) *
                         (.6 + .9 * sin(uT * 4. + h1(floor(vec2(ph * 60., yb * 60.)) + 3.) * 40.)) +
                     .45 * nn.y);
          g = mix(g, gt + e * .25, sat(ln) * step(abs(yb), .24));
        }
        float aa = smoothstep(1., .965, r2);
        c = mix(c, g * dim, aa);
      }
    }
  }
  return tone(c * 1.6 * (1. + uBeat * .25));
}
`,
);

fxd(
  'eyes',
  'Eyes in the wall',
  '3D illusions',
  { flow: 1, q: 1, ks: [['How many', 0.35]] },
  `
vec3 fx(vec2 p, vec2 uv) {
  float S = mix(1.05, 3.3, uK.x);
  vec2 g = p * S;
  g.x *= .62;
  g.x += .5 * mod(floor(g.y + .5), 2.);
  vec2 id = floor(g + .5);
  vec2 f = (g - id);
  float wn = smoothstep(.5, .34, abs(f.x)) * smoothstep(.5, .36, abs(f.y));
  f.x /= .62;
  vec3 h = h3(id + 40.);
  float sc = .78 + .34 * h.x;
  f = (f - (h.yz - .5) * vec2(.16, .10)) / sc;
  float pr = 5.5 + 4. * h.y;
  float ph = mod(uT + h.z * pr, pr);
  float op = smoothstep(0., .35, ph) * smoothstep(pr, pr - .35, ph + .9);
  float bl = 1. - smoothstep(.10, .0, abs(fract(uT * (.23 + .1 * h.x) + h.y) - .5) * 2.) * 1.;
  op *= bl;
  float e = .006;
  vec3 sk;
  {
    float n0 = fbm(p * 7.), nx = fbm((p + vec2(e, 0)) * 7.), ny = fbm((p + vec2(0, e)) * 7.);
    vec3 al = cx(vec3(.34, .165, .115), 0) * (.72 + .5 * n0);
    float ry = f.y / .36, rx = f.x / .66;
    float rr = sqrt(rx * rx + ry * ry);
    float bul = exp(-rr * rr * 1.05) * wn;
    vec2 gd = -2. * bul * vec2(rx / .66, ry / .36) * .16;
    float cz = smoothstep(.07, .0, abs(f.y - .30 * (1. - rx * rx * .8) - .03)) * smoothstep(1., .5, abs(rx));
    float cz2 = smoothstep(.045, .0, abs(f.y + .27 * (1. - rx * rx * .8))) * smoothstep(1., .5, abs(rx)) * .6;
    vec3 n = normalize(vec3(-gd - vec2(nx - n0, ny - n0) / e * .022, 1.));
    vec3 L = normalize(vec3(-.45, .65, .7));
    sk = al * (.10 + .95 * max(dot(n, L), 0.));
    sk += vec3(1.) * pow(max(dot(n, normalize(L + vec3(0, 0, 1))), 0.), 26.) * .10;
    sk *= 1. - (.55 * cz + .4 * cz2) * wn;
  }
  vec3 c = sk;
  float x = f.x / .56;
  float up = .235 * (1. - x * x) * op, lo = -.175 * (1. - x * x * .9) * (.25 + .75 * op);
  float lid = min(up - f.y, f.y - lo);
  if (abs(x) < 1. && lid > 0. && op > .03) {
    vec2 lk = vec2(sin(uT * .45 + h.y * 1.2) * .75 + .35 * sin(uT * 1.1), cos(uT * .37 + h.x * 2.) * .5);
    float jt = floor(uT * 1.3 + h.z * 4.);
    lk = mix(lk, (h3(vec3(jt, 3., 2.)).xy * 2. - 1.), .35);
    lk *= vec2(.20, .075);
    vec2 q = f;
    float R = .60;
    float z = sqrt(max(R * R - dot(q, q), 0.));
    vec3 n = vec3(q, z) / R;
    vec2 i = (q - lk) / (.93 + .07 * z / R);
    float r = length(i) / .190;
    float a = atan(i.y, i.x);
    float vs = fbt(vec2(a * 2.2, length(q) * 4.) + h.xy * 9.);
    float vn1 = smoothstep(.035, .0, abs(fbt(q * 6.5 + h.x * 20.) - .5)) * smoothstep(.22, .55, length(q));
    vec3 sc2 = vec3(.92, .89, .86) - vec3(.05, .26, .26) * vn1 * .75 -
               vec3(.02, .14, .15) * smoothstep(.25, .55, length(q));
    vec3 k = sc2 * (.22 + .85 * max(dot(n, normalize(vec3(-.35, .5, .8))), 0.));
    float pu = .36 + .06 * sin(uT * .9 + h.x * 6.) + uBeat * .14;
    vec3 I0 = uPal < .5 ? (h.x < .4   ? vec3(.10, .34, .62)
                           : h.x < .7 ? vec3(.16, .42, .14)
                                      : vec3(.46, .24, .07))
                        : pal3(h.x);
    float fb =
        vn(vec2(a * 21., r * 3.)) * .5 + vn(vec2(a * 48., r * 5. + 4.)) * .35 + .2 * tn(vec2(a * 9., r * 9.));
    vec3 ir = I0 * (.30 + 1.25 * fb) * (.75 + .55 * smoothstep(.95, .45, r));
    ir = mix(ir, vec3(.85, .52, .14) * fb * 1.35, smoothstep(.66, .38, r) * .55 * (uPal < .5 ? 1. : 0.));
    ir *= 1. - .85 * smoothstep(.80, 1., r);
    ir *= .72 + .75 * smoothstep(-.5, .9, -(i.y / .19) * .8 + i.x / .19 * .5);
    k = mix(k, ir, smoothstep(1.02, .95, r));
    k = mix(k, vec3(.004), smoothstep(pu + .03, pu - .02, r));
    vec2 hl = i - vec2(-.062, .075);
    k += vec3(1.) * smoothstep(.040, .028, max(abs(hl.x), abs(hl.y) * 1.2)) * .95 +
         vec3(.8, .9, 1.) * smoothstep(.022, .010, length(i - vec2(.070, -.060))) * .35;
    k *= smoothstep(-.02, .13, up - f.y) * .8 + .2;
    k *= smoothstep(-.01, .05, f.y - lo) * .5 + .5;
    c = mix(c, k, smoothstep(.0, .008, lid));
    c = mix(c, vec3(.62, .30, .27) * .7, smoothstep(.026, .012, lid) * step(f.y, 0.) * .8);
    c = mix(c, vec3(.03, .012, .010), smoothstep(.012, .0, lid) * .7 * step(0., f.y));
  }
  if (abs(x) < 1.08) {
    float dl = f.y - up;
    float ls = step(.0, dl + .01) * smoothstep(.105, .02, dl) *
               smoothstep(.55, .95, sin(x * 64. + dl * x * 110.) * .5 + .5) * smoothstep(1.08, .8, abs(x)) *
               step(.05, op);
    c = mix(c, vec3(.008), ls * .92);
    if (op < .25)
      c = mix(c, vec3(.02, .008, .006),
              smoothstep(.014, .0, abs(f.y - lo)) * step(abs(x), 1.) * (1. - op * 4.) * .9);
  }
  return tone(c * 1.55);
}
`,
);
