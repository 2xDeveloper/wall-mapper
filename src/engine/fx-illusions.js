/* =============== effects: 3D illusions and liquids =============== */
fxd(
  'cubes',
  'Cube wall',
  '3D illusions',
  {
    q: 0.8,
    ks: [
      ['How far', 0.6],
      ['Cube size', 0.45],
    ],
  },
  `
float hc(vec2 id) {
  float n = h1(id), t = uT;
  float a = .5 + .5 * sin(length(id - vec2(sin(t * .23) * 5., cos(t * .19) * 3.)) * .72 - t * 1.7);
  float b = smoothstep(.35, .95, .5 + .5 * sin(t * (.5 + n * .8) + n * TAU));
  return clamp(mix(a, b, .45) * (1. + uBeat * .35), 0., 1.) * mix(.25, 1.05, uK.x);
}
vec3 emi(vec2 id) {
  return cx(mix(vec3(.05, .55, 1.), vec3(1., .12, .55), .5 + .5 * sin(id.x * .35 + id.y * .5 + uT * .4)),
            int(mod(id.x + id.y, 3.)));
}
vec3 fx(vec2 p, vec2 uv) {
  float S = mix(4.6, 1.5, uK.y), Z = 1.1;
  vec3 ro = vec3(.55 * sin(uT * .21), .35 * cos(uT * .17) + .1, 4.2), rd = normalize(vec3(p, Z * .55) - ro);
  float t0 = (Z - ro.z) / rd.z;
  vec3 ps = ro + rd * t0;
  vec2 c = ps.xy * S, d = rd.xy * S;
  vec2 id = floor(c), st = vec2(d.x < 0. ? -1. : 1., d.y < 0. ? -1. : 1.), iv = 1. / max(abs(d), vec2(1e-4)),
       tm = (st * (id - c) + st * .5 + .5) * iv;
  float tc = 0., tt = 9.;
  vec3 n = vec3(0, 0, 1);
  float h = 0.;
  vec3 sd = vec3(0, 0, 1);
  for (int i = 0; i < 34; i++) {
    h = hc(id);
    float zi = ps.z + rd.z * tc;
    if (zi < h) {
      tt = tc;
      n = sd;
      break;
    }
    float th = (h - ps.z) / rd.z, tn1 = min(tm.x, tm.y);
    if (th < tn1) {
      tt = max(th, tc);
      n = vec3(0, 0, 1);
      break;
    }
    if (tm.x < tm.y) {
      tc = tm.x;
      tm.x += iv.x;
      id.x += st.x;
      sd = vec3(-st.x, 0, 0);
    } else {
      tc = tm.y;
      tm.y += iv.y;
      id.y += st.y;
      sd = vec3(0, -st.y, 0);
    }
  }
  vec3 q = ps + rd * tt;
  vec2 f = q.xy * S - id;
  vec3 L = normalize(vec3(-.55 + .35 * sin(uT * .3), .62, .75));
  float df = max(dot(n, L), 0.);
  float shd = 1.;
  {
    vec3 o = q + n * .004;
    vec2 sc = o.xy * S, sdv = L.xy * S;
    vec2 si = floor(sc - n.xy * .0 + n.xy * .01), ss = vec2(sdv.x < 0. ? -1. : 1., sdv.y < 0. ? -1. : 1.),
         sv = 1. / max(abs(sdv), vec2(1e-4)), sm2 = (ss * (si - sc) + ss * .5 + .5) * sv;
    for (int i = 0; i < 9; i++) {
      float tn2 = min(sm2.x, sm2.y);
      if (sm2.x < sm2.y) {
        sm2.x += sv.x;
        si.x += ss.x;
      } else {
        sm2.y += sv.y;
        si.y += ss.y;
      }
      float zh = o.z + L.z * tn2;
      if (zh > Z) break;
      float hh = hc(si);
      if (zh < hh) {
        shd = 0.;
        break;
      }
      shd = min(shd, sat((zh - hh) * 9. + .15));
    }
  }
  float ao = 1.;
  vec3 gl = vec3(0);
  if (n.z > .5) {
    vec4 e = vec4(f.x, 1. - f.x, f.y, 1. - f.y);
    vec4 nh = vec4(hc(id + vec2(-1, 0)), hc(id + vec2(1, 0)), hc(id + vec2(0, -1)), hc(id + vec2(0, 1))) - h;
    vec4 k = exp(-e * 5.5) * clamp(nh * 1.6, 0., 1.);
    ao = 1. - .62 * max(max(k.x, k.y), max(k.z, k.w));
    float ed = min(min(e.x, e.y), min(e.z, e.w));
    float bv = smoothstep(.055, .0, ed);
    vec3 bn = n;
    if (bv > 0.) {
      bn = normalize(n + bv * .8 *
                             (e.x == ed   ? vec3(-1, 0, 0)
                              : e.y == ed ? vec3(1, 0, 0)
                              : e.z == ed ? vec3(0, -1, 0)
                                          : vec3(0, 1, 0)));
      df = max(dot(bn, L), 0.);
    }
    float sp = pow(max(dot(reflect(-L, bn), -rd), 0.), 36.);
    gl += sp * .45 * shd;
  } else {
    float dp = sat((h - q.z) * 1.1);
    ao = mix(1., .30, sat(dp * 1.25));
    gl += emi(id) * pow(sat(dp * 1.05), 1.7) * 2.1;
  }
  vec3 al = vec3(.80, .81, .84) * (.93 + .07 * vn(q.xy * 30.));
  vec3 c2 = al * (df * shd * 1.12 * ao + .13 * ao) + gl;
  c2 += emi(id) * .10 * (1. - ao);
  c2 *= mix(.55, 1.1, smoothstep(0., .8, h));
  return tone(c2 * 1.15);
}
`,
);

fxd(
  'hex',
  'Gold hexagons',
  '3D illusions',
  {
    q: 0.7,
    ks: [
      ['How far', 0.6],
      ['Size', 0.45],
    ],
  },
  `
/* The middles of a hexagon grid are two square-corner grids, one shifted by half a step.
   Take the nearest middle of each and keep the closer one: xy = way from it, zw = its number. */
vec4 hexCell(vec2 p) {
  const vec2 step2 = vec2(1., 1.7320508);
  vec2 a = floor(p / step2) + .5, b = floor(p / step2 + .5);
  vec2 da = p - a * step2, db = p - b * step2;
  return dot(da, da) < dot(db, db) ? vec4(da, a) : vec4(db, b + 17.);
}
float hd(vec2 p) {
  p = abs(p);
  return max(dot(p, vec2(.5, .8660254)), p.x);
}
float ht(vec2 id) {
  float n = h1(id * 2.);
  return (.5 + .5 * sin(uT * (.55 + n * .9) + n * TAU + id.x * .35)) *
         (.55 + .45 * sin(length(id) * .55 - uT * 1.2)) * mix(.2, 1., uK.x) * (1. + uBeat * .3);
}
vec2 mpv(vec3 q, float S, out vec4 H) {
  H = hexCell(q.xy * S);
  float h = ht(H.zw);
  float d = hd(H.xy);
  float top = h - smoothstep(.40, .47, d) * .06 - smoothstep(.465, .485, d) * 3.;
  return vec2(q.z - top, h);
}
vec3 fx(vec2 p, vec2 uv) {
  float S = mix(3.6, 1.3, uK.y);
  vec3 ro = vec3(.5 * sin(uT * .23), .3 * cos(uT * .19) - .25, 4.), rd = normalize(vec3(p, .5) - ro);
  float t = (1.02 - ro.z) / rd.z, ti = .030 / -rd.z;
  vec4 H;
  vec3 q;
  float pt = t;
  bool hit = false;
  for (int i = 0; i < 52; i++) {
    q = ro + rd * t;
    vec2 m = mpv(q, S, H);
    if (m.x < 0.) {
      hit = true;
      break;
    }
    if (q.z < -.35) break;
    pt = t;
    t += ti;
  }
  for (int i = 0; i < 6; i++) {
    float m = (pt + t) * .5;
    q = ro + rd * m;
    if (mpv(q, S, H).x < 0.)
      t = m;
    else
      pt = m;
  }
  q = ro + rd * t;
  vec4 H0;
  float h = mpv(q, S, H0).y;
  float e = .006;
  vec4 HH;
  float a = mpv(q, S, HH).x;
  vec3 n = normalize(vec3(mpv(q + vec3(e, 0, 0), S, HH).x - a, mpv(q + vec3(0, e, 0), S, HH).x - a, e * 1.));
  if (!(q.z > h - .10)) n = normalize(vec3(H0.xy, .02));
  vec3 L = normalize(vec3(-.5 + .4 * sin(uT * .4), .7, .8));
  float df = max(dot(n, L), 0.);
  vec3 r = reflect(rd, n);
  float en = smoothstep(-.2, .9, r.y) * .55 +
             pow(max(dot(r, normalize(vec3(-.4, .55, .75))), 0.), 18.) * 2.2 +
             pow(max(dot(r, normalize(vec3(.7, -.1, .7))), 0.), 10.) * .7 + .12;
  en *= .8 + .3 * vn(H0.xy * vec2(3., 60.));
  float dp = sat((h - q.z) * 1.5);
  vec3 g = cx(vec3(1., .67, .24), int(mod(H0.z + H0.w * 2., 2.)) + 1);
  vec3 c = g * (df * .38 + en * .95) * mix(1., .16, dp);
  c += cx(vec3(1., .36, .07), 0) * pow(dp, 1.4) * 1.5;
  if (!hit) c = cx(vec3(1., .40, .10), 0) * 1.5;
  c *= mix(.5, 1.15, sat(h * 1.2 + .25));
  return tone(c * 1.2);
}
`,
);

fxd(
  'bricks',
  'Bricks with moving light',
  '3D illusions',
  {
    flow: 1,
    q: 0.6,
    ks: [
      ['Light', 0.6],
      ['Brick size', 0.5],
    ],
  },
  `
vec3 bk(vec2 p) {
  vec2 g = p * vec2(2.5, 6.4);
  float row = floor(g.y);
  g.x += .5 * mod(row, 2.) + (h1(row) - .5) * .10;
  vec2 id = vec2(floor(g.x), row), f = fract(g);
  vec2 e2 = min(f, 1. - f) / vec2(2.5, 6.4);
  float d = min(e2.x, e2.y);
  vec2 cr = max(.022 - e2, 0.);
  d -= length(cr) * .55;
  d += (vn(p * 34.) - .5) * .010 + (vn(p * 90.) - .5) * .004;
  float n = h1(id);
  float b = smoothstep(.007, .024, d);
  float rough = fbm(p * vec2(20., 26.)) * .55 + vn(p * 110.) * .16;
  float pit = smoothstep(.70, .86, vn(p * 26. + n * 20.));
  return vec3(b * (1. + (n - .5) * .55) +
                  b * ((f.x - .5) * (h1(id + 9.) - .5) + (f.y - .5) * (h1(id + 5.) - .5)) * .5 +
                  rough * mix(.42, .42, b) - pit * b * .40,
              b, n);
}
vec3 fx(vec2 p, vec2 uv) {
  p *= mix(1.7, .65, uK.y);
  float e = .0045;
  vec3 a = bk(p);
  float hx = bk(p + vec2(e, 0)).x - a.x, hy = bk(p + vec2(0, e)).x - a.x;
  float R = .020;
  vec3 n = normalize(vec3(-hx * R, -hy * R, e));
  vec3 alb = mix(vec3(.36, .115, .065), vec3(.56, .23, .13), a.z);
  alb = mix(alb, vec3(.24, .085, .07), step(.82, a.z));
  alb *= .62 + .75 * fbm(p * 9. + a.z * 20.);
  alb = mix(vec3(.40, .375, .34) * (.65 + .6 * vn(p * 40.)), alb, a.y);
  vec3 c = alb * .045;
  float W = uAsp * mix(1.7, .65, uK.y), Y = mix(1.7, .65, uK.y);
  for (int i = 0; i < 3; i++) {
    float f = float(i);
    vec3 L = vec3(sin(uT * (.42 + f * .13) + f * 2.1) * W * .92,
                  cos(uT * (.53 + f * .11) + f * 1.3) * Y * .75, .34 + .10 * sin(uT * .7 + f));
    vec3 l = L - vec3(p, a.x * R);
    float d = length(l);
    l /= d;
    float at = 1. / (1. + d * d * 3.4);
    float sh = 1.;
    for (int k = 1; k < 5; k++) {
      float s = float(k) * .018;
      float hh = bk(p + l.xy * s).x * R;
      sh = min(sh, sat((a.x * R + l.z * s - hh) * 95. + .75));
    }
    vec3 lc = cx(i == 0 ? vec3(1., .72, .42) : i == 1 ? vec3(.35, .62, 1.) : vec3(1., .35, .62), i);
    float df = max(dot(n, l), 0.);
    float sp = pow(max(dot(normalize(l + vec3(0, 0, 1)), n), 0.), 22.);
    c += lc * (alb * df * 3.6 + sp * .22 * a.y) * at * sh * (.35 + uK.x * 1.5) * (1. + uBeat * .7);
  }
  return tone(c * 1.25);
}
`,
);

fxd(
  'tunnel',
  'Neon hallway',
  '3D illusions',
  { q: 0.9, ks: [['Speed', 0.5]] },
  `
vec3 wall(vec3 q, vec3 n, out float gl) {
  float z = q.z;
  float id = floor(z / 2.4 + .5);
  float dz = abs(z - id * 2.4);
  vec3 nc = cx(mix(vec3(1., .10, .62), vec3(.05, .72, 1.), .5 + .5 * sin(id * 1.3)), int(mod(id, 3.)));
  vec2 w = n.x != 0. ? vec2(z, q.y) : vec2(z, q.x);
  float on = .75 + .25 * sin(uT * 3. - id * 1.1) + uBeat * .6;
  float fl = step(.03, h1(vec2(id, floor(uT * 14.))));
  vec3 c = nc * (exp(-dz * 30.) * 2.9 + exp(-dz * 5.5) * .20) * on * fl;
  c += vec3(1.) * exp(-dz * dz * 2600.) * 1.5 * on * fl;
  vec2 g = abs(fract(w * vec2(.8333, 1.5)) - .5);
  float ln = smoothstep(.485, .497, max(g.x, g.y));
  float tx = .55 + .5 * vn(w * vec2(3., 40.));
  vec3 base = vec3(.020, .024, .036) * tx;
  c += base;
  c *= 1. - ln * .72;
  gl = mix(.18, .62, step(.5, -n.y)) * (.6 + .6 * vn(w * 8.));
  float e = max(1.35 - abs(q.x), 1. - abs(q.y));
  c += cx(vec3(.15, .35, 1.), 0) * exp(-e * 26.) * .22;
  return c;
}
float box(vec3 ro, vec3 rd, out vec3 n) {
  vec2 s = sign(rd.xy);
  vec2 t = (s * vec2(1.35, 1.) - ro.xy) / (rd.xy + vec2(1e-6));
  if (t.x < t.y) {
    n = vec3(-s.x, 0, 0);
    return t.x;
  }
  n = vec3(0, -s.y, 0);
  return t.y;
}
vec3 fx(vec2 p, vec2 uv) {
  float sp = mix(.6, 4.2, uK.x);
  vec3 ro = vec3(.32 * sin(uT * .35), .16 * sin(uT * .52) - .12, uT * sp), rd = normalize(vec3(p, 1.15));
  rd.xy = rot(.10 * sin(uT * .24)) * rd.xy;
  rd.xz = rot(.12 * sin(uT * .3)) * rd.xz;
  vec3 n, n2;
  float t = box(ro, rd, n);
  vec3 q = ro + rd * t;
  float g, g2;
  vec3 c = wall(q, n, g);
  float fr = mix(g, 1., pow(1. - abs(dot(rd, n)), 4.));
  vec3 r = reflect(rd, n);
  r = normalize(r + (vec3(vn(q.zx * 9.), vn(q.zy * 9.), 0.5) - .5) * .010);
  float t2 = box(q + n * .001, r, n2);
  vec3 q2 = q + r * t2;
  c += wall(q2, n2, g2) * fr * .85 * exp(-t2 * .09);
  float fg = 1. - exp(-t * .055);
  c = mix(c, cx(vec3(.30, .10, .62), 1) * .34, fg * .8);
  c += cx(vec3(.75, .65, 1.), 2) * .010 / (dot(p, p) + .02) * .5;
  return tone(c * 1.35);
}
`,
);

fxd(
  'mirror',
  'Infinity mirror',
  '3D illusions',
  {
    q: 1,
    ks: [
      ['Depth', 0.6],
      ['Lights', 0.5],
    ],
  },
  `
vec3 fx(vec2 p, vec2 uv) {
  vec2 hs = vec2(uAsp, 1.) * .955 / uScale;
  vec3 c = vec3(0);
  vec2 sw = vec2(sin(uT * .31), cos(uT * .25)) * .085;
  float N = floor(mix(18., 56., uK.y));
  for (int i = 0; i < 26; i++) {
    float z = float(i) * mix(.10, .42, uK.x);
    float s = 1. / (1. + z);
    vec2 q = p - sw * z * s * 2.4;
    vec2 b = hs * s;
    vec2 r = abs(q) - b;
    float d = length(max(r, 0.)) + min(max(r.x, r.y), 0.);
    d = abs(d);
    vec2 k = q / b;
    float per;
    if (abs(k.x) > abs(k.y))
      per = k.x > 0. ? .25 + .125 * (1. - k.y) : .75 + .125 * (1. + k.y);
    else
      per = k.y > 0. ? .125 * (1. + k.x) : .5 + .125 * (1. - k.x);
    float lp = per * N * 4. * .5;
    float bd = abs(fract(lp) - .5);
    float idx = floor(lp);
    float w = .0085 * s + .0008;
    float led = exp(-d * d / (w * w)) * smoothstep(.46, .10, bd);
    float gl = exp(-d / (w * 3.2)) * .34 + exp(-d / (w * 12.)) * .09;
    float ch = .35 + .65 * pow(.5 + .5 * sin(idx * .42 - uT * 3.4 + float(i) * .5), 2.);
    vec3 cc = uPal < .5 ? hsv(per * 1.0 + float(i) * .028 - uT * .07) : pal3(per + float(i) * .04 - uT * .07);
    cc = mix(cc, vec3(1), .12);
    float at = pow(.875, float(i));
    c += (cc * (led * 2.3 + gl * 1.2) * ch + vec3(1.) * led * ch * .9) * at * (1. + uBeat * .9);
  }
  vec2 fr = abs(p) - hs;
  float f = max(fr.x, fr.y);
  c = mix(c, vec3(.02) + c * .15, smoothstep(.006, .012, f));
  return tone(c * 1.25);
}
`,
);

fxd(
  'boxes',
  'Deep shelves',
  '3D illusions',
  {
    q: 1,
    ks: [
      ['Shelves', 0.45],
      ['Depth', 0.55],
    ],
  },
  `
float bx(vec3 h, vec3 L, vec2 b) {
  float k = -h.z / (L.z - h.z);
  vec2 s = abs(h.xy + (L.xy - h.xy) * k) - b;
  float w = .006 + .10 * -h.z;
  return smoothstep(w, -w, s.x) * smoothstep(w, -w, s.y);
}
vec3 fx(vec2 p, vec2 uv) {
  float n = floor(mix(1., 4.6, uK.x)) + 0.;
  float ny = max(1., n), nx = max(1., floor(ny * uAsp * .92 + .5));
  vec2 full = vec2(2. * uAsp, 2.) / uScale, cs = full / vec2(nx, ny);
  vec2 g = (p + full * .5) / cs;
  vec2 id = clamp(floor(g), vec2(0), vec2(nx - 1., ny - 1.));
  vec2 cc = (id + .5) * cs - full * .5, l = p - cc;
  float fw = .055 * min(cs.x, cs.y);
  vec2 b = cs * .5 - fw;
  float D = mix(.18, 1.15, uK.y) * min(cs.x, cs.y) * 1.1;
  vec3 eye = vec3(.25 * sin(uT * .2), .12 * cos(uT * .23), 4.6), rd = normalize(vec3(p, 0.) - eye);
  vec3 h, nn;
  float ao = 1.;
  vec3 al;
  float sph = 0.;
  float R = min(b.x, b.y) * .44;
  vec3 sc = vec3((h1(id + 2.) - .5) * b.x * .5, -b.y + R, -D * .52);
  float hop = abs(sin(uT * (1.1 + h1(id) * .7) + h1(id) * 6.));
  sc.y += hop * (b.y - R) * .75 * (.35 + h1(id + 7.) * .6 + uBeat * .4);
  vec2 a = abs(l) - b;
  if (max(a.x, a.y) > 0.) {
    h = vec3(l, 0);
    nn = vec3(0, 0, 1);
    al = vec3(.80, .78, .75);
    float bv = smoothstep(.012, .0, max(a.x, a.y));
    nn = normalize(nn - bv * .7 * (a.x > a.y ? vec3(sign(l.x), 0, 0) : vec3(0, sign(l.y), 0)));
  } else {
    vec3 o = vec3(l, 0);
    vec2 tw = (sign(rd.xy) * b - l) / (rd.xy + 1e-6);
    float tz = D / -rd.z;
    float t = min(min(tw.x, tw.y), tz);
    h = o + rd * t;
    nn = t == tz ? vec3(0, 0, 1) : t == tw.x ? vec3(-sign(rd.x), 0, 0) : vec3(0, -sign(rd.y), 0);
    al = mix(vec3(.72, .70, .68), cx(hsv(h1(id) * .9) * .55 + .35, int(mod(id.x + id.y, 3.))),
             step(.5, nn.z) * .85);
    vec3 c0 = o - sc;
    float bb1 = dot(c0, rd), cc1 = dot(c0, c0) - R * R, ds = bb1 * bb1 - cc1;
    if (ds > 0.) {
      float ts = -bb1 - sqrt(ds);
      if (ts > 0. && ts < t) {
        h = o + rd * ts;
        nn = (h - sc) / R;
        sph = 1.;
        al = cx(hsv(fract(h1(id) * .9 + .5)) * .8 + .12, int(mod(id.x + id.y + 1., 3.)));
      }
    }
    vec3 e = vec3(b - abs(h.xy), h.z + D);
    if (sph < .5) {
      ao = (.45 + .55 * sat(e.x / (b.x * .5) + step(.5, abs(nn.x)))) *
           (.45 + .55 * sat(e.y / (b.y * .5) + step(.5, abs(nn.y)))) *
           (.40 + .60 * sat(e.z / (D * .6) + step(.5, nn.z)));
      ao *= 1. - .6 * smoothstep(R * 1.6, R * .7, length(h - sc));
    }
  }
  vec3 c = al * ao * .10;
  for (int i = 0; i < 2; i++) {
    float f = float(i);
    vec3 Lw = vec3(sin(uT * (.55 + f * .17) + f * 2.6) * full.x * .46,
                   cos(uT * (.43 + f * .2) + f) * full.y * .40, .62 + .2 * sin(uT * .4 + f * 2.));
    vec3 L = Lw - vec3(cc, 0.);
    vec3 ld = L - h;
    float d = length(ld);
    ld /= d;
    float s = h.z < -.001 ? bx(h, L, b) : 1.;
    if (sph < .5 && h.z < -.001) {
      vec3 c0 = h - sc;
      float bb1 = dot(c0, ld), q = length(c0 - bb1 * ld);
      if (bb1 < 0.) s *= smoothstep(R * .82, R * 1.12, q);
    }
    vec3 lc = i == 0 ? cx(vec3(1., .80, .55), 2) * 1.2 : cx(vec3(.42, .62, 1.), 1);
    c += al * lc * max(dot(nn, ld), 0.) * s * mix(.6, 1., ao) * 3.1 / (1. + d * d * 1.25) * (1. + uBeat * .5);
    if (sph > .5) c += lc * pow(max(dot(reflect(-ld, nn), -rd), 0.), 60.) * s * 1.4;
  }
  return tone(c * 1.25);
}
`,
);

fxd(
  'gears',
  'Gold clockwork',
  '3D illusions',
  { flow: 1, q: 0.85, ks: [['Size', 0.5]] },
  `
vec4 gear(vec2 q, float R, float N, float a, float sd) {
  float r = length(q), an = atan(q.y, q.x) + a;
  float tt = clamp(cos(an * N) * 1.9, -1., 1.);
  float d = r - R - .050 * tt * (R + .45);
  float ns = 4. + floor(h1(sd) * 3.);
  float sp = abs(fract(an / TAU * ns) - .5) * TAU / ns * r;
  float cut = max(max(r - R * .72, R * .34 - r), -(sp - .055));
  cut = max(max(r - R * .74, R * .32 - r), .062 - sp);
  d = max(d, -cut);
  float hole = R * .10 - r;
  d = max(d, hole);
  float ri = smoothstep(.012, .0, abs(r - R * .82) - .012) * .5;
  float hub = smoothstep(R * .245, R * .225, r);
  return vec4(d, ri, hub, an - a);
}
vec4 lay(vec2 p, float sc, float dir, float sd, out vec2 ce) {
  p *= sc;
  vec2 b = floor(p + .5);
  float best = 9.;
  vec4 g = vec4(9, 0, 0, 0);
  for (int j = -1; j <= 1; j++)
    for (int i = -1; i <= 1; i++) {
      vec2 c = b + vec2(i, j);
      vec2 q = p - c;
      if (dot(q, q) > .45) continue;
      float od = mod(c.x + c.y, 2.);
      float N = 16.;
      float a = (od < .5 ? 1. : -1.) * uT * .35 * dir + od * PI / N;
      vec4 k = gear(q, .452, N, a, h1(c + sd) * 50.);
      if (k.x < best) {
        best = k.x;
        g = k;
        ce = q;
      }
    }
  g.x /= sc;
  return g;
}
float hh(vec4 g, float w) {
  return smoothstep(.0, w, -g.x) * (1. + g.z * .55) - g.y * .35;
}
vec3 metal(vec2 p, float sc, float dir, float sd, vec3 tint, out float m) {
  vec2 ce, c1;
  vec4 g = lay(p, sc, dir, sd, ce);
  m = smoothstep(.003, -.003, g.x);
  float e = .0035, w = .020;
  float a = hh(g, w);
  float hx = hh(lay(p + vec2(e, 0), sc, dir, sd, c1), w) - a,
        hy = hh(lay(p + vec2(0, e), sc, dir, sd, c1), w) - a;
  vec3 n = normalize(vec3(-hx, -hy, e * 42.));
  float an = atan(ce.y, ce.x);
  float br = vn(vec2(length(ce) * 150., 3. + sd)) * .6 + vn(vec2(length(ce) * 60., 9.)) * .4;
  float ani = pow(abs(cos(an - uT * .12 - .7)), 14.) * .95 + pow(abs(cos(an - uT * .12 + .75)), 26.) * .6;
  vec3 r = reflect(vec3(0, 0, -1), n);
  vec3 L = normalize(vec3(-.5, .75, .65));
  float env = .20 + .55 * smoothstep(-.3, .9, r.y * .8 + r.x * -.35) + 2.3 * pow(max(dot(r, L), 0.), 14.) +
              ani * (.55 + .7 * br);
  env *= .72 + .45 * br;
  return tint * env + vec3(1., .95, .85) * pow(max(dot(r, L), 0.), 60.) * .9;
}
vec3 fx(vec2 p, vec2 uv) {
  float s = mix(2.1, .75, uK.x);
  vec3 c = vec3(.030, .022, .018) * (.6 + .8 * fbm(p * 7.));
  float m;
  vec2 q = p + vec2(.21, .13);
  vec2 z;
  vec3 a = metal(q, s * .62, -.6, 3., cx(vec3(.42, .24, .12), 0), m);
  float s0 = smoothstep(-.05, .10, lay(q + vec2(.05, .075), s * .62, -.6, 3., z).x);
  c *= mix(.35, 1., s0);
  c = mix(c, a * .60, m);
  vec4 u = lay(p + vec2(.055, .085), s, 1., 0., z);
  float s1 = smoothstep(-.055, .085, u.x);
  c *= mix(.22, 1., s1);
  vec3 b = metal(p, s, 1., 0., cx(vec3(1., .72, .32), 1), m);
  c = mix(c, b, m);
  vec2 q2 = p * 1. + vec2(-.27 / s * 1.0, .23 / s);
  vec4 u2 = lay(q2 + vec2(.03, .05), s * 2., -2., 7., z);
  float keep = step(.62, h1(floor(q2 * s * 2. + .5) + 31.));
  vec2 ci = floor(q2 * s * 2. + .5);
  keep = step(.60, h1(ci + 31.));
  float s2 =
      mix(1., smoothstep(-.03, .05, u2.x), step(.60, h1(floor((q2 + vec2(.03, .05)) * s * 2. + .5) + 31.)));
  c *= mix(.45, 1., s2);
  vec3 d = metal(q2, s * 2., -2., 7., cx(vec3(.86, .88, .92), 2), m);
  c = mix(c, d, m * keep);
  return tone(c * 1.35 * (1. + uBeat * .25));
}
`,
);

fxd(
  'behind',
  'Something behind the wall',
  '3D illusions',
  { flow: 1, q: 0.75, ks: [['How far', 0.6]] },
  `
float cap(vec2 p, vec2 a, vec2 b, float r) {
  vec2 q = p - a, d = b - a;
  return length(q - d * clamp(dot(q, d) / dot(d, d), 0., 1.)) - r;
}
float hand(vec2 p, float cu, float fl) {
  p.x *= fl;
  float d = length(p * vec2(1., .86) - vec2(0, -.06)) - .155;
  float k = .045;
  float s = 1. - cu * .35;
  d = sm(d, cap(p, vec2(-.115, .06), vec2(-.185, .30 * s), .034), k);
  d = sm(d, cap(p, vec2(-.04, .09), vec2(-.062, .385 * s), .037), k);
  d = sm(d, cap(p, vec2(.038, .09), vec2(.055, .375 * s), .036), k);
  d = sm(d, cap(p, vec2(.108, .05), vec2(.165, .285 * s), .031), k);
  d = sm(d, cap(p, vec2(-.11, -.08), vec2(-.285, .075 * s), .040), k);
  return d;
}
float face(vec2 p) {
  float d = length(p * vec2(1.18, .88)) - .30;
  return d;
}
float st(float d, float s) {
  d = max(d, 0.);
  return 1. / (1. + pow(d * s, 1.55));
}
float ev(float i, out vec2 c, out float k) {
  float per = 5.2, o = i * 1.73;
  float t = uT / per + o;
  k = floor(t);
  float f = fract(t);
  vec3 h = h3(vec3(k, i, 2.));
  c = vec2((h.x * 2. - 1.) * max(uAsp - .45, .1), (h.y * 2. - 1.) * .55) / uScale;
  float a = smoothstep(.0, .22, f) * smoothstep(1., .74, f);
  return a * (.86 + .14 * sin(uT * 5. + i * 3.));
}
float H(vec2 p) {
  float h = 0.;
  for (int i = 0; i < 4; i++) {
    float fi = float(i);
    vec2 c;
    float k;
    float a = ev(fi, c, k);
    if (a < .002) continue;
    vec3 r = h3(vec3(k, fi, 8.));
    vec2 q = p - c - vec2(sin(uT * .8 + fi), cos(uT * .6 + fi)) * .05;
    q = rot((r.x - .5) * 1.1) * q;
    q /= 1.25;
    if (r.y < .70 || i == 0) {
      float d = hand(q, .5 + .5 * sin(uT * 1.4 + fi * 2.), r.z < .5 ? -1. : 1.);
      h += a * (.62 * st(d, 6.5) + .42 * st(d, 22.));
    } else {
      float d = face(q);
      float f = st(d, 4.5) * .75;
      f += .30 * st(length((q - vec2(0, -.015)) * vec2(1.7, .75)) - .035, 15.);
      f += .16 * st(length((q - vec2(0, .13)) * vec2(.62, 2.3)) - .07, 14.);
      f -= .26 *
           exp(-dot((q - vec2(-.105, .055)) * vec2(1., 1.4), (q - vec2(-.105, .055)) * vec2(1., 1.4)) * 190.);
      f -= .26 *
           exp(-dot((q - vec2(.105, .055)) * vec2(1., 1.4), (q - vec2(.105, .055)) * vec2(1., 1.4)) * 190.);
      vec2 m = (q - vec2(0, -.165)) * vec2(1., 1.1 - .35 * sin(uT * 2.));
      f -= .34 * exp(-dot(m, m) * 150.);
      h += a * f;
    }
  }
  return h;
}
vec3 fx(vec2 p, vec2 uv) {
  float e = .006;
  float a = H(p), b = H(p + vec2(e, 0)), c1 = H(p + vec2(0, e));
  float s = mix(.12, .42, uK.x) * (1. + uBeat * .4);
  vec2 g = vec2(b - a, c1 - a) / e * s;
  float gn = length(g);
  float wr = (vn(vec2(dot(p, normalize(g + 1e-4)) * 7., dot(p, vec2(-g.y, g.x) / (gn + 1e-4)) * 44.)) - .5) *
             smoothstep(.15, 1.1, gn) * .10;
  float gr = (vn(p * 85.) - .5) * .035 + (vn(p * 190.) - .5) * .03;
  vec3 n = normalize(vec3(-g + vec2(gr, -gr) * .6 + wr, 1.));
  vec3 L = normalize(vec3(-.62, .66, .62));
  float df = max(dot(n, L), 0.);
  vec3 h2 = normalize(L + vec3(0, 0, 1));
  float sp = pow(max(dot(n, h2), 0.), 42.);
  float rim = pow(1. - n.z, 1.6);
  vec3 al = cx(vec3(.86, .84, .80), 2);
  vec3 c = al * (.10 + .92 * df) * mix(1., .80, rim) + vec3(1.) * sp * .22 * smoothstep(.02, .5, gn + .1);
  float ao = sat(1. - (H(p + vec2(-.03, .035)) - a) * s * 3.);
  c *= mix(.62, 1., ao);
  c *= .92 + .10 * vn(p * 2.);
  return tone(c * 1.12);
}
`,
);

fxd(
  'balls',
  'Mirror balls',
  '3D illusions',
  { q: 0.8, ks: [['Size', 0.5]] },
  `
vec4 sb(int i) {
  float f = float(i);
  vec3 h = h3(vec3(f, 4., 9.));
  float a = f * 2.399 + uT * (.22 + h.x * .18);
  float r = .35 + .62 * sqrt(f / 11.) * 1.25;
  return vec4(cos(a) * r * max(uAsp * .72, .6), sin(a * 1.0 + h.y) * r * .72 + .10 * sin(uT * .9 + f),
              sin(a * .7 + h.z * 6.) * .75, mix(.14, .40, uK.x) * (.65 + .8 * h.y) * (1. + uBeat * .12));
}
vec3 en(vec3 d) {
  float y = d.y;
  vec3 c = mix(cx(vec3(.05, .05, .09), 0) * .5, cx(vec3(.26, .30, .46), 0) * .9, smoothstep(-.02, -.75, y));
  c = mix(c, mix(vec3(.95, .96, 1.), cx(vec3(.22, .36, .80), 0), smoothstep(.02, .65, y)),
          smoothstep(-.03, .03, y));
  c *= .85;
  float a = atan(d.x, d.z);
  c += cx(vec3(1., .95, .88), 2) * smoothstep(.10, .07, abs(y - .62)) * smoothstep(.95, .85, abs(a + .4)) *
       2.4;
  c += cx(vec3(.10, .55, 1.), 0) * smoothstep(.34, .28, abs(a - 1.75)) * smoothstep(.75, .6, abs(y)) * 1.9;
  c += cx(vec3(1., .14, .52), 1) * smoothstep(.30, .24, abs(a + 1.95)) * smoothstep(.75, .6, abs(y)) * 1.9;
  c += cx(vec3(1., .55, .15), 1) * smoothstep(.12, .05, abs(y + .42)) * .35;
  c += vec3(1.) * smoothstep(.17, .13, abs(a - .55)) * smoothstep(.35, .30, abs(y - .1)) * .9;
  return c;
}
vec3 fx(vec2 p, vec2 uv) {
  vec3 ro = vec3(0, 0, 3.4), rd = normalize(vec3(p, -2.7));
  vec3 c = vec3(0), th = vec3(1);
  for (int b = 0; b < 4; b++) {
    float t = 99.;
    vec4 S = vec4(0);
    for (int i = 0; i < 12; i++) {
      vec4 s = sb(i);
      vec3 o = ro - s.xyz;
      float B = dot(o, rd), C = dot(o, o) - s.w * s.w, D = B * B - C;
      if (D > 0.) {
        float k = -B - sqrt(D);
        if (k > .001 && k < t) {
          t = k;
          S = s;
        }
      }
    }
    if (t > 90.) {
      c += th * (b == 0 ? cx(vec3(.05, .09, .24), 0) * (.25 + .85 * exp(-dot(p, p) * .55)) : en(rd));
      break;
    }
    vec3 q = ro + rd * t, n = (q - S.xyz) / S.w;
    float fr = .80 + .20 * pow(1. - max(dot(n, -rd), 0.), 5.);
    th *= fr * vec3(.97, .98, 1.);
    rd = reflect(rd, n);
    ro = q + n * .002;
  }
  return tone(c * 1.35);
}
`,
);

fxd(
  'curtain',
  'Velvet curtain',
  '3D illusions',
  {
    q: 0.9,
    ks: [
      ['Open', 0.0],
      ['Wind', 0.4],
    ],
  },
  `
vec3 fold(float u, float y, float w) {
  float s = u * TAU;
  float k = .62 + .38 * sin(floor(u) * 2.4);
  float n = (tn(vec2(u * 1.7, y * .5 + 3.)) - .5) * .9;
  float a = s + n * 2.2 + sin(y * 1.4 + u * 2. + uT * .9 * w) * .32 * w;
  float h = (.5 + .5 * cos(a)) * k;
  h = pow(h, .72);
  float h2 = .18 * (.5 + .5 * cos(a * 2.3 + n * 5. + y));
  return vec3(h + h2, a, k);
}
vec3 fx(vec2 p, vec2 uv) {
  float W = uAsp / uScale, Y = 1. / uScale;
  float au = smoothstep(.55, .95, sin(uT * .22)) * step(uK.x, .01);
  float op = clamp(uK.x + au, 0., 1.) * .78;
  float w = .3 + uK.y * 1.4;
  float sx = p.x < 0. ? -1. : 1.;
  float ax = abs(p.x);
  float edge = op * W * (1. - .10 * smoothstep(-Y, Y, p.y) + .035 * sin(p.y * 2. + uT * .8) * w);
  float yb = -Y * .90;
  vec3 c;
  vec3 sp = vec3(0);
  {
    vec2 q = p - vec2(0, .55 * Y);
    float cone = smoothstep(.62, .0, abs(q.x) / (1.25 * Y - q.y * .9 + .2));
    float fl = smoothstep(-.52 * Y, -.62 * Y, p.y);
    sp = cx(vec3(1., .86, .62), 2) *
         (cone * .20 * (.7 + .6 * fbt(p * 2. + uT * .12)) +
          fl * exp(-pow(length((p - vec2(0, -.80 * Y)) * vec2(.9, 3.4)), 2.) * 2.6) * .95);
    sp += vec3(.05, .02, .02) * fl * (.5 + .5 * step(.5, fract(p.x * 3. / (1.4 - p.y))));
  }
  if (ax < edge)
    c = sp;
  else {
    float d = (ax - edge) / max(W - edge, .05);
    float N = mix(4.2, 5.4, op) * max(W, .6) / 1.78 * 1.25;
    float u = d * N * 1.4 + sx * .37 + 3.;
    vec3 f = fold(u, p.y, w);
    float e = .012;
    float fx1 = fold(u + e * 3., p.y, w).x;
    float dd = (fx1 - f.x) / (e * 3.) * N * 1.4 / max(W - edge, .05) * .105 * sx;
    float fy = (fold(u, p.y + e, w).x - f.x) / e * .10;
    vec3 n = normalize(vec3(-dd, -fy, 1.));
    vec3 L = normalize(vec3(-.35, .55, .75));
    float df = max(dot(n, L), 0.);
    float rim = pow(1. - n.z, 1.35);
    float ao = smoothstep(-.05, .85, f.x);
    float nap = .85 + .3 * vn(vec2(p.x * 160., p.y * 60.));
    vec3 al = cx(vec3(.62, .012, .028), 0);
    c = al * (df * .85 + .10) * mix(.10, 1., ao) * nap +
        cx(vec3(1., .16, .15), 1) * rim * ao * .62 * nap * (.4 + .6 * max(n.y * .5 + .6 + n.x * -.4, 0.));
    c *= .62 + .45 * smoothstep(-Y, Y, p.y);
    float hem = p.y - (-Y * .93 + .012 * sin(f.y) + .015 * sin(p.x * 3. + uT * w));
    vec3 gd = cx(vec3(1., .70, .24), 2);
    float tas = .45 + .55 * abs(sin(p.x * 95. + f.y * .8));
    float gb = smoothstep(.055, .05, hem) * smoothstep(-.06, -.055, hem);
    c = mix(c, gd * (.22 + .9 * df * ao) * tas * (1.1), gb);
    float br = smoothstep(.018, .012, abs(hem - .072));
    c = mix(c, gd * (.3 + 1.2 * df * ao) * (.7 + .5 * sin(p.x * 120. + p.y * 60.)), br);
    c = mix(c, sp * .6, smoothstep(-.055, -.062, hem));
    c *= mix(1., .35, smoothstep(.10, .0, ax - edge) * step(.01, op) * .6);
  }
  {
    float q = p.x / W * 3.;
    float cell = fract(q + .5) - .5;
    float id = floor(q + .5);
    float sag = .46 * Y + .17 * Y * (4. * cell * cell) + .010 * sin(uT * .9 + id) * w;
    float s = p.y - sag;
    if (s > 0.) {
      float k = (1. - 4. * cell * cell);
      float rr = length(vec2(cell * 1.15, (Y * 1.08 - p.y) / Y * 1.1));
      float a = rr * 31. + tn(vec2(q * 3., p.y * 3.)) * 1.8;
      float h = .5 + .5 * cos(a);
      float e = .01;
      vec3 n = normalize(vec3(-cell * .9 * sin(a) * -1., sin(a) * .95, 1.));
      float df = max(dot(n, normalize(vec3(-.3, .7, .7))), 0.);
      float rim = pow(1. - n.z, 1.3);
      vec3 v = cx(vec3(.60, .010, .026), 0) * (df * .95 + .08) * (.25 + .75 * h) +
               cx(vec3(1., .16, .15), 1) * rim * h * .5;
      v *= .55 + .5 * k;
      float gb = smoothstep(.060, .052, s);
      v = mix(v, cx(vec3(1., .70, .24), 2) * (.25 + .9 * df) * (.45 + .55 * abs(sin(p.x * 95.))), gb);
      c = v;
    } else
      c *= 1. - .62 * exp(s * 9.);
  }
  return tone(c * 1.7);
}
`,
);

fxd(
  'flip',
  'Flip wall',
  '3D illusions',
  { flow: 1, q: 1, ks: [['Tile size', 0.5]] },
  `
vec3 fc(vec2 id, float k) {
  return uPal < .5 ? mix(hsv(fract(k * .29 + id.x * .016 + id.y * .026 + .04 * h1(id))), vec3(1.), .08)
                   : pal3(k * .31 + id.x * .02 + id.y * .03 + .05 * h1(id));
}
vec3 fx(vec2 p, vec2 uv) {
  float S = mix(7.5, 2.2, uK.x);
  vec2 g = p * S;
  vec2 id = floor(g), f = fract(g) - .5;
  float per = 3.6, t = uT / per, k = floor(t);
  vec2 o = vec2(sin(k * 2.4) * uAsp, cos(k * 1.7)) * .8;
  float dl = length(id / S - o) * .50 + h1(id) * .14;
  float q = sat((fract(t) * per - dl) * .95);
  q = q * q * (3. - 2. * q);
  q += sin(q * PI * 3.) * .035 * (1. - q);
  float an = q * PI, c = cos(an), s = sin(an);
  const float E = 2.6, w = .468;
  vec3 col = vec3(.030, .030, .040);
  float den = c * E + f.x * s;
  float u = f.x * E / (abs(den) < 1e-4 ? 1e-4 : den), v = f.y * (E - u * s) / E;
  vec2 sf = f + vec2(.035, .055) * (.5 + 2. * s);
  float ds = max(abs(sf.x) - w * abs(c) - .01, abs(sf.y) - w);
  col *= mix(1., .25, smoothstep(.12, -.08, ds));
  if (abs(u) < w && abs(v) < w) {
    float bk1 = step(c, 0.);
    vec3 al = fc(id, k + bk1);
    vec3 n = vec3(-s, 0., c) * (c < 0. ? -1. : 1.);
    vec3 L = normalize(vec3(-.45, .45, .8));
    float df = max(dot(n, L), 0.);
    float e = w - max(abs(u), abs(v));
    float bv = smoothstep(.030, .004, e);
    vec3 h = normalize(L + vec3(-f * .25, 1.));
    float sp = pow(max(dot(n, h), 0.), 70.);
    float sw = pow(max(0., 1. - abs((f.x + f.y) * .9 - (q * 3.4 - 1.7))), 10.) * step(.02, s);
    col = al * (.20 + 1.02 * df) * (1. - bv * .30) + vec3(1.) * (sp * .50 * s + sw * .35) +
          al * bv * .25 * step(0., v - u);
    col *= .95 + .06 * vn(vec2(u, v) * 40.);
  }
  return tone(col * 1.3 * (1. + uBeat * .2));
}
`,
);

fxd(
  'chrome',
  'Liquid metal',
  'Liquid',
  {
    flow: 1,
    q: 0.85,
    ks: [
      ['Gold', 0.0],
      ['Ripples', 0.5],
    ],
  },
  `
float hm(vec2 p) {
  float t = uT * .22;
  vec2 q = p * .95;
  q += .55 * vec2(sin(q.y * 1.3 + t * 1.7), cos(q.x * 1.1 - t * 1.4));
  q += .32 * vec2(sin(q.y * 2.4 - t * 2.1 + 1.), cos(q.x * 2.6 + t * 1.8));
  q += mix(.02, .24, uK.y) * vec2(sin(q.y * 4.6 + t * 3.), cos(q.x * 4.2 - t * 2.6));
  return sin(q.x * 1.6 + t) * .5 + cos(q.y * 1.9 - t * .8) * .5 + .35 * sin((q.x + q.y) * 2.2 + t * 1.3);
}
vec3 sty(vec3 r) {
  float y = r.y * .5 + .5 + r.x * .12;
  vec3 c = mix(vec3(.015, .018, .03), vec3(.35, .40, .52), smoothstep(.0, .46, y));
  c = mix(c, vec3(.02, .022, .035), smoothstep(.455, .49, y));
  c = mix(c, vec3(1.25, 1.28, 1.35), smoothstep(.53, .66, y));
  c = mix(c, vec3(.42, .50, .68), smoothstep(.74, 1., y));
  c += vec3(1.5) * smoothstep(.12, .05, abs(r.x - .42)) * smoothstep(.25, .18, abs(r.y + .25)) * .7;
  c += vec3(1., .55, .75) * pow(max(dot(r, normalize(vec3(-.8, -.2, .5))), 0.), 7.) * .35 +
       vec3(.3, .65, 1.) * pow(max(dot(r, normalize(vec3(.8, .1, .4))), 0.), 6.) * .38;
  return c;
}
vec3 fx(vec2 p, vec2 uv) {
  float e = .004;
  float a = hm(p);
  vec2 g = vec2(hm(p + vec2(e, 0)) - a, hm(p + vec2(0, e)) - a) / e;
  vec3 n = normalize(vec3(-g * .62 * (1. + uBeat * .4), 1.));
  vec3 r = reflect(vec3(p * .10, -1.), n);
  r = normalize(r);
  vec3 c = sty(r);
  float fr = pow(1. - n.z, 2.5);
  c += fr * .25;
  vec3 au = mix(vec3(1.), vec3(1., .70, .28) * 1.12, uK.x);
  if (uPal > .5)
    c = mix(uC1, uC2, sat(lum(c))) * lum(c) * 1.4 + uC3 * pow(lum(c), 4.) * .4,
    c = mix(c, hsv(a * .3 + uT * .04) * lum(c) * 1.5, uRain);
  else
    c *= au;
  return tone(c * 1.15);
}
`,
);

fxd(
  'drip',
  'Dripping paint',
  'Liquid',
  { q: 0.9, ks: [['Thickness', 0.5]] },
  `
float front(float x, float t, float s, float Y) {
  float y = 9.;
  float lv = Y + .16 - t * .30 * Y;
  for (int k = 0; k < 3; k++) {
    float N = 3.2 + float(k) * 2.7;
    float xx = x * N + float(k) * 3.7 + s * 7.;
    float b = floor(xx);
    for (int i = -1; i <= 1; i++) {
      vec3 h = h3(vec3(b + float(i), s, float(k)));
      float cx1 = b + float(i) + .5 + (h.x - .5) * .5;
      float d = abs(xx - cx1) / N;
      float w = .040 + .040 * h.x;
      float ln =
          pow(max(t - .2 - h.z * 1.6, 0.), 1.55) * (.10 + .62 * h.y * h.y) * (1.15 - float(k) * .18) * Y;
      float by = lv - ln;
      y = sm(y, by + d * d / (w * w) * .115 * .9 - .0, .09);
    }
  }
  return y;
}
vec3 pc(float k) {
  return uPal < .5 ? mix(hsv(fract(k * .381 + .93)), vec3(1.), .06) * .92 : pal3(k * .334 + .02);
}
vec3 fx(vec2 p, vec2 uv) {
  float Y = 1. / uScale;
  float per = 5.6;
  float T = uT / per + .35;
  float k0 = floor(T);
  vec3 c = pc(k0 - 1.);
  float th = mix(.035, .13, uK.x);
  vec3 L = normalize(vec3(-.45, .72, .62));
  float gh = (vn(p * 3. + k0) - .5) * .02;
  vec3 bn = normalize(vec3((vn(p * 2.2 + 3.) - .5) * .12, (vn(p * 2.2 + 9.) - .5) * .12, 1.));
  for (int j = 0; j < 2; j++) {
    float kk = k0 + float(j) - 0.;
    float t = (T - k0 - float(j) * 1.) * per + (j == 0 ? 0. : 0.);
    if (t < 0.) break;
    t *= 1.02;
    float e = .005;
    float s = kk;
    float f = front(p.x, t, s, Y), fx1 = front(p.x + e, t, s, Y);
    float sl = (fx1 - f) / e;
    float d = (p.y - f) / sqrt(1. + sl * sl * .55);
    sl *= exp(-max(d, 0.) * 5.);
    float sh = smoothstep(-.10, .05, (p.y + .055 - front(p.x - .03, t, s, Y)) / sqrt(1. + sl * sl * .55));
    c *= mix(1., .45, sh * step(d, 0.));
    if (d > 0.) {
      float hh1 = 1. - exp(-d / th * 1.8);
      float bulge = exp(-pow((d - th * .55) / (th * .75), 2.));
      float gy =
          (exp(-d / th * 1.8) * 1.8 / th * .055 - (d - th * .55) / (th * th * .56) * 2. * bulge * .020);
      vec2 g = vec2(-sl, 1.) / sqrt(1. + sl * sl) * gy;
      float wv1 = (fbm(vec2(p.x * 3., p.y * .9 - t * .25) + s * 3.) - .5);
      g += vec2(vn(vec2(p.x * 7., p.y * .8 + s)) - .5, 0.) * .35;
      vec3 n = normalize(vec3(-g * 1.15, 1.));
      float df = max(dot(n, L), 0.);
      vec3 r = reflect(vec3(0, 0, -1), n);
      float sp = pow(max(dot(r, L), 0.), 70.) * 1.6 +
                 smoothstep(.60, .72, r.y) * smoothstep(.5, .3, abs(r.x + .1)) * .75 +
                 pow(max(dot(r, normalize(vec3(.7, -.3, .6))), 0.), 20.) * .18;
      float fr = pow(1. - n.z, 3.);
      c = pc(kk) * (.22 + .90 * df) + vec3(1.) * sp + fr * .12;
    }
  }
  return tone(c * 1.18);
}
`,
);

fxd(
  'oil',
  'Oil slick',
  'Liquid',
  { flow: 1, q: 0.8, ks: [['Swirl', 0.5]] },
  `
vec3 film(float d) {
  return pow(.5 + .5 * cos(TAU * (d * vec3(1., 1.24, 1.52) + vec3(.0, .03, .08))), vec3(1.25));
}
vec3 fx(vec2 p, vec2 uv) {
  float t = uT * .12;
  vec2 q = p * .85;
  for (int i = 0; i < 4; i++) {
    float f = float(i);
    vec2 w = vec2(fbt(q * 1.05 + vec2(t + f * 3., f)), fbt(q * 1.05 + vec2(f * 7., -t * 1.1))) - .5;
    q += vec2(w.y, -w.x) * (.55 + uK.x * 1.1);
  }
  float n = fbt(q * 1.4 + t * .3);
  float fine = fbt(q * 5. + vec2(t, 0.));
  float d = .42 + n * 1.35 + fine * .10 - p.y * .30 + .08 * sin(q.x * 3. + t * 6.);
  float e = .012;
  vec3 c = film(d);
  float th = smoothstep(.55, 1.15, d);
  c *= mix(.10, 1., th);
  c = mix(vec3(lum(c)), c, .72);
  c = c * .92 + vec3(.10, .09, .12);
  if (uPal > .5) c = mix(pal3(d * .42), c, .18);
  vec2 g = vec2(fbt((q + vec2(e, 0)) * 1.4 + t * .3) - n, fbt((q + vec2(0, e)) * 1.4 + t * .3) - n) / e;
  vec3 nn = normalize(vec3(-g * .22, 1.));
  float sp = pow(max(dot(reflect(vec3(0, 0, -1), nn), normalize(vec3(-.35, .5, .8))), 0.), 26.);
  c = c * (.72 + .5 * nn.y * .5 + .25) + vec3(1.) * sp * .55;
  return tone(max(c, 0.) * 1.22 * (1. + uBeat * .3));
}
`,
);

fxd(
  'soap',
  'Floating bubbles',
  'Liquid',
  { q: 1, ks: [['Size', 0.5]] },
  `
vec3 film(float d) {
  return pow(.5 + .5 * cos(TAU * (d * vec3(1., 1.24, 1.52) + vec3(.0, .03, .08))), vec3(1.2));
}
vec3 fx(vec2 p, vec2 uv) {
  vec3 c = cx(vec3(.03, .07, .17), 0) * (.35 + .9 * uv.y) * (.6 + .8 * fbt(p * .8 + uT * .03));
  float Y = 1. / uScale, W = uAsp / uScale;
  for (int i = 0; i < 17; i++) {
    float f = float(i);
    vec3 h = h3(vec3(f, 2., 6.));
    float sz = mix(.07, .40, uK.x) * (.35 + 1.1 * pow(h.x, 1.6)) * (f < 3. ? 1.35 : .9);
    float sp = .05 + .07 * h.y;
    float y = mix(-Y - sz * 1.3, Y + sz * 1.3, fract(h.z + uT * sp));
    float x = (fract(h.y * 7.3 + .37 * f) * 2. - 1.) * W * 1.02 + sin(uT * (.3 + h.x * .4) + f * 2.) * .14;
    vec2 q = (p - vec2(x, y));
    float wb =
        1. + .022 * sin(atan(q.y, q.x) * 2. + uT * 2.6 + f) + .013 * sin(atan(q.y, q.x) * 3. - uT * 3.3);
    q /= sz * wb;
    float r2 = dot(q, q);
    if (r2 > 1.) continue;
    float z = sqrt(1. - r2);
    vec3 n = vec3(q, z);
    float fr = .045 + .95 * pow(1. - z, 3.2);
    vec2 u = rot(uT * .15 + f) * q;
    float sw = fbt(u * 1.5 + vec2(uT * .09, f * 5.) + fbt(u * 2.2 - uT * .06) * 1.4);
    float th = .55 + sw * 2.1 + q.y * -.55 + (1. - z) * 1.3;
    vec3 fi = film(th);
    if (uPal > .5) fi = pal3(th * .4);
    vec3 r = reflect(vec3(0, 0, -1), n);
    float win = smoothstep(.17, .14, abs(r.x + .52)) * smoothstep(.20, .17, abs(r.y - .55)) *
                (1. - smoothstep(.012, .006, abs(r.x + .52))) * (1. - smoothstep(.014, .008, abs(r.y - .55)));
    vec3 r2v = vec3(-r.x, -r.y, r.z);
    float win2 = smoothstep(.12, .09, abs(r2v.x + .50)) * smoothstep(.13, .10, abs(r2v.y - .60));
    float al = smoothstep(1., .985, r2);
    c = mix(c, c * (1. - fr * .55), al);
    c += al * (fi * fr * 1.55 + fi * .085 + vec3(1.) * win * 1.05 + fi * win2 * .55 +
               vec3(.75, .9, 1.) * pow(fr, 3.) * .55);
  }
  return tone(c * 1.3 * (1. + uBeat * .25));
}
`,
);

fxd(
  'lamp',
  'Lava lamp',
  'Liquid',
  { q: 0.62, ks: [['Blobs', 0.5]] },
  `
float mpb(vec3 p) {
  float d = p.y + 1.02 + .07 * sin(p.x * 2.6 + uT * .7) + .05 * sin(p.x * 4.7 - uT * .5);
  float k = .24;
  for (int i = 0; i < 9; i++) {
    float f = float(i);
    vec3 h = h3(vec3(f, 1., 3.));
    if (h.z > .72 + .5 * uK.x) continue;
    float t = uT * (.10 + .09 * h.x) + h.y * TAU;
    vec3 c = vec3((h.x - .5) * 1.85 * max(uAsp * .85, .55) + .14 * sin(t * 1.7 + f), 1.18 * sin(t),
                  .35 * (h.z - .5));
    float r = .19 + .20 * h.y + .03 * sin(uT * .9 + f) + uBeat * .03;
    vec3 q = p - c;
    q.y *= 1. - .18 * cos(t);
    d = sm(d, length(q) - r, k);
  }
  return d;
}
vec3 fx(vec2 p, vec2 uv) {
  vec3 ro = vec3(p * .93, 2.), rd = normalize(vec3(p * .10, -1.));
  float t = .6, md = 9., tm = 0., al = 1., pw = 4.2 / uR.y;
  bool hit = false;
  for (int i = 0; i < 42; i++) {
    float d = mpb(ro + rd * t);
    if (d < md) {
      md = d;
      tm = t;
    }
    if (d < .003) {
      hit = true;
      break;
    }
    t += d * .85;
    if (t > 4.) break;
  }
  if (!hit && md < pw) {
    hit = true;
    t = tm;
    al = 1. - md / pw;
  }
  vec3 A = cx(vec3(1., .16, .02), 0), B = cx(vec3(1., .66, .08), 1), C = cx(vec3(.30, .0, .42), 2);
  float gy = smoothstep(-1.15, 1.15, p.y);
  vec3 c = mix(cx(vec3(.42, .03, .16), 0) * .42, cx(vec3(.10, .01, .24), 2) * .40, gy);
  c += A * .42 * exp(-pow(max(p.y + 1.05, 0.) * 1.5, 2.));
  vec3 bg = c;
  if (hit) {
    vec3 q = ro + rd * t;
    float e = .006;
    vec3 n = normalize(vec3(mpb(q + vec3(e, 0, 0)) - mpb(q - vec3(e, 0, 0)),
                            mpb(q + vec3(0, e, 0)) - mpb(q - vec3(0, e, 0)),
                            mpb(q + vec3(0, 0, e)) - mpb(q - vec3(0, 0, e))));
    float hot = sat(.5 - n.y * .42) * exp(-max(q.y + .75, 0.) * .55);
    float rim = pow(1. - max(n.z, 0.), 2.);
    vec3 wx = mix(A, B, sat(hot * 1.35 + .12 * n.z));
    c = wx * (.42 + .95 * hot + .22 * max(n.z, 0.)) + A * rim * .55;
    vec3 L = normalize(vec3(-.5, .65, .7));
    float sp = pow(max(dot(reflect(-L, n), vec3(0, 0, 1)), 0.), 46.);
    c += vec3(1., .93, .85) * sp * .65;
    c += vec3(1.) * smoothstep(.10, .06, abs(n.x + .58)) * smoothstep(.5, .2, abs(n.y)) * .16;
    c = mix(bg, c, al);
  }
  return tone(c * 1.35);
}
`,
);

fxd(
  'silk',
  'Flowing silk',
  'Liquid',
  { flow: 1, q: 0.85, ks: [['Folds', 0.5]] },
  `
float sk(vec2 p) {
  float t = uT * .28;
  vec2 q = rot(.5) * p * mix(.65, 1.5, uK.x);
  q.x += .42 * sin(q.y * 1.7 + t * 1.2) + .18 * sin(q.y * 3.9 - t * 1.5 + q.x);
  q.y += .35 * sin(q.x * 1.3 - t) + .12 * sin(q.x * 4.3 + t * 1.8);
  float a = sin(q.x * 3.1 + 1.4 * sin(q.y * 1.1 + t));
  a *= 1.3 - .3 * a * a;
  float b = sin(q.x * 6.7 + q.y * 1.3 + 2. * sin(q.y * .8 - t * .7));
  return a * .55 + b * .22 + .12 * sin(q.y * 2.7 + q.x * 9. + t * 2.);
}
vec3 fx(vec2 p, vec2 uv) {
  float e = .005;
  float h = sk(p);
  vec2 g = vec2(sk(p + vec2(e, 0)) - h, sk(p + vec2(0, e)) - h) / e;
  vec3 n = normalize(vec3(-g * .30 * (1. + uBeat * .4), 1.));
  vec3 L = normalize(vec3(-.45, .60, .66)), V = vec3(0, 0, 1);
  vec3 T = normalize(cross(n, vec3(.55, .83, .1)));
  float tl = dot(T, L), tv = dot(T, V);
  float an = pow(max(sqrt(max(1. - tl * tl, 0.)) * sqrt(max(1. - tv * tv, 0.)) - tl * tv, 0.), 26.);
  float df = max(dot(n, L), 0.);
  float sh = pow(1. - n.z, 1.5);
  vec3 al = cx(vec3(.62, .02, .10), 0), hi = cx(vec3(1., .42, .48), 1);
  float wv1 = 1.;
  vec3 c = al * (.10 + .85 * df) * wv1 + hi * an * .72 + cx(vec3(1., .80, .80), 2) * pow(an, 4.) * .45 +
           hi * sh * .16;
  c *= mix(.42, 1.1, smoothstep(-.95, .7, h));
  return tone(c * 1.45);
}
`,
);
