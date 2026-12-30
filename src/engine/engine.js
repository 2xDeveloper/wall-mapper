/* =============== drawing engine (WebGL2) ===============
   Every effect is drawn into its own picture first, then wrapped onto shapes.
   Used by the app and by the effect test bench. */
const HEAD = `#version 300 es
precision highp float;
precision highp int;
precision highp sampler2D;
in vec2 vUV;
out vec4 oC;
uniform float uT, uAsp, uScale, uBeat, uPal, uRain, uDt;
uniform vec3 uC1, uC2, uC3, uAud;
uniform vec4 uK;
uniform vec2 uR;
uniform sampler2D uN, uSp, uAt, uOb, uIm;
#define PI 3.14159265
#define TAU 6.2831853
#define sat(x) clamp(x, 0., 1.)
mat2 rot(float a) {
  float c = cos(a), s = sin(a);
  return mat2(c, -s, s, c);
}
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
vec3 h3(vec3 p) {
  return vec3(pcg(uvec3(ivec3(floor(p + .5))))) / 4294967295.;
}
vec3 h3(vec2 p) {
  return h3(vec3(p, 7.));
}
float h1(vec3 p) {
  return h3(p).x;
}
float h1(vec2 p) {
  return h3(vec3(p, 3.)).x;
}
float h1(float p) {
  return h3(vec3(p, 11., 5.)).x;
}
float vn(vec2 p) {
  vec2 i = floor(p), f = p - i;
  f = f * f * f * (f * (f * 6. - 15.) + 10.);
  return mix(mix(h1(i), h1(i + vec2(1, 0)), f.x), mix(h1(i + vec2(0, 1)), h1(i + vec2(1, 1)), f.x), f.y);
}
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
const mat2 M2 = mat2(.8, -.6, .6, .8);
float fbm(vec2 p) {
  float v = 0., a = .5;
  for (int i = 0; i < 5; i++) {
    v += a * vn(p);
    p = M2 * p * 2.03 + vec2(1.7, 9.2);
    a *= .5;
  }
  return v;
}
float fbt(vec2 p) {
  float v = 0., a = .5;
  for (int i = 0; i < 6; i++) {
    v += a * tn(p);
    p = M2 * p * 2.03 + vec2(1.7, 9.2);
    a *= .5;
  }
  return v;
}
float fb3(vec3 p) {
  float v = 0., a = .5;
  for (int i = 0; i < 5; i++) {
    v += a * tn(p);
    p = p * 2.02 + vec3(1.7, 9.2, 3.1);
    p.xz = M2 * p.xz;
    a *= .5;
  }
  return v;
}
vec3 hsv(float h) {
  return clamp(abs(mod(h * 6. + vec3(0, 4, 2), 6.) - 3.) - 1., 0., 1.);
}
vec3 pal3(float x) {
  x = fract(x);
  float y = x * 3.;
  vec3 g = y < 1. ? mix(uC1, uC2, y) : y < 2. ? mix(uC2, uC3, y - 1.) : mix(uC3, uC1, y - 2.);
  return mix(g, hsv(x), uRain);
}
vec3 ramp(float x) {
  return pal3(x);
}
float lum(vec3 c) {
  return dot(c, vec3(.3, .55, .15));
}
vec3 tone(vec3 c) {
  c = max(c, 0.);
  return (c * (2.51 * c + .03)) / (c * (2.43 * c + .59) + .14);
}
/* real colors, unless a color set was picked: then keep the light and dark, swap the colors */
vec3 nat(vec3 c) {
  if (uPal < .5) return c;
  float l = lum(c);
  vec3 a = mix(uC1, hsv(l * .55 + uT * .02), uRain), b = mix(uC2, hsv(l * .55 + .25 + uT * .02), uRain),
       d = mix(uC3, vec3(1), uRain * .4);
  vec3 r = l < .33 ? a * (l / .33) : l < .7 ? mix(a, b, (l - .33) / .37) : mix(b, d, (l - .7) / .3);
  return r * max(.25, l * 1.25);
}
/* pick one of three colors when recolored, else the real one */
vec3 cx(vec3 real, int i) {
  return uPal < .5 ? real : mix(i == 0 ? uC1 : i == 1 ? uC2 : uC3, hsv(float(i) * .33 + uT * .03), uRain);
}
vec3 bb(float t) {
  return vec3(min(t * 3.1, 3.), max(t * t * 2.5 - .08, 0.), max(pow(max(t, 0.), 4.) * 1.4 - .05, 0.));
}
float sm(float a, float b, float k) {
  float h = sat(.5 + .5 * (b - a) / k);
  return mix(b, a, h) - k * h * (1. - h);
}
`;
const VFULL = `#version 300 es
out vec2 vUV;
void main() {
  vec2 v = vec2((gl_VertexID << 1) & 2, gl_VertexID & 2);
  vUV = v;
  gl_Position = vec4(v * 2. - 1., 0., 1.);
}
`;
const FMAIN = `
void main() {
  vec2 p = (vUV - .5) * vec2(2. * uAsp, 2.) / uScale;
  vec3 c = fx(p, vUV);
  c += (h1(floor(vUV * uR) + fract(uT) * 97.) - .5) / 200.;
  oC = vec4(max(c, 0.), 1.);
}
`;
/* dots drawn by the graphics chip: the effect gives position, size, color, shape */
const PHEAD = `#version 300 es
precision highp float;
precision highp int;
precision highp sampler2D;
out vec4 vC;
out vec4 vA;
out float vS;
uniform float uT, uAsp, uScale, uBeat, uPal, uRain, uN0;
uniform vec3 uC1, uC2, uC3, uAud;
uniform vec4 uK;
uniform vec2 uR;
uniform sampler2D uN;
#define PI 3.14159265
#define TAU 6.2831853
#define sat(x) clamp(x, 0., 1.)
mat2 rot(float a) {
  float c = cos(a), s = sin(a);
  return mat2(c, -s, s, c);
}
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
vec3 h3(vec3 p) {
  return vec3(pcg(uvec3(ivec3(floor(p + .5))))) / 4294967295.;
}
float h1(float p) {
  return h3(vec3(p, 11., 5.)).x;
}
vec3 hsv(float h) {
  return clamp(abs(mod(h * 6. + vec3(0, 4, 2), 6.) - 3.) - 1., 0., 1.);
}
vec3 pal3(float x) {
  x = fract(x);
  float y = x * 3.;
  vec3 g = y < 1. ? mix(uC1, uC2, y) : y < 2. ? mix(uC2, uC3, y - 1.) : mix(uC3, uC1, y - 2.);
  return mix(g, hsv(x), uRain);
}
`;
const PFRAG = `#version 300 es
precision highp float;
in vec4 vC;
in vec4 vA;
in float vS;
out vec4 oC;
float lum3(vec3 c) {
  return dot(c, vec3(.3, .55, .15));
}
#define sat(x) clamp(x, 0., 1.)
`;

function makeEngine(glc, opts) {
  const gl = glc.getContext(
    'webgl2',
    Object.assign({ alpha: false, antialias: true, powerPreference: 'high-performance' }, opts || {}),
  );
  if (!gl) return null;
  gl.getExtension('EXT_color_buffer_float');
  gl.getExtension('EXT_color_buffer_half_float');
  gl.getExtension('OES_texture_float_linear');
  const par = gl.getExtension('KHR_parallel_shader_compile');
  const E = { gl, glc, errs: [], progs: new Map(), tg: new Map(), q: 1 };
  const vao = gl.createVertexArray();
  const sh = (t, s) => {
    const o = gl.createShader(t);
    gl.shaderSource(o, s);
    gl.compileShader(o);
    return o;
  };
  E.prog = (key, vs, fs) => {
    let P = E.progs.get(key);
    if (P) return P;
    P = {
      key,
      u: {},
      done: false,
      ok: false,
      p: gl.createProgram(),
      v: sh(gl.VERTEX_SHADER, vs),
      f: sh(gl.FRAGMENT_SHADER, fs),
      at: performance.now(),
    };
    gl.attachShader(P.p, P.v);
    gl.attachShader(P.p, P.f);
    gl.linkProgram(P.p);
    E.progs.set(key, P);
    return P;
  };
  // true when the program can be used. With wait=false it never stalls the page.
  E.ready = (P, wait) => {
    if (P.done) return P.ok;
    if (!wait && par && !gl.getProgramParameter(P.p, par.COMPLETION_STATUS_KHR)) return false;
    P.done = true;
    P.ok = gl.getProgramParameter(P.p, gl.LINK_STATUS);
    if (!P.ok) {
      const m =
        P.key +
        ': ' +
        (gl.getShaderInfoLog(P.f) || '') +
        (gl.getShaderInfoLog(P.v) || '') +
        (gl.getProgramInfoLog(P.p) || '');
      E.errs.push(m);
      console.error('shader ' + m);
      return false;
    }
    const n = gl.getProgramParameter(P.p, gl.ACTIVE_UNIFORMS);
    for (let i = 0; i < n; i++) {
      const a = gl.getActiveUniform(P.p, i),
        nm = a.name.replace(/\[0\]$/, '');
      P.u[nm] = { l: gl.getUniformLocation(P.p, a.name), t: a.type, s: a.size };
    }
    gl.deleteShader(P.v);
    gl.deleteShader(P.f);
    return true;
  };
  let cur = null;
  E.use = P => {
    if (cur !== P) {
      gl.useProgram(P.p);
      cur = P;
    }
  };
  E.reset = () => {
    cur = null;
  };
  // forget one effect's memory
  E.drop = I => {
    if (!I) return;
    if (I.sim && I.simE === E && I.sim.free)
      try {
        I.sim.free();
      } catch (e) {}
    if (I.T && I.TE === E) E.free(I.T);
    I.sim = null;
    I.T = null;
  };
  E.set = (P, o) => {
    for (const k in o) {
      const u = P.u[k];
      if (!u) continue;
      const v = o[k];
      switch (u.t) {
        case gl.FLOAT:
          if (u.s > 1) {
            gl.uniform1fv(u.l, v);
          } else {
            gl.uniform1f(u.l, v);
          }
          break;
        case gl.INT:
        case gl.BOOL:
        case gl.SAMPLER_2D:
          gl.uniform1i(u.l, v);
          break;
        case gl.FLOAT_VEC2:
          gl.uniform2fv(u.l, v);
          break;
        case gl.FLOAT_VEC3:
          gl.uniform3fv(u.l, v);
          break;
        case gl.FLOAT_VEC4:
          gl.uniform4fv(u.l, v);
          break;
        case gl.FLOAT_MAT3:
          gl.uniformMatrix3fv(u.l, false, v);
          break;
        case gl.FLOAT_MAT4:
          gl.uniformMatrix4fv(u.l, false, v);
          break;
      }
    }
  };
  E.bind = (unit, tex) => {
    gl.activeTexture(gl.TEXTURE0 + unit);
    gl.bindTexture(gl.TEXTURE_2D, tex);
  };
  const FM = {
    rgba32f: [gl.RGBA32F, gl.RGBA, gl.FLOAT],
    rgba8: [gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE],
    r8: [gl.R8, gl.RED, gl.UNSIGNED_BYTE],
    rgba16f: [gl.RGBA16F, gl.RGBA, gl.HALF_FLOAT],
    rg16f: [gl.RG16F, gl.RG, gl.HALF_FLOAT],
    r16f: [gl.R16F, gl.RED, gl.HALF_FLOAT],
  };
  E.tex = (w, h, fmt = 'rgba8', o = {}) => {
    const t = gl.createTexture(),
      f = FM[fmt];
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, t);
    gl.texImage2D(gl.TEXTURE_2D, 0, f[0], w, h, 0, f[1], f[2], o.data || null);
    const fl = o.near ? gl.NEAREST : gl.LINEAR,
      wr = o.rep ? gl.REPEAT : gl.CLAMP_TO_EDGE;
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, fl);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, fl);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, wr);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, wr);
    return t;
  };
  E.fmt = FM;
  // a picture to draw into, remade when its size changes
  E.target = (w, h, fmt = 'rgba8', o = {}) => {
    const T = { w, h, fmt, tex: E.tex(w, h, fmt, o), fb: gl.createFramebuffer() };
    gl.bindFramebuffer(gl.FRAMEBUFFER, T.fb);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, T.tex, 0);
    if (o.depth) {
      T.rb = gl.createRenderbuffer();
      gl.bindRenderbuffer(gl.RENDERBUFFER, T.rb);
      gl.renderbufferStorage(gl.RENDERBUFFER, gl.DEPTH_COMPONENT16, w, h);
      gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, T.rb);
    }
    gl.clearColor(0, 0, 0, 0);
    gl.clear(gl.COLOR_BUFFER_BIT);
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    return T;
  };
  // smooth-edged 3D target: drawn with 4 samples, then flattened
  E.target3d = (w, h) => {
    const T = E.target(w, h, 'rgba8');
    T.ms = gl.createFramebuffer();
    gl.bindFramebuffer(gl.FRAMEBUFFER, T.ms);
    const n = Math.min(4, gl.getParameter(gl.MAX_SAMPLES));
    T.c = gl.createRenderbuffer();
    gl.bindRenderbuffer(gl.RENDERBUFFER, T.c);
    gl.renderbufferStorageMultisample(gl.RENDERBUFFER, n, gl.RGBA8, w, h);
    gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.RENDERBUFFER, T.c);
    T.d = gl.createRenderbuffer();
    gl.bindRenderbuffer(gl.RENDERBUFFER, T.d);
    gl.renderbufferStorageMultisample(gl.RENDERBUFFER, n, gl.DEPTH_COMPONENT24, w, h);
    gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, T.d);
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    return T;
  };
  E.flat = T => {
    gl.bindFramebuffer(gl.READ_FRAMEBUFFER, T.ms);
    gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, T.fb);
    gl.blitFramebuffer(0, 0, T.w, T.h, 0, 0, T.w, T.h, gl.COLOR_BUFFER_BIT, gl.NEAREST);
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
  };
  E.free = T => {
    if (!T) return;
    [T.tex].forEach(t => t && gl.deleteTexture(t));
    [T.fb, T.ms].forEach(f => f && gl.deleteFramebuffer(f));
    [T.rb, T.c, T.d].forEach(r => r && gl.deleteRenderbuffer(r));
  };
  E.pair = (w, h, fmt, o) => {
    const p = {
      w,
      h,
      a: E.target(w, h, fmt, o),
      b: E.target(w, h, fmt, o),
      swap() {
        const t = p.a;
        p.a = p.b;
        p.b = t;
      },
    };
    return p;
  };
  E.freePair = p => {
    if (p) {
      E.free(p.a);
      E.free(p.b);
    }
  };
  E.to = T => {
    gl.bindFramebuffer(gl.FRAMEBUFFER, T ? T.fb : null);
    if (T) gl.viewport(0, 0, T.w, T.h);
    else gl.viewport(0, 0, glc.width, glc.height);
  };
  E.tri = () => {
    gl.bindVertexArray(vao);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  };
  // one full-picture pass: program key + body, uniforms, textures by name
  E.pass = (key, fs, T, uni, tex, blend) => {
    const P = E.prog(key, VFULL, fs);
    if (E.dry) {
      E.dry.push(P);
      return true;
    }
    if (!E.ready(P, true)) return false;
    E.use(P);
    E.to(T);
    let i = 0;
    const tu = {};
    for (const k in tex || {}) {
      E.bind(i, tex[k]);
      tu[k] = i++;
    }
    E.set(P, uni || {});
    E.set(P, tu);
    if (blend) {
      gl.enable(gl.BLEND);
      gl.blendFunc(blend[0], blend[1]);
    } else gl.disable(gl.BLEND);
    E.tri();
    return true;
  };
  // shared noise picture
  {
    let s = 1234567;
    const rnd = () => {
        s ^= s << 13;
        s ^= s >>> 17;
        s ^= s << 5;
        return (s >>> 0) / 4294967296;
      },
      n = 256,
      d = new Uint8Array(n * n * 4),
      r = new Uint8Array(n * n),
      b = new Uint8Array(n * n);
    for (let i = 0; i < n * n; i++) {
      r[i] = rnd() * 256;
      b[i] = rnd() * 256;
    }
    for (let y = 0; y < n; y++)
      for (let x = 0; x < n; x++) {
        const i = y * n + x,
          j = ((y - 239 + 512) & 255) * n + ((x - 37 + 256) & 255);
        d[i * 4] = r[i];
        d[i * 4 + 1] = r[j];
        d[i * 4 + 2] = b[i];
        d[i * 4 + 3] = b[j];
      }
    E.noise = E.tex(n, n, 'rgba8', { data: d, rep: 1 });
  }
  E.black = E.tex(1, 1, 'rgba8', { data: new Uint8Array([0, 0, 0, 255]) });
  // sound picture: 64 bars
  E.specData = new Uint8Array(64 * 4);
  E.spec = E.tex(64, 1, 'rgba8', { data: E.specData });
  E.setSpec = a => {
    for (let i = 0; i < 64; i++) {
      const v = a[i];
      E.specData[i * 4] = v;
      E.specData[i * 4 + 1] = v;
      E.specData[i * 4 + 2] = v;
      E.specData[i * 4 + 3] = 255;
    }
    E.bind(0, E.spec);
    gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, 64, 1, gl.RGBA, gl.UNSIGNED_BYTE, E.specData);
  };
  // letters for the code rain
  {
    const c = document.createElement('canvas');
    c.width = c.height = 512;
    const x = c.getContext('2d');
    x.fillStyle = '#000';
    x.fillRect(0, 0, 512, 512);
    x.fillStyle = '#fff';
    x.textAlign = 'center';
    x.textBaseline = 'middle';
    x.font = '700 54px "Hiragino Sans","Yu Gothic","MS Gothic",monospace';
    const G =
      'アイウエオカキクケコサシスセソタチツテトナニヌネノハヒフヘホマミムメモヤユヨラリルレロワヲン0123456789ZXVKTHE';
    for (let i = 0; i < 64; i++) x.fillText(G[i], (i % 8) * 64 + 32, (i >> 3) * 64 + 34);
    E.atlas = E.tex(512, 512);
    E.bind(0, E.atlas);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, c);
    gl.generateMipmap(gl.TEXTURE_2D);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
  }

  // drawings an effect needs (sleigh, sweater pattern, ...), made once with a 2D canvas
  E.imgs = new Map();
  E.img = D => {
    let t = E.imgs.get(D.id);
    if (t) return t;
    const [w, h] = D.is || [512, 512],
      c = document.createElement('canvas');
    c.width = w;
    c.height = h;
    D.img(c.getContext('2d'), w, h);
    t = E.tex(w, h, 'rgba8', { rep: 1, near: D.inear });
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, c);
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false);
    if (!D.inear) {
      gl.generateMipmap(gl.TEXTURE_2D);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
    }
    E.imgs.set(D.id, t);
    return t;
  };
  const base = o => ({
    uT: o.t,
    uDt: o.dt || 0.016,
    uAsp: o.asp,
    uScale: o.scale || 1,
    uBeat: o.beat || 0,
    uPal: o.pal ? 1 : 0,
    uRain: o.rain || 0,
    uC1: o.cols[0],
    uC2: o.cols[1],
    uC3: o.cols[2],
    uAud: o.aud || [0, 0, 0],
    uK: o.k || [0.5, 0.5, 0.5, 0.5],
  });
  E.base = base;
  E.canDraw = (D, wait) => {
    if (D.sim) return true;
    let ok = true;
    if (D.src) ok = E.ready(E.prog('f:' + D.id, VFULL, HEAD + (D.pre || '') + D.src + FMAIN), wait) && ok;
    if (D.pts) ok = E.ready(E.prog('p:' + D.id, PHEAD + D.pts, PFRAG + D.dot), wait) && ok;
    return ok;
  };
  /* draw effect D for one owner (I keeps its memory between frames). Returns the picture, or null while it is still loading */
  E.draw = (D, I, o, wait) => {
    const qs = (D.q || 1) * (o.q || E.q),
      W = Math.max(16, Math.round(o.w * qs)),
      H = Math.max(16, Math.round(o.h * qs));
    if (D.sim) {
      if (!I.sim || I.simE !== E || I.simD !== D) {
        if (I.sim && I.simE === E && I.sim.free) I.sim.free();
        I.sim = D.sim(E);
        I.simE = E;
        I.simD = D;
        I.sok = 0;
        I.pk = null;
      }
      o.wait = wait;
      // first time: start building every step in the background, so the page never freezes
      if (!wait && !I.sok) {
        if (!I.pk || I.pkE !== E) {
          E.dry = [];
          try {
            I.sim.step(o, W, H, I);
          } catch (e) {}
          I.pk = E.dry;
          I.pkE = E;
          E.dry = null;
        }
        if (I.pk.some(P => !E.ready(P, false) && !P.done)) return null;
        I.sok = 1;
      }
      return I.sim.step(o, W, H, I);
    }
    if (!E.canDraw(D, wait)) return I.T && I.TE === E ? I.T : null;
    if (!I.T || I.TE !== E || I.T.w !== W || I.T.h !== H) {
      if (I.T && I.TE === E) E.free(I.T);
      I.T = E.target(W, H, 'rgba8');
      I.TE = E;
    }
    const u = base(o);
    u.uR = [W, H];
    if (D.src) {
      const P = E.prog('f:' + D.id);
      E.use(P);
      E.to(I.T);
      E.bind(0, E.noise);
      E.bind(1, E.spec);
      E.bind(2, E.atlas);
      E.bind(3, o.obs || E.black);
      if (D.img) E.bind(4, E.img(D));
      E.set(P, u);
      E.set(P, { uN: 0, uSp: 1, uAt: 2, uOb: 3, uIm: 4 });
      gl.disable(gl.BLEND);
      E.tri();
    } else {
      E.to(I.T);
      gl.clearColor(0, 0, 0, 1);
      gl.clear(gl.COLOR_BUFFER_BIT);
    }
    if (D.pts) {
      const P = E.prog('p:' + D.id);
      E.use(P);
      E.to(I.T);
      E.bind(0, E.noise);
      E.set(P, u);
      E.set(P, { uN: 0, uN0: D.np });
      gl.enable(gl.BLEND);
      if (D.over) gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
      else gl.blendFunc(gl.ONE, gl.ONE);
      gl.bindVertexArray(vao);
      gl.drawArrays(gl.POINTS, 0, D.np);
      gl.disable(gl.BLEND);
    }
    return I.T;
  };
  E.vao = vao;
  return E;
}
