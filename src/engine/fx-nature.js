/* =============== effects: nature and space =============== */
fxd(
  'lava',
  'Lava flow',
  'Nature',
  { flow: 1, q: 0.6, ks: [['Heat', 0.5]] },
  `
float edv(vec2 p, float sp, out vec2 cid) {
  vec2 n = floor(p), f = p - n, mr = vec2(0), mg = vec2(0);
  float md = 9.;
  for (int j = -1; j <= 1; j++)
    for (int i = -1; i <= 1; i++) {
      vec2 g = vec2(i, j), o = .5 + .4 * sin(uT * sp + TAU * h3(n + g).xy), r = g + o - f;
      float d = dot(r, r);
      if (d < md) {
        md = d;
        mr = r;
        mg = g;
      }
    }
  cid = n + mg;
  float me = 9.;
  for (int j = -2; j <= 2; j++)
    for (int i = -2; i <= 2; i++) {
      vec2 g = mg + vec2(i, j), o = .5 + .4 * sin(uT * sp + TAU * h3(n + g).xy), r = g + o - f, q = r - mr;
      if (dot(q, q) > 1e-5) me = min(me, dot(.5 * (mr + r), normalize(q)));
    }
  return me;
}
vec3 lv(vec2 p) {
  p.y += uT * .06;
  vec2 w = vec2(fbt(p * 1.1 + uT * .03), fbt(p * 1.1 + vec2(5.2, 1.3) - uT * .025)) - .5;
  vec2 c;
  float a = edv(p * 1.15 + w * 1.7, .2, c), k = h1(c);
  vec2 c2;
  float b = edv(p * 3.4 + w * 3., .1, c2);
  float n = fbt(p * 6. + w * 2.), n2 = fbt(p * 17.);
  float river = smoothstep(.17, .0, a + n * .06), fine = smoothstep(.055, .0, b) * smoothstep(.45, .08, a);
  float heat = river * (.62 + .6 * n) + fine * .42 + smoothstep(.6, .85, n) * .12;
  float h = smoothstep(0., .22, a) * (.5 + .3 * k) + smoothstep(0., .1, b) * .16 + n * .3 + n2 * .16;
  return vec3(h, heat, exp(-a * 5.));
}
vec3 fx(vec2 p, vec2 uv) {
  float e = .011;
  vec3 a = lv(p);
  float hx = lv(p + vec2(e, 0)).x - a.x, hy = lv(p + vec2(0, e)).x - a.x;
  vec3 n = normalize(vec3(-hx, -hy, e * 1.1)), L = normalize(vec3(.45, .75, .55));
  float df = max(dot(n, L), 0.), sp = pow(max(dot(reflect(-L, n), vec3(0, 0, 1)), 0.), 14.);
  vec3 crust = vec3(.10, .082, .085) * (.15 + 1.5 * df) + vec3(.34, .3, .3) * sp * .5;
  float pulse = .9 + .1 * sin(uT * 1.3 + p.x * 3. + p.y * 2.);
  float ht = a.y * pulse * (.75 + uK.x * .6) * (1. + uBeat * .5);
  crust += vec3(1., .22, .03) * a.z * (.10 + .35 * max(dot(n, normalize(vec3(0, -.3, 1))), 0.)) * .8;
  return nat(tone(crust + bb(ht) * 1.35));
}
`,
);

fxd(
  'ocean',
  'Sunset ocean',
  'Nature',
  { q: 0.6, ks: [['Waves', 0.5]] },
  `
float wv(vec2 p, int it, float t) {
  float a = 0., w = 1., ws = 0., f = .9, s = 1.7, an = 0.;
  for (int i = 0; i < it; i++) {
    vec2 d = vec2(sin(an), cos(an));
    float x = dot(d, p) * f + t * s, e = exp(sin(x) - 1.), dx = e * cos(x);
    p -= d * dx * w * .38;
    a += e * w;
    ws += w;
    w *= .8;
    f *= 1.19;
    s *= 1.07;
    an += 1232.4;
  }
  return a / ws;
}
vec3 sky(vec3 d, vec3 L) {
  float y = max(d.y, 0.);
  vec3 c = mix(vec3(1.05, .42, .16), vec3(.30, .20, .42), smoothstep(0., .32, y));
  c = mix(c, vec3(.05, .08, .24), smoothstep(.2, .75, y));
  float s = max(dot(d, L), 0.);
  c += vec3(1., .45, .12) * pow(s, 7.) * .55 + vec3(1., .72, .35) * pow(s, 120.) * .9 +
       vec3(1., .9, .7) * smoothstep(.9988, .9993, s) * 5.;
  vec2 q = d.xz / (y + .12);
  float cl = fbt(q * vec2(.7, 1.6) + uT * .015);
  cl = smoothstep(.46, .82, cl) * smoothstep(.02, .16, y);
  c = mix(c, mix(vec3(.28, .14, .24), vec3(1.5, .62, .3), pow(s, 3.) * .8 + .2), cl * .75);
  return c;
}
vec3 fx(vec2 p, vec2 uv) {
  float t = uT * .9;
  vec3 L = normalize(vec3(.12, .13, 1.));
  vec3 ro = vec3(uT * .12, .62, uT * .25);
  vec3 rd = normalize(vec3(p.x, p.y - .12, 1.65));
  rd.yz = rot(-.03) * rd.yz;
  float dep = .42 + .5 * uK.x;
  if (rd.y >= -.004) return nat(tone(sky(rd, L) * 1.05));
  float hi = (ro.y) / -rd.y, lo = (ro.y + dep) / -rd.y;
  vec3 pos = ro + rd * hi;
  float d = hi;
  for (int i = 0; i < 44; i++) {
    float h = (wv(pos.xz * 1.35, 10, t) - 1.) * dep;
    if (pos.y - h < .004 * d * .3 || d > lo) break;
    d += max(pos.y - h, .004) * .9;
    pos = ro + rd * d;
  }
  float e = .004 + .0016 * d;
  vec2 q = pos.xz * 1.35;
  float a = wv(q, 22, t);
  vec3 n = normalize(vec3(a - wv(q + vec2(e, 0), 22, t), e / dep * .74, a - wv(q + vec2(0, e), 22, t)));
  n = normalize(mix(n, vec3(0, 1, 0), .75 * min(1., sqrt(d * .012))));
  float fr = .03 + .97 * pow(1. - max(dot(n, -rd), 0.), 5.);
  vec3 r = reflect(rd, n);
  r.y = abs(r.y);
  vec3 refl = sky(r, L);
  vec3 sss = vec3(.02, .20, .24) * (.25 + max(a * 1.35 - .25, 0.)) +
             vec3(.9, .32, .10) * pow(max(dot(rd, L), 0.), 3.) * max(a - .35, 0.) * .35;
  vec3 c = sss + refl * fr * 1.15 + vec3(1., .62, .28) * pow(max(dot(r, L), 0.), 240.) * 4.;
  float foam = smoothstep(.62, .9, a) * fbt(q * 7.);
  c += foam * foam * vec3(1., .8, .7) * .5;
  c = mix(c, sky(vec3(rd.x, .012, rd.z), L), smoothstep(8., 46., d));
  return nat(tone(c));
}
`,
);

fxd(
  'water',
  'Underwater light',
  'Nature',
  { flow: 1, q: 0.75, ks: [['Sun rays', 0.6]] },
  `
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
float ca(vec2 p, float t) {
  vec2 w = vec2(tn(p * .9 + t * .22), tn(p * .9 + vec2(5., -t * .2))) - .5;
  float a = net(p + w * .95, t), b = net(p * 1.55 - w * 1.2 + 3.7, t * 1.15);
  return pow(sat(a * 5.6), 1.6) * 1.15 + pow(sat(b * 5.6), 1.8) * .55;
}
vec3 fx(vec2 p, vec2 uv) {
  float t = uT * .9;
  vec2 q = p * 1.75;
  q += .16 * vec2(sin(p.y * 2. + t * .5), cos(p.x * 1.7 + t * .4));
  vec3 ct = vec3(ca(q, t), ca(q + .012, t), ca(q + .024, t));
  float dp = smoothstep(-1.2, 1.1, p.y);
  vec3 deep = mix(vec3(.0, .055, .17), vec3(.015, .36, .58), dp);
  vec3 c = deep * (.62 + .4 * tn(q * .7 + t * .05)) + vec3(.42, .98, 1.) * ct * (.34 + .60 * dp);
  c += deep * tn(q * 1.3 - t * .1) * .35;
  vec2 o = p - vec2(.35 * sin(t * .1), 2.6);
  float an = atan(o.x, -o.y), r = length(o);
  float ry = tn(vec2(an * 13. + t * .10, t * .12));
  ry *= tn(vec2(an * 29. - t * .16, t * .1 + 4.));
  ry = smoothstep(.12, .62, ry) * exp(-max(r - 1.2, 0.) * .55);
  c += vec3(.45, .95, 1.) * ry * uK.x * 1.15;
  for (int i = 0; i < 3; i++) {
    float f = float(i);
    vec2 g = p * (5. + f * 4.) + vec2(sin(t * .3 + f) * .6, t * (.12 + f * .05) + f * 9.);
    vec2 id = floor(g), h = h3(id + f * 31.).xy;
    float d = length(fract(g) - .2 - .6 * h);
    c += vec3(.6, 1., 1.) * smoothstep(.07, .0, d) * .30 * (.5 + .5 * sin(t * 2. + h.x * 30.));
  }
  return nat(tone(c * 1.1));
}
`,
);

fxd(
  'falls',
  'Waterfall',
  'Nature',
  { q: 0.8, ks: [['Mist', 0.5]] },
  `
float sheet(vec2 p, float t) {
  float w = fbt(vec2(p.x * 1.2, p.y * .35 + t * .5)) * .5;
  float a = 0., s = .55, f = 5.;
  for (int i = 0; i < 5; i++) {
    float fi = float(i);
    float x = p.x * f + w * (2. + fi) + fi * 13.;
    a += s * tn(vec2(x, p.y * (.55 + .22 * fi) * 1.5 + t * (2.6 + fi * .75)));
    s *= .58;
    f *= 1.95;
  }
  return a;
}
vec3 fx(vec2 p, vec2 uv) {
  float t = uT;
  float edge = .0;
  vec2 q = p;
  vec2 rk = vec2(p.x * 2.2, p.y * 1.3);
  float r0 = fbm(rk + 3.), rx = fbm(rk + vec2(.05, 0) + 3.), ry = fbm(rk + vec2(0, .05) + 3.);
  vec3 n = normalize(vec3(r0 - rx, r0 - ry, .055));
  float rockL = max(dot(n, normalize(vec3(-.5, .8, .6))), 0.);
  vec3 rock = vec3(.05, .085, .10) * (.3 + 1.6 * rockL) + vec3(.5, .7, .8) * pow(rockL, 16.) * .25;
  float led = (r0 - .5) * .25;
  float a = sheet(q + vec2(led * .6, 0), t);
  float b = sheet(q * vec2(1.7, 1.) + vec2(5. + led, 2.), t * 1.25);
  float gap = smoothstep(.30, .62, fbt(vec2(p.x * 2.6 + led * 2., p.y * .35 + t * .12)));
  float body = smoothstep(.34, .80, a) * mix(.55, 1., gap);
  float foam = pow(smoothstep(.42, .95, a * .62 + b * .5), 1.6);
  vec3 wat = mix(vec3(.05, .24, .34), vec3(.55, .83, .93), smoothstep(.3, .75, a));
  vec3 c = mix(rock, wat, body * .92) + vec3(1.) * foam * 1.05;
  float gl = pow(tn(vec2(p.x * 46., p.y * 3. + t * 7.)), 9.) * 3.;
  c += gl * body;
  float m = 0.;
  vec2 mp = vec2(p.x * 1.3, p.y * 1.2 - t * .35);
  m = fbt(mp + fbt(mp * 1.7 - t * .2) * 1.2);
  float mist = smoothstep(.15, -1.05, p.y) * (.35 + m) * uK.x * 2.1;
  c = mix(c, vec3(.80, .92, .97), sat(mist * .85));
  c *= .72 + .42 * smoothstep(-1., 1., p.y) + .1;
  return nat(tone(c * .95));
}
`,
);

fxd(
  'storm',
  'Thunderstorm',
  'Nature',
  { flow: 1, q: 0.6, ks: [['Lightning', 0.6]] },
  `
float cl(vec2 p, float t) {
  vec2 q = p * vec2(.75, 1.15);
  q.x += t * .06;
  float w = fbt(q * 1.3 + t * .03);
  return fbt(q * 1.7 + w * 1.5 + vec2(0, t * .02));
}
vec2 bolt(vec2 p, float s) {
  float x = (h1(s) - .5) * 2.4 * uAsp * .75;
  float y = p.y;
  float off = (tn(vec2(y * 1.6 + s * 7., s)) - .5) * .75 + (tn(vec2(y * 5. + s * 3., s + 4.)) - .5) * .26 +
              (tn(vec2(y * 17., s + 9.)) - .5) * .08;
  float d = abs(p.x - x - off);
  float g = .0030 / (d + .0012);
  float by = h1(s + 2.) * .8 - .1;
  float s2 = (h1(s + 5.) < .5 ? -1. : 1.);
  float o2 = off + s2 * max(by - y, 0.) * .75 + (tn(vec2(y * 7., s + 20.)) - .5) * .2 * step(y, by);
  float d2 = abs(p.x - x - o2);
  g += step(y, by) * .0014 / (d2 + .0014) * smoothstep(-.75, by, y);
  float o3 = off - s2 * max(by - .35 - y, 0.) * .55 + (tn(vec2(y * 9., s + 30.)) - .5) * .16;
  g += step(y, by - .35) * .0009 / (abs(p.x - x - o3) + .0014) * smoothstep(-.85, by - .3, y);
  return vec2(g, x);
}
vec3 fx(vec2 p, vec2 uv) {
  float t = uT;
  float e = .05;
  float a = cl(p, t), sh = cl(p + vec2(.04, .13), t);
  float dn = smoothstep(.22, .62, a);
  float lit = sat((a - sh) * 4.2 + .45);
  vec3 c = mix(vec3(.012, .018, .035), mix(vec3(.045, .06, .11), vec3(.42, .48, .66), lit), dn);
  c *= .55 + .5 * smoothstep(-1.1, 1., p.y);
  float fl = 0.;
  vec3 add = vec3(0);
  for (int i = 0; i < 3; i++) {
    float per = 1.9 + float(i) * 1.3;
    float k = t / per + float(i) * .37;
    float id = floor(k), f = fract(k) * per;
    float s = id * 3. + float(i) * 17.;
    if (h1(s + .0) > .35 + .65 * uK.x) continue;
    float en = exp(-f * 7.) * (.55 + .45 * sin(f * 70.) * step(f, .35)) + exp(-abs(f - .22) * 22.) * .6;
    en *= 1. + uBeat;
    vec2 b = bolt(p, s);
    float cx1 = b.y;
    float rad = length((p - vec2(cx1, .45)) * vec2(.62, 1.));
    float glow = exp(-rad * 1.35);
    add += vec3(.62, .70, 1.) * glow * en * (.35 + 1.6 * dn * (.4 + lit)) * 1.25;
    float hit = step(f, .42);
    add += vec3(.80, .86, 1.) * b.x * en * hit * 3.2 * mix(1., .45, dn * step(.2, p.y));
  }
  c += add;
  float rn = 0.;
  for (int i = 0; i < 3; i++) {
    float f = float(i);
    vec2 q = p * vec2(26. + f * 14., 1.6 + f * .4);
    q.x += p.y * (2.6 + f);
    q.y += t * (6.5 + f * 2.);
    rn += pow(tn(q + f * 17.), 11.) * (1. - f * .22);
  }
  c += vec3(.55, .65, .85) * rn * (.13 + lum(add) * .5);
  return nat(tone(c * 1.25));
}
`,
);

fxd(
  'clouds',
  'Above the clouds',
  'Nature',
  { flow: 1, q: 0.42, ks: [['Thick', 0.5]] },
  `
float mp(vec3 p, int o) {
  vec3 q = p * vec3(.62, .78, .62);
  q.z += uT * .30;
  q.x += uT * .05;
  float b = tn(q * .42 + 3.) * .62 + tn(q * .95) * .38;
  float f = 0., a = .5, n = 0.;
  q *= 2.1;
  for (int i = 0; i < o; i++) {
    f += a * abs(tn(q) * 2. - 1.);
    n += a;
    q = q * 2.13 + vec3(.3, 1.7, .9);
    a *= .5;
  }
  f /= n;
  float h = p.y + 1.05;
  float prof = b * 3.3 - 1.35 + (uK.x - .5) * .7 - h * 1.25;
  return clamp((prof + (1. - f) * .62 - .42) * 2.6, 0., 1.);
}
vec3 fx(vec2 p, vec2 uv) {
  vec3 L = normalize(vec3(-.42, .20, 1.));
  vec3 rd = normalize(vec3(p.x, p.y - .30, 1.45)), ro = vec3(0., .42, 0.);
  float s = max(dot(rd, L), 0.);
  vec3 sk = mix(vec3(1.25, .46, .20), vec3(.86, .34, .46), smoothstep(-.05, .22, rd.y));
  sk = mix(sk, vec3(.16, .22, .62), smoothstep(.14, .62, rd.y));
  sk = mix(sk, vec3(.05, .08, .30), smoothstep(.5, 1.1, rd.y));
  sk += vec3(1., .48, .18) * pow(s, 9.) * .55 + vec3(1., .85, .6) * pow(s, 420.) * 3.;
  vec4 a = vec4(0);
  float t = .2 + .10 * h1(floor(vUV * uR));
  for (int i = 0; i < 72; i++) {
    if (a.w > .985 || t > 22.) break;
    vec3 q = ro + rd * t;
    if (q.y > .62 && rd.y > 0.) break;
    float d = q.y > .62 ? 0. : t < 6. ? mp(q, 5) : mp(q, 3);
    if (d > .01) {
      float l1 = mp(q + L * .20, 4), l2 = mp(q + L * .55, 2);
      float li = exp(-(l1 * 1.35 + l2 * 1.05));
      float pw = 1. - exp(-d * 3.2);
      vec3 c = vec3(.20, .19, .40) * (.45 + .6 * sat(q.y + 1.25)) +
               vec3(1.75, .78, .42) * li * li * pw * 2.1 * (1. + 1.2 * pow(s, 4.));
      c = mix(c, sk * .95, 1. - exp(-.0042 * t * t));
      float al = 1. - exp(-d * max(.075, .034 * t) * 13.);
      a += vec4(c * al, al) * (1. - a.w);
    }
    t += max(.06, .030 * t);
  }
  vec3 c = sk * (1. - a.w) + a.rgb;
  c += vec3(1., .42, .15) * pow(s, 4.) * .16;
  return nat(tone(c * .92));
}
`,
);

fxd(
  'snow',
  'Falling snow',
  'Christmas',
  {
    flow: 1,
    q: 1,
    np: 3400,
    ks: [
      ['Amount', 0.55],
      ['Night sky', 0.35],
    ],
    pts: `
void main() {
  float i = float(gl_VertexID);
  vec3 a = h3(vec3(i, 1., 2.)), b = h3(vec3(i, 5., 8.));
  float z = mix(.18, 1., pow(a.z, 2.6));
  float W = uAsp + .15;
  float v = (.16 + .55 * z) * (.85 + .3 * b.x);
  float y = 1.12 - mod(a.y * 2.3 + uT * v, 2.3);
  float x = (a.x * 2. - 1.) * W + sin(uT * (.4 + b.x * .8) + b.y * TAU) * .05 * (.4 + z) +
            sin(uT * .23 + y * 1.5) * .10 * z;
  x = mod(x + W, 2. * W) - W;
  vec2 p = vec2(x, y) * uScale;
  float on = step(b.z, .12 + uK.x * .95);
  float near = smoothstep(.72, 1., z);
  float r = (.0045 + .0215 * z * z + .042 * near * near * b.y) * (uScale);
  gl_Position = vec4(p.x / uAsp, p.y, 0., 1.);
  gl_PointSize = on * max(1.5, r * uR.y);
  vS = near;
  vA = vec4(b.y * TAU + uT * (b.x - .5) * 1.5, z, b.x, 0.);
  vec3 c = mix(vec3(.80, .90, 1.), vec3(1.), z);
  if (uPal > .5) c = mix(pal3(a.x), vec3(1), .35);
  vC = vec4(c, 1.) * (.45 + .75 * z) * mix(1., .50, near);
}
`,
    dot: `
void main() {
  vec2 q = gl_PointCoord * 2. - 1.;
  float r = length(q);
  if (r > 1.) discard;
  float a = atan(q.y, q.x) + vA.x;
  float arm = pow(abs(cos(a * 3.)), 5.);
  float bl = smoothstep(1., .15, r);
  float cr = smoothstep(.95, .25, r) * (.45 + .55 * arm);
  float f = mix(mix(bl, cr, smoothstep(.45, .62, vA.y)), smoothstep(1., .05, r) * .95, vS);
  oC = vec4(vC.rgb * f, 1.);
}
`,
  },
  `
vec3 fx(vec2 p, vec2 uv) {
  vec3 c = mix(vec3(.05, .09, .20), vec3(.02, .04, .11), uv.y) * uK.y * 2.2;
  return nat(c + vec3(.05, .08, .16) * uK.y * fbt(p * 1.3 + uT * .03));
}
`,
);

fxd(
  'galaxy',
  'Spiral galaxy',
  'Space',
  { q: 0.8, ks: [['Tilt', 0.55]] },
  `
float dens(vec2 q, float r, out float dust) {
  float a = atan(q.y, q.x);
  float sp = a * 2. + log(r + .06) * 6.2 - uT * .10;
  float arm = .5 + .5 * cos(sp);
  arm = pow(arm, 1.7);
  vec2 w = rot(-log(r + .05) * 2.6 + uT * .05) * q;
  float n = fbt(w * 3.6 + 4.), n2 = fbt(w * 11.);
  dust = smoothstep(.44, .72, fbt(w * 5.5 + 9.)) * pow(.5 + .5 * cos(sp + 1.1), 2.) * smoothstep(.12, .3, r);
  return (arm * (.25 + 1.45 * n) + .12) * (.55 + .9 * n2) * exp(-r * 1.75);
}
vec3 fx(vec2 p, vec2 uv) {
  float ti = mix(.25, 1.25, uK.x) + .10 * sin(uT * .08);
  vec3 ro = vec3(0, 0, -2.6), rd = normalize(vec3(p.x, p.y, 1.75));
  mat2 m = rot(ti), m2 = rot(.35 + .05 * sin(uT * .06));
  rd.xy = m2 * rd.xy;
  ro.yz = m * ro.yz;
  rd.yz = m * rd.yz;
  vec3 c = vec3(0);
  vec2 sp = vUV * vec2(uAsp, 1.) * 2.;
  for (int i = 0; i < 3; i++) {
    float f = float(i);
    vec2 g = sp * (13. + f * 17.) + f * 7.;
    vec3 h = h3(vec3(floor(g), f + 2.));
    float d = length(fract(g) - .15 - .7 * h.xy);
    float tw = .65 + .35 * sin(uT * (1. + h.x * 3.) + h.y * 50.);
    c += mix(vec3(1., .75, .55), vec3(.6, .75, 1.), h.x) * (.0011 / (d * d + .0012)) * step(.80, h.z) * tw *
         (.9 - f * .2);
  }
  for (int i = 0; i < 9; i++) {
    float h = (float(i) - 4.) * .028;
    float t = (h - ro.z) / rd.z;
    if (t < 0.) continue;
    vec2 q = (ro + rd * t).xy * 1.12;
    float r = length(q);
    if (r > 2.2) continue;
    float du;
    float d = dens(q, r, du);
    float thick = exp(-h * h / (.004 + .02 * exp(-r * 5.)));
    vec3 cc = mix(vec3(1., .80, .52), vec3(.42, .56, 1.), smoothstep(.08, .75, r));
    cc = mix(cc, vec3(1., .32, .52), smoothstep(.62, .80, fbt(q * 23. + 3.)) * .6);
    cc = cx(cc, i % 3);
    float core = exp(-r * r * 34.) * 1.5 + exp(-r * 7.) * .62;
    c = c * (1. - du * .10 * thick) + cc * d * thick * .34 * (1. - du * .72) +
        cx(vec3(1., .86, .62), 2) * core * thick * .40;
    vec2 g = q * 42.;
    vec3 hs = h3(vec3(floor(g), float(i)));
    c += cc * step(.93, hs.z) * smoothstep(.32, .0, length(fract(g) - .5)) * d * 1.7 * thick;
  }
  return tone(c * (1.2 + uBeat * .5));
}
`,
);

fxd(
  'hole',
  'Black hole',
  'Space',
  { q: 0.65, ks: [['Tilt', 0.35]] },
  `
float ds(vec3 p, float r) {
  float a = atan(p.z, p.x);
  float w = uT * 1.5 / pow(r, 1.3);
  float v = 0.;
  vec2 q = vec2(r * 3.4, 0.);
  for (int i = 0; i < 2; i++) {
    float k = float(i);
    float ph = fract(uT * .045 + k * .5);
    float an = a + ph * 9.5 / pow(r, 1.35) * 2.4;
    vec2 u = vec2(cos(an), sin(an));
    float n = fbt(vec2(r * 5.5, 0.) + u * 1.35 + k * 7. + vec2(0, 0)) * .55 +
              fbt(vec2(r * 17., k * 3.) + u * 2.) * .45;
    v += n * (1. - abs(ph * 2. - 1.));
  }
  return v;
}
vec3 fx(vec2 p, vec2 uv) {
  float in_ = mix(.03, .42, uK.x) + .03 * sin(uT * .13);
  vec3 ro = vec3(0., 0., -11.), rd = normalize(vec3(p, 2.05));
  mat2 m = rot(-in_), m2 = rot(.18);
  rd.xy = m2 * rd.xy;
  ro.yz = m * ro.yz;
  rd.yz = m * rd.yz;
  vec3 pos = ro, v = rd;
  vec3 hv = cross(pos, v);
  float h2 = dot(hv, hv);
  vec3 c = vec3(0);
  float al = 1.;
  bool cap = false;
  pos += v * 3.5;
  for (int i = 0; i < 120; i++) {
    float r2 = dot(pos, pos), r = sqrt(r2);
    float st = clamp(r * .10, .03, .6);
    vec3 ac = -1.5 * h2 * pos / (r2 * r2 * r);
    vec3 nv = v + ac * st, np = pos + nv * st;
    if (r < 1.) {
      cap = true;
      break;
    }
    if (pos.y * np.y < 0.) {
      float k = pos.y / (pos.y - np.y);
      vec3 q = mix(pos, np, k);
      float rr = length(q);
      if (rr > 2.55 && rr < 8.2) {
        float n = ds(q, rr);
        float fo = smoothstep(2.55, 2.95, rr) * smoothstep(8.2, 4.2, rr);
        float te = pow(2.8 / rr, 1.25);
        vec3 tg = normalize(cross(vec3(0, 1, 0), q));
        float dop = 1. / (1. + .52 * dot(tg, normalize(v)));
        dop = pow(dop, 2.1);
        vec3 cc = mix(vec3(1., .30, .07), vec3(1., .83, .58), sat(te * .95 * dop * .75));
        if (uPal > .5)
          cc = mix(mix(uC1, uC2, sat(te * dop * .8)), uC3, sat(te * dop * .8 - .6)),
          cc = mix(cc, hsv(rr * .12 - uT * .03), uRain);
        float I = fo * (.22 + 2.6 * pow(n, 2.4)) * te * dop * 1.35;
        float a = sat(fo * (.35 + n) * .95);
        c += al * cc * I;
        al *= 1. - a * .82;
      }
    }
    c += al * cx(vec3(1., .52, .20), 1) * .0011 * exp(-abs(pos.y) * 2.6) * smoothstep(9., 2., r) /
         (.2 + abs(pos.y)) * st * 4.;
    pos = np;
    v = nv;
    if (r > 15. && dot(pos, v) > 0.) break;
  }
  if (!cap) {
    vec3 d = normalize(v);
    vec2 sp = vec2(atan(d.x, d.z), asin(clamp(d.y, -1., 1.))) * vec2(22., 22.);
    for (int i = 0; i < 2; i++) {
      float f = float(i);
      vec2 g = sp * (1. + f * 1.3) + f * 3.;
      vec3 h = h3(vec3(floor(g), f + 4.));
      float dd = length(fract(g) - .15 - .7 * h.xy);
      c += al * mix(vec3(1., .8, .6), vec3(.65, .8, 1.), h.x) * (.0016 / (dd * dd + .0018)) * step(.78, h.z) *
           .9;
    }
    c += al * vec3(.03, .015, .05) * fbt(sp * .22);
  }
  return tone(c * (1.35 + uBeat * .6));
}
`,
);

fxd(
  'warp',
  'Hyperspace jump',
  'Space',
  { q: 1, ks: [['Speed lines', 0.6]] },
  `
vec3 fx(vec2 p, vec2 uv) {
  float r = length(p) + 1e-4, a = atan(p.y, p.x);
  vec3 c = vec3(0);
  float t = uT;
  for (int i = 0; i < 6; i++) {
    float f = float(i);
    float n = 60. + f * 38.;
    float ai = a / TAU * n + f * .37;
    float id = floor(ai);
    vec3 h = h3(vec3(id, f, 1.));
    float x = fract(ai) - .5 - (h.x - .5) * .5;
    float z = fract(h.y + t * (.30 + .55 * h.z) * (.7 + uK.x));
    float hd = .06 + pow(z, 2.6) * 2.6;
    float ln = (.08 + .75 * uK.x) * (.12 + hd * .65);
    float tl = smoothstep(hd - ln, hd, r) * smoothstep(hd + .015, hd - .005, r);
    float wd = x * r * TAU / n;
    float w = .0012 + .0045 * hd * (.4 + h.z);
    float b = exp(-wd * wd / (w * w));
    vec3 cc = mix(vec3(.45, .65, 1.), vec3(1.), h.z);
    cc = mix(cc, vec3(.8, .45, 1.), step(.86, h.x));
    c += cx(cc, int(h.x * 2.99)) * b * tl * (.35 + 1.9 * smoothstep(0., .6, z)) * step(h.y, .82);
    c += vec3(1.) * exp(-pow((r - hd) * 34., 2.)) * exp(-wd * wd / (w * w * 3.)) * z * 1.2;
  }
  vec2 u = p / r;
  float g = fb3(vec3(u * 1.7, log(r) * 1.6 - t * 1.3));
  float g2 = fb3(vec3(u.yx * 2.6 + 4., log(r) * 2.4 - t * 2.));
  c += cx(vec3(.10, .22, .75), 0) * pow(g, 2.2) * 1.5 * smoothstep(0., .55, r) +
       cx(vec3(.35, .12, .70), 1) * pow(g2, 3.) * 1.6 * smoothstep(.1, .9, r);
  c += cx(vec3(.62, .80, 1.), 2) * (.020 / (r * r + .018)) * (1. + uBeat);
  return tone(c * 1.5);
}
`,
);

fxd(
  'sun',
  'Surface of the sun',
  'Space',
  { q: 0.6, ks: [['Size', 0.55]] },
  `
float sf(vec3 q, float t) {
  float w = fb3(q * 1.6 + t * .08);
  float a = fb3(q * 3.1 + w * 1.9 - vec3(0, 0, t * .16));
  float b = 0.;
  vec3 s = q * 9. + a * 2.2;
  b = 1. - abs(tn(s + t * .35) * 2. - 1.);
  b *= 1. - abs(tn(s * 2.1 - t * .4) * 2. - 1.) * .6;
  return a * .72 + b * .38;
}
vec3 fx(vec2 p, vec2 uv) {
  float t = uT;
  float R = .42 + .52 * uK.x;
  float r = length(p), a = atan(p.y, p.x);
  vec3 c = vec3(0);
  float rr = r / R;
  if (rr < 1.) {
    float z = sqrt(1. - rr * rr);
    vec3 n = vec3(p / R, z);
    vec3 q = n;
    q.xz = rot(t * .05) * q.xz;
    float f = sf(q * 1.15 + 3., t);
    float lb = .42 + .58 * pow(z, .55);
    float h = pow(f, 1.7) * 2.35 * lb;
    float spot = smoothstep(.30, .20, fb3(q * 1.25 + 11. + t * .01)) * smoothstep(.1, .6, z);
    h *= 1. - spot * .75;
    c = vec3(1.9, .62, .10) * h + vec3(1.4, 1.05, .42) * pow(h, 2.6) * .85 +
        vec3(.5, .06, .0) * (1. - z) * 1.2;
  }
  float o = max(rr - 1., 0.);
  vec2 u = vec2(cos(a), sin(a));
  float fl = fb3(vec3(u * 2.2, o * 1.5 - t * .22));
  float fl2 = fb3(vec3(u * 6., o * 3. - t * .45));
  float cor = exp(-o * (3.6 - 2.2 * fl)) * (.35 + 1.35 * fl * fl2 * 2.);
  cor *= smoothstep(-.02, .03, rr - 1.);
  c += vec3(1.5, .50, .10) * cor * 1.05 + vec3(1., .72, .4) * exp(-o * 16.) * step(1., rr) * .9;
  for (int i = 0; i < 5; i++) {
    float f = float(i);
    float an = f * 1.31 + h1(f + floor(t * .06 + f * .2)) * 2.;
    float lf = fract(t * .06 + f * .2);
    vec2 b = u;
    float da = abs(mod(a - an + PI, TAU) - PI);
    vec2 q = vec2(da * rr, (rr - 1.));
    float ht = .16 + .20 * h1(f + 3.);
    float w = .13 + .10 * h1(f + 8.);
    float d = abs(length(q / vec2(w, ht)) - 1.) * .12 + tn(vec3(q * 22., t * .8 + f)) * .018;
    c += vec3(1.7, .50, .12) * smoothstep(.034, .0, d) * sin(lf * PI) * step(1., rr + .01) * 1.3;
  }
  return nat(tone(c * (1. + uBeat * .35)));
}
`,
);

fxd(
  'planet',
  'Planet from space',
  'Space',
  { q: 0.8, ks: [['Size', 0.5]] },
  `
vec3 fx(vec2 p, vec2 uv) {
  float R = .45 + .55 * uK.x;
  vec2 q = p - vec2(0, -.02);
  float r = length(q) / R;
  vec3 L = normalize(vec3(-.72, .34, .52));
  vec3 c = vec3(0);
  for (int i = 0; i < 3; i++) {
    float f = float(i);
    vec2 g = p * (7. + f * 9.) + f * 7. + uT * .004 * (f + 1.);
    vec3 h = h3(vec3(floor(g), f));
    float d = length(fract(g) - .15 - .7 * h.xy);
    c += mix(vec3(1., .8, .6), vec3(.65, .8, 1.), h.x) * (.0012 / (d * d + .0014)) * step(.72, h.z) *
         (.7 + .3 * sin(uT * 2. + h.y * 60.));
  }
  c += vec3(.05, .02, .08) * pow(fbt(p * 1.4 + 3.), 2.);
  float at = 0.;
  if (r < 1.) {
    float z = sqrt(1. - r * r);
    vec3 n = vec3(q / R, z);
    vec3 m = n;
    m.yz = rot(.38) * m.yz;
    m.xz = rot(uT * .05) * m.xz;
    float ld = fb3(m * 1.55 + vec3(7., 2., 5.)) + .22 * (fb3(m * 5.) - .5);
    float land = smoothstep(.505, .53, ld);
    float e = .02;
    float hx = fb3((m + vec3(e, 0, 0)) * 5.) - fb3(m * 5.), hy = fb3((m + vec3(0, e, 0)) * 5.) - fb3(m * 5.);
    vec3 bn = normalize(n + vec3(-hx, -hy, 0.) * 2.2 * land);
    float lat = abs(m.y) + .12 * (tn(m * 6.) - .5);
    vec3 g = mix(vec3(.05, .19, .05), vec3(.40, .30, .14), smoothstep(.52, .68, ld) + .35 * tn(m * 4.));
    g = mix(g, vec3(.5, .40, .22), smoothstep(.30, .10, lat) * .65);
    g = mix(g, vec3(.92), smoothstep(.74, .86, lat));
    vec3 sea = mix(vec3(.004, .035, .13), vec3(.02, .20, .32), smoothstep(.40, .505, ld));
    vec3 al = mix(sea, g, land);
    vec3 cq = m;
    cq.xz = rot(uT * .022) * cq.xz;
    float cw = fb3(cq * 2.1 + 1.);
    float cl = smoothstep(.50, .76, fb3(cq * vec3(2.6, 4.2, 2.6) + cw * 1.6 + uT * .01));
    float df = dot(bn, L), dn = dot(n, L);
    float dy = smoothstep(-.10, .22, dn);
    vec3 hf = normalize(L + vec3(0, 0, 1));
    float sp = pow(max(dot(n, hf), 0.), 70.) * (1. - land) * (1. - cl);
    vec3 day = al * max(df, 0.) * 1.75 + vec3(1., .85, .6) * sp * .9;
    day = mix(day, vec3(1.) * max(dn * 1.25 + .05, 0.), cl * .92);
    float ct = smoothstep(.62, .9, tn(m * 62.)) * smoothstep(.45, .62, tn(m * 9.)) * land * (1. - cl * .8) *
               smoothstep(.70, .4, lat);
    vec3 ng = vec3(1., .62, .22) * ct * 2.6;
    c = mix(ng, day, dy);
    vec3 as =
        mix(vec3(.20, .48, 1.), vec3(1., .42, .16), smoothstep(.30, -.10, dn) * smoothstep(-.25, .02, dn));
    float rm = pow(1. - z, 2.6);
    c += as * rm * smoothstep(-.28, .35, dn) * 1.7;
  } else {
    vec3 n = vec3(normalize(q), 0.);
    float dn = dot(n, L);
    at = exp(-(r - 1.) * 17.) * smoothstep(-.42, .55, dn);
    c += mix(vec3(.18, .46, 1.), vec3(1., .4, .2), smoothstep(.12, -.2, dn)) * at * 1.05;
  }
  return nat(tone(c * 1.12));
}
`,
);
