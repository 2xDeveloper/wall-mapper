/* =============== the list of effects ===============
   Every effect adds itself to FXL. There are two kinds:
   fxd: a shader. It gives the GLSL for vec3 fx(vec2 p, vec2 uv). p is centered, up is +y and the
        height is -1..1. uv is 0..1. The helpers it can call are in HEAD, in engine.js.
   sxd: a simulation with memory. It gives a function that returns {step(o, W, H), free()}.
   Options: flow = one picture runs across every shape, q = drawing size (1 is full), ks = sliders and
   where they start, pal = color set, wall = reacts to the solid things on the wall, warm = seconds to
   run ahead when it starts, pts + dot + np = light dots, img + is = a drawing made with a 2D canvas. */
const FXL = [];
// whole numbers inside vec2/3/4(...) become decimals, some graphics drivers are picky about it
const flt = s => {
  if (!s) return s;
  const re = /\bvec[234]\(/g;
  let m,
    out = '',
    at = 0;
  while ((m = re.exec(s))) {
    let i = m.index + m[0].length,
      d = 1,
      a = i,
      args = [];
    for (; d && i < s.length; i++) {
      const c = s[i];
      if (c === '(') d++;
      else if (c === ')') {
        d--;
        if (!d) args.push(s.slice(a, i));
      } else if (c === ',' && d === 1) {
        args.push(s.slice(a, i));
        a = i + 1;
      }
    }
    out +=
      s.slice(at, m.index) +
      m[0] +
      args.map(x => (/^\s*-?\d+\s*$/.test(x) ? x.trim() + '.' : flt(x))).join(',') +
      ')';
    at = i;
    re.lastIndex = i;
  }
  return out + s.slice(at);
};
// a shader effect: id, name, category, options, GLSL
const fxd = (id, n, cat, o, src) =>
  FXL.push(
    Object.assign({ id, n, cat, flow: 0, q: 1, pal: null }, o, {
      src: flt(src),
      pts: flt(o.pts),
      dot: flt(o.dot),
    }),
  );
// a simulation: id, name, category, options, function
const sxd = (id, n, cat, o, sim) =>
  FXL.push(Object.assign({ id, n, cat, flow: 1, q: 1, pal: null, ks: [] }, o, { sim }));
