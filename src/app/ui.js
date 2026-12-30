/* =============== screens and buttons =============== */
const IC = {
  shape: 'M5 7l13-3 2 14-15 2z',
  wall: 'M3 5h18v14H3z',
  door: 'M6 21V4h12v17M3 21h18M14.5 12.5v.01',
  window: 'M4 4h16v16H4zM12 4v16M4 12h16',
  speaker: 'M6 3h12v18H6zM12 7.5v.01M12 11.5a3 3 0 100 6 3 3 0 000-6',
  box: 'M12 3l8 4.5v9L12 21l-8-4.5v-9zM4 7.5l8 4.5 8-4.5M12 12v9',
  corner: 'M3 5l9 3 9-3v14l-9-3-9 3zM12 8v8',
  draw: 'M4 19c1-9 5-14 8-14 4 0 1 9 5 9 2 0 3-2 3-4M4 19h.01',
  line: 'M5 19L19 5M4 20h.01M20 4h.01',
  words: 'M5 7V5h14v2M12 5v14M9 19h6',
  video: 'M3 5h18v14H3zM10 9l5 3-5 3z',
  black: 'M4 4h16v16H4zM4 20L20 4',
  eye: 'M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12zM12 9a3 3 0 100 6 3 3 0 000-6',
  eyeoff: 'M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12zM4 4l16 16',
  lock: 'M6 11h12v9H6zM9 11V8a3 3 0 016 0v3',
  unlock: 'M6 11h12v9H6zM9 11V7a3 3 0 015.8-1',
  snd: 'M4 10v4h4l5 4V6l-5 4zM16.5 9a4 4 0 010 6M19 6.5a8 8 0 010 11',
  mute: 'M4 10v4h4l5 4V6l-5 4zM17 9.5l4 5M21 9.5l-4 5',
  undo: 'M9 6L4 11l5 5M4 11h11a5 5 0 010 10h-3',
  redo: 'M15 6l5 5-5 5M20 11H9a5 5 0 000 10h3',
  up: 'M6 15l6-6 6 6',
  down: 'M6 9l6 6 6-6',
  left: 'M15 6l-6 6 6 6',
  right: 'M9 6l6 6-6 6',
  plus: 'M12 5v14M5 12h14',
  minus: 'M5 12h14',
  more: 'M5 12h.01M12 12h.01M19 12h.01',
  play: 'M7 4l13 8-13 8z',
  pause: 'M8 5v14M16 5v14',
  photo: 'M3 7h4l2-3h6l2 3h4v13H3zM12 10a3.5 3.5 0 100 7 3.5 3.5 0 000-7',
  search: 'M11 4a7 7 0 100 14 7 7 0 000-14M16 16l5 5',
  star: 'M12 3l2.6 6 6.4.6-4.8 4.3 1.4 6.4L12 17l-5.6 3.3 1.4-6.4L3 9.6 9.4 9z',
  sliders: 'M4 7h10M18 7h2M4 17h2M10 17h10M16 4.5v5M8 14.5v5',
  music: 'M9 18V5l11-2v13M9 18a3 3 0 11-6 0 3 3 0 016 0zM20 16a3 3 0 11-6 0 3 3 0 016 0z',
  layers: 'M12 3l9 5-9 5-9-5zM3 13l9 5 9-5',
  snap: 'M7 3v9a5 5 0 0010 0V3M4 3h6M14 3h6M4 8h6M14 8h6',
  light: 'M12 3a6 6 0 00-3.5 10.9V17h7v-3.1A6 6 0 0012 3zM9.5 21h5',
  trash: 'M5 7h14M9 7V4h6v3M7 7l1 13h8l1-13',
  phone: 'M7 2h10v20H7zM11 18h2',
  test: 'M3 4h18v16H3zM3 12h18M12 4v16',
  ruler: 'M3 15L15 3l6 6L9 21zM8 10l2 2M11 7l3 3M5 13l3 3',
  save: 'M5 3h11l3 3v15H5zM8 3v6h7V3M8 21v-7h8v7',
  full: 'M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5',
  copy: 'M8 8h12v12H8zM16 8V4H4v12h4',
  rec: 'M12 6a6 6 0 100 12 6 6 0 000-12',
};
const ic = n => `<svg class="i" viewBox="0 0 24 24"><path d="${IC[n] || ''}"/></svg>`;
document.querySelectorAll('svg[data-ic]').forEach(s => {
  s.setAttribute('viewBox', '0 0 24 24');
  s.innerHTML = `<path d="${IC[s.dataset.ic] || ''}"/>`;
});
let small = false,
  tab = 'fx';
function layoutUI() {
  const s = REMOTE || innerWidth < 1010;
  if (s !== small || !document.body.dataset.ok) {
    small = s;
    document.body.dataset.ok = '1';
    document.body.classList.toggle('small', s);
    document.body.classList.toggle('remote', !!REMOTE);
    if (!s && tab === 'ly') setTab('fx');
  }
  document.body.style.setProperty('--asp', wallAsp());
  stageKey = '';
}
let hintT;
function hint(m, ms = 3500) {
  const h = $('hint');
  h.textContent = m;
  h.classList.add('on');
  clearTimeout(hintT);
  hintT = setTimeout(() => h.classList.remove('on'), ms);
}
const pressed = (el, on) => el.setAttribute('aria-pressed', !!on);

/* ---------- names and little pictures ---------- */
function names() {
  const c = {},
    m = new Map();
  S.layers.forEach(L => {
    if (L.name) {
      m.set(L.id, L.name);
      return;
    }
    const b =
      L.kind === 'line'
        ? 'Light line'
        : L.src === 'black'
          ? 'Black shape'
          : L.src === 'media'
            ? 'Video'
            : L.ol && L.ol.t === 'text'
              ? 'Words'
              : 'Shape';
    c[b] = (c[b] || 0) + 1;
    m.set(L.id, b + ' ' + c[b]);
  });
  return m;
}
const nameOf = L => names().get(L.id) || 'Shape';
const subOf = L =>
  L.kind === 'line'
    ? (BORD[L.bd && L.bd.st] || BORD.neon)[1]
    : L.src === 'black'
      ? 'Stays black'
      : L.src === 'cam'
        ? 'Live camera'
        : L.src === 'media'
          ? MEDIA.get(L.media)
            ? MEDIA.get(L.media).name
            : 'Pick a video'
          : (FX.get(L.fx) || {}).n || '';
function thumbOf(M) {
  if (!M || M.type === 'audio') return '';
  if (M.th && !M.thTry) return M.th;
  if (!mediaReady(M)) return M.th || '';
  const now = performance.now();
  if (M.thAt && now - M.thAt < 1500) return M.th || '';
  M.thAt = now;
  try {
    const c = document.createElement('canvas');
    c.width = 128;
    c.height = 80;
    const [w, h] = mediaSize(M),
      k = Math.max(128 / w, 80 / h),
      g = c.getContext('2d');
    g.drawImage(M.el, (128 - w * k) / 2, (80 - h * k) / 2, w * k, h * k);
    M.th = c.toDataURL('image/jpeg', 0.6);
    M.thTry = M.type === 'video' && M.el.currentTime < 0.8;
  } catch (e) {}
  return M.th || '';
}
const kindIcon = L => {
  if (L.kind === 'line') return 'line';
  if (L.src !== 'black') return 'video';
  const known = { Window: 'window', Speaker: 'speaker', Door: 'door' },
    k = Object.keys(known).find(w => (L.name || '').startsWith(w));
  return k ? known[k] : 'black';
};
const picSpan = (bg, icon) =>
  `<span class="th"${bg ? ` style="background-image:url(${bg})"` : ''}>${bg ? '' : ic(icon)}</span>`;
function layerRow(L, name, on) {
  const M = L.src === 'media' ? MEDIA.get(L.media) : null,
    bg = L.src === 'fx' ? TH[L.fx] : M ? thumbOf(M) : '',
    n = esc(name),
    bt = [];
  if (L.src === 'media' && (!M || M.type === 'video'))
    bt.push(
      `<button data-a="snd" class="${L.snd ? 'hot' : ''}" aria-label="Sound for ${n}" aria-pressed="${!!L.snd}" title="${L.snd ? 'Sound is on' : 'Sound is off'}">${ic(L.snd ? 'snd' : 'mute')}</button>`,
    );
  const see = L.vis ? 'Hide' : 'Show';
  bt.push(
    `<button data-a="vis" aria-label="${see} ${n}" title="${see}">${ic(L.vis ? 'eye' : 'eyeoff')}</button>`,
    `<button data-a="lock" class="${L.lock ? 'hot' : ''}" aria-label="${L.lock ? 'Unlock' : 'Lock'} ${n}" title="${L.lock ? 'Unlock' : 'Lock in place'}">${ic(L.lock ? 'lock' : 'unlock')}</button>`,
  );
  return `<div class="ly${on ? ' on' : ''}${L.vis ? '' : ' off'}" data-id="${L.id}" role="button" tabindex="0">
    ${picSpan(bg, kindIcon(L))}
    <span class="nm"><b>${n}</b><small>${esc(subOf(L))}</small></span>
    <span class="bt">${bt.join('')}</span>
  </div>`;
}
function renderList() {
  const nm = names(),
    on = new Set(selAll().map(l => l.id));
  $('layers').innerHTML =
    [...S.layers]
      .reverse()
      .map(L => layerRow(L, nm.get(L.id), on.has(L.id)))
      .join('') || '<small>Nothing yet. Tap a button above.</small>';
}
$('layers').addEventListener('click', e => {
  const r = e.target.closest('.ly');
  if (!r) return;
  const L = byId(r.dataset.id),
    b = e.target.closest('[data-a]');
  if (!L) return;
  if (b) {
    const a = b.dataset.a;
    if (a === 'snd') {
      toggleSound(L);
      return;
    }
    pushUndo();
    if (a === 'vis') L.vis = !L.vis;
    else L.lock = !L.lock;
  } else {
    pick(L.id, e.shiftKey || e.metaKey || e.ctrlKey);
    act = { id: S.sel, k: null, i: 0 };
    if (small && L.kind === 'shape') setTab(L.src === 'black' ? 'shp' : L.src === 'media' ? 'vid' : 'fx');
  }
  refresh();
  save();
});
$('layers').addEventListener('keydown', e => {
  if ((e.key === 'Enter' || e.key === ' ') && e.target.classList.contains('ly')) {
    e.preventDefault();
    e.stopPropagation();
    e.target.click();
  }
});

/* ---------- tabs ---------- */
function setTab(t) {
  tab = t;
  document.body.classList.toggle('tab-ly', t === 'ly' && small);
  $('tabs')
    .querySelectorAll('button')
    .forEach(b => pressed(b, b.dataset.t === t));
  ['fx', 'vid', 'adj', 'shp', 'show'].forEach(p => ($('p-' + p).hidden = p !== t));
  if (t === 'vid') renderLib();
  stopLive();
}
$('tabs').onclick = e => {
  const b = e.target.closest('button');
  if (b) setTab(b.dataset.t);
};

/* ---------- add things ---------- */
function add(k) {
  if (OBJ[k]) {
    pushUndo();
    addObj(k);
    if (!small) setTab('shp');
    return;
  }
  if (k === 'shape') {
    pushUndo();
    addShape();
    setTab('fx');
    hint('Drag its 4 corners onto one side of a thing.');
  } else if (k === 'wall') {
    pushUndo();
    const L = addShape({ name: 'Whole wall' }, FULL());
    S.layers.splice(S.layers.indexOf(L), 1);
    S.layers.unshift(L);
    setTab('fx');
    refresh();
    save();
    hint('Pick an effect, then drag the corners to fit your wall.');
  } else if (k === 'words') {
    pushUndo();
    addShape(
      { ol: { t: 'text', text: 'HELLO', font: 'block' }, spread: false, solid: true },
      openSpot([0.2, 0.36, 0.8, 0.64]),
    );
    setTab('shp');
    refresh();
    setTimeout(() => {
      $('olText').focus();
      $('olText').select();
    }, 50);
  } else if (k === 'box' || k === 'walls') {
    pushUndo();
    addBox(k);
    setTab('fx');
  } else if (k === 'draw') startTool('draw', 'shape');
  else if (k === 'black') startTool('draw', 'mask');
  else if (k === 'line') startTool('line', 'line');
}
$('adds').onclick = e => {
  const b = e.target.closest('[data-add]');
  if (b) add(b.dataset.add);
};
$('start').onclick = e => {
  const b = e.target.closest('[data-go]');
  if (!b) return;
  const g = b.dataset.go;
  if (g === 'wall') add('wall');
  else if (g === 'box') add('box');
  else if (g === 'shows') openShows();
  else makeShow(0);
};
$('addMedia').onchange = e => {
  addFiles([...e.target.files], 'layer');
  e.target.value = '';
};
$('upMedia').onchange = e => {
  addFiles([...e.target.files], intoThis() ? 'swap' : 'layer');
  e.target.value = '';
};
['dragenter', 'dragover'].forEach(v =>
  document.addEventListener(v, e => {
    if ([...((e.dataTransfer || {}).types || [])].includes('Files')) {
      e.preventDefault();
      $('stage').classList.add('drop');
    }
  }),
);
['dragleave', 'drop'].forEach(v =>
  document.addEventListener(v, e => {
    if (v === 'dragleave' && e.relatedTarget) return;
    $('stage').classList.remove('drop');
  }),
);
document.addEventListener('drop', e => {
  e.preventDefault();
  const f = [...((e.dataTransfer || {}).files || [])];
  if (f.length) addFiles(f, 'layer');
});
function openShows() {
  $('showGrid').innerHTML = SHOWS.map(
    ([id, n, , w], i) =>
      `<button class="fx" data-i="${i}"><img src="${TH[w && w.th] || TH[id] || ''}" alt=""><span>${esc(n)}</span></button>`,
  ).join('');
  $('shows').hidden = false;
}
$('readyB').onclick = $('ready2').onclick = openShows;
$('showGrid').onclick = e => {
  const b = e.target.closest('[data-i]');
  if (b) {
    $('shows').hidden = true;
    if (!makeShow(+b.dataset.i) && !small) setTab('fx');
  }
};
document.querySelectorAll('.ovl').forEach(o => {
  o.addEventListener('click', e => {
    if (e.target.closest('[data-x]') || (e.target === o && o.id !== 'coach' && o.id !== 'photoM'))
      closeOvl(o);
  });
});
function closeOvl(o) {
  o.hidden = true;
  if (o.id === 'photoM') {
    S.photoShot = false;
    save();
  }
}

/* ---------- effects ---------- */
const CATS = ['Hits your door', '3D illusions', 'Nature', 'Space', 'Liquid', 'Party', 'Christmas', 'Classic'];
let cat = 'All';
const FXO = [...FXL].sort((a, b) => CATS.indexOf(a.cat) - CATS.indexOf(b.cat));
$('cats').innerHTML = ['All', ...CATS].map(c => `<button data-c="${c}">${c}</button>`).join('');
$('fxGrid').innerHTML = FXO.map(
  f =>
    `<button class="fx" data-fx="${f.id}" data-c="${f.cat}" data-q="${esc((f.n + ' ' + f.cat).toLowerCase())}"><img src="${TH[f.id] || ''}" alt="" loading="lazy" draggable="false"><span>${esc(f.n)}</span></button>`,
).join('');
function filterFx() {
  const q = $('fxFind').value.trim().toLowerCase();
  $('cats')
    .querySelectorAll('button')
    .forEach(b => pressed(b, b.dataset.c === cat));
  let n = 0;
  $('fxGrid')
    .querySelectorAll('.fx')
    .forEach(b => {
      b.hidden = q ? !b.dataset.q.includes(q) : cat !== 'All' && b.dataset.c !== cat;
      if (!b.hidden) n++;
    });
  $('noFx').hidden = n > 0;
}
$('cats').onclick = e => {
  const b = e.target.closest('button');
  if (b) {
    cat = b.dataset.c;
    $('fxFind').value = '';
    filterFx();
    stopLive();
  }
};
$('fxFind').oninput = filterFx;
filterFx();
/* A door or window has no picture of its own. Tap an effect that goes around things, or a color, and it lands on the wall behind it */
function behind(L) {
  const c = [0, 1].map(k => L.p.reduce((n, q) => n + q[k], 0) / L.p.length),
    at = S.layers.indexOf(L),
    all = S.layers.filter(l => l.kind === 'shape' && !l.solid && l.vis && l !== L && !isText(l)),
    w = all.filter(isWall),
    u = all.filter(l => S.layers.indexOf(l) < at && inPoly(c, l.p)),
    fx = l => l.src === 'fx';
  return w.filter(fx).pop() || u.filter(fx).pop() || w.pop() || u.pop() || null;
}
const thing = L => {
  const n = L.name || '';
  return isText(L)
    ? 'your words'
    : /^(Door|Window|Speaker or TV|Frame)( \d+)?$/.test(n)
      ? 'your ' + n[0].toLowerCase() + n.slice(1).replace(/ \d+$/, '')
      : 'the black shape';
};
function applyFx(id) {
  const D = FX.get(id),
    pk = selAll().filter(l => l.kind === 'shape');
  let a = D.wall ? pk.filter(l => !l.solid && !isText(l)) : pk,
    say = '';
  pushUndo();
  if (!a.length) {
    let w = pk.length
      ? behind(pk[0])
      : S.layers.filter(l => l.kind === 'shape' && !l.solid && !isText(l)).pop();
    pk.forEach(l => {
      if (isText(l)) l.solid = true;
    });
    if (!w) {
      w = layer(FULL(), { fx: id, name: 'Whole wall' });
      S.layers.unshift(w);
      editing();
      if (!pk.length) say = 'Drag the 4 corners to fit your wall.';
    }
    if (pk.length) say = D.n + ' is on your wall now. It goes around ' + thing(pk[0]) + '.';
    a = [w];
    pick(w.id);
  }
  a.forEach(L => {
    if (L.src === 'fx' && L.fx === id) return;
    startMix(L);
    L.src = 'fx';
    L.fx = id;
    L.k = null;
    L.spread = null;
    L.pal = '';
    if (L.size !== 1) L.size = 1;
  });
  act = { id: S.sel, k: null, i: 0 };
  if (D.wall && !S.layers.some(l => l.solid && l.vis))
    say = 'This one goes around things. Tap Door or Window to show it where yours are.';
  if (say) hint(say, 5000);
  refresh();
  save();
}
$('fxGrid').onclick = e => {
  const b = e.target.closest('.fx');
  if (b) applyFx(b.dataset.fx);
};
/* hover an effect to see it move */
const LV = { E: null, cv: null, id: null, el: null, I: {}, raf: 0, t: 0, last: 0 };
function stopLive() {
  cancelAnimationFrame(LV.raf);
  LV.id = null;
  if (LV.cv) LV.cv.remove();
  if (LV.E) LV.E.drop(LV.I);
  LV.I = {};
}
function startLive(b) {
  if (!LV.cv) {
    LV.cv = document.createElement('canvas');
    LV.cv.width = 256;
    LV.cv.height = 144;
    LV.E = makeEngine(LV.cv, { antialias: false });
    if (LV.E)
      LV.cp = LV.E.prog(
        'cp',
        VFULL,
        '#version 300 es\nprecision highp float;in vec2 vUV;out vec4 o;uniform sampler2D uT;void main(){o=vec4(texture(uT,vUV).rgb,1.);}',
      );
  }
  if (!LV.E) return;
  stopLive();
  LV.id = b.dataset.fx;
  LV.el = b;
  LV.t = 14;
  LV.last = performance.now();
  const D = FX.get(LV.id);
  let shown = false;
  const go = () => {
    if (LV.id !== D.id) return;
    LV.raf = requestAnimationFrame(go);
    const now = performance.now(),
      dt = Math.min(0.05, (now - LV.last) / 1000);
    if (dt < 0.028) return;
    LV.last = now;
    LV.t += dt;
    const C = colsOf({ fx: D.id, pal: '' }),
      E = LV.E,
      o = {
        w: 256,
        h: 144,
        asp: 16 / 9,
        t: LV.t,
        dt,
        scale: 1,
        cols: C.c,
        rain: C.rain,
        pal: C.on,
        k: (D.ks || [])
          .map(k => k[1])
          .concat([0.5, 0.5, 0.5, 0.5])
          .slice(0, 4),
        beat: 0,
        aud: A.bands,
        text: D.text || '',
        num: 1,
        obs: null,
        polys: [],
        touch: null,
        q: 1,
      };
    E.setSpec(A.spec);
    const T = E.draw(D, LV.I, o, false);
    if (!T || !E.ready(LV.cp, false)) return;
    E.use(LV.cp);
    E.to(null);
    E.bind(0, T.tex);
    E.set(LV.cp, { uT: 0 });
    E.gl.disable(E.gl.BLEND);
    E.tri();
    if (!shown) {
      shown = true;
      b.insertBefore(LV.cv, b.lastChild);
    }
  };
  go();
}
$('fxGrid').addEventListener('pointerover', e => {
  if (e.pointerType !== 'mouse') return;
  const b = e.target.closest('.fx');
  if (b && b.dataset.fx !== LV.id) {
    clearTimeout(LV.w);
    LV.w = setTimeout(() => startLive(b), 140);
  }
});
$('fxGrid').addEventListener('pointerleave', () => {
  clearTimeout(LV.w);
  stopLive();
});

/* ---------- colors ---------- */
const stripes = p =>
  (p.r ? ['#f00', '#ff0', '#0f0', '#0af', '#a0f'] : p.c.map(c => css01(c)))
    .map(c => `<i style="background:${c}"></i>`)
    .join('');
$('pals').innerHTML =
  `<button class="real" data-p="">Real</button>` +
  Object.keys(PALS)
    .map(
      k =>
        `<button data-p="${k}" title="${PALS[k].n}" aria-label="${PALS[k].n}">${stripes(PALS[k])}</button>`,
    )
    .join('') +
  `<button class="real" data-p="mine">My own</button>`;
$('pals').onclick = e => {
  const b = e.target.closest('button'),
    pk = selAll().filter(l => l.kind === 'shape');
  let a = pk.filter(l => l.src === 'fx');
  if (!b) return;
  if (!a.length && pk.length) {
    const w = behind(pk[0]);
    if (w && w.src === 'fx') {
      a = [w];
      pick(w.id);
    }
  }
  if (!a.length) {
    hint('Tap a shape with an effect first.');
    return;
  }
  pushUndo();
  a.forEach(L => {
    const was = colsOf(L);
    L.pal = b.dataset.p;
    if (L.pal === 'mine' && !L.cols) L.cols = was.c.map(toHex);
  });
  refresh();
  save();
};
$('mine').oninput = e => {
  const i = e.target.dataset.mc;
  if (i === undefined) return;
  pushUndo('mine');
  selAll().forEach(L => {
    if (L.cols) L.cols = L.cols.map((c, j) => (j === +i ? e.target.value : c));
  });
  save();
};

/* ---------- sliders that change a layer ---------- */
const fmt = (k, v) =>
  ['speed', 'size', 'zoom', 'w', 'sp', 'tile'].includes(k)
    ? (+v).toFixed(2).replace(/\.?0+$/, '') + '×'
    : k === 'fade'
      ? (+v).toFixed(1) + ' s'
      : k === 'kal'
        ? String(v)
        : Math.round(v * 100) + '%';
const outFor = el => {
  const l = el.closest('label'),
    o = l && l.querySelector('output');
  if (o)
    o.textContent = fmt(
      el.dataset.k || el.dataset.f || el.dataset.b || el.dataset.s || el.dataset.n || '',
      el.value,
    );
};
document.addEventListener('input', e => {
  const el = e.target;
  if (el.type !== 'range') return;
  const v = +el.value,
    d = el.dataset;
  outFor(el);
  if (d.s) {
    S[d.s] = v;
    if (d.s === 'vol' && S.song) save();
    save();
    return;
  }
  const a = selAll();
  if (!a.length) return;
  const tg = d.k || d.f || d.b || (d.n !== undefined ? 'n' + d.n : el.id);
  if (d.k) {
    pushUndo(tg);
    a.forEach(L => (L[d.k] = v));
    if (d.k === 'vol' && v > 0)
      a.forEach(L => {
        if (L.src === 'media' && !L.snd) soloSound(L);
      });
  } else if (d.f) {
    pushUndo(tg);
    a.forEach(L => {
      L.fl = { ...(L.fl || {}), [d.f]: v };
    });
  } else if (d.b) {
    pushUndo(tg);
    a.forEach(L => {
      if (L.bd) L.bd = { ...L.bd, [d.b]: v };
    });
  } else if (d.n !== undefined) {
    pushUndo(tg);
    a.forEach(L => {
      if (L.src === 'fx') {
        const k = knobs(L);
        k[+d.n] = v;
        L.k = k;
      }
    });
  } else if (el.id === 'olRr') {
    pushUndo(tg);
    a.forEach(L => {
      if (L.kind === 'shape') L.ol = { ...(L.ol || { t: 'rect' }), r: v };
    });
  } else if (el.id === 'olWw') {
    pushUndo(tg);
    a.forEach(L => {
      if (L.ol && L.ol.t === 'frame') L.ol = { ...L.ol, w: v };
    });
  } else return;
  if (d.k === 'speed' || d.k === 'vol') syncProps();
  save();
});
document.addEventListener('dblclick', e => {
  const el = e.target;
  if (el.type === 'range' && el.dataset.d !== undefined) {
    el.value = el.dataset.d;
    el.dispatchEvent(new Event('input', { bubbles: true }));
  }
});

/* ---------- filters, blends, look copy ---------- */
const FILT = [
  ['kal', 'Kaleidoscope', 6, 2, 16, 1],
  ['tile', 'Tiles', 3, 1, 10, 0.1],
  ['mir', 'Mirror', 1],
  ['spin', 'Spin', 0.3, -2, 2, 0.05],
  ['sx', 'Slide sideways', 0.12, -0.6, 0.6, 0.01],
  ['sy', 'Slide up or down', 0.12, -0.6, 0.6, 0.01],
  ['wob', 'Wobble', 0.4, 0, 1, 0.02],
  ['pix', 'Pixels', 0.4, 0, 1, 0.02],
  ['rgb', 'Color split', 0.5, 0, 1, 0.02],
  ['cyc', 'Color cycle', 0.4, 0, 1.5, 0.02],
  ['blur', 'Blur', 0.25, 0, 1, 0.02],
  ['blink', 'Blink', 0.3, 0, 1, 0.02],
  ['edge', 'Edges only', 1, 0, 1, 0.02],
  ['post', 'Cartoon', 0.6, 0, 1, 0.02],
  ['mono', 'Black and white', 1],
  ['inv', 'Flip colors', 1],
];
$('filts').innerHTML = FILT.map(f => `<button data-fl="${f[0]}">${f[1]}</button>`).join('');
$('filts').onpointerover = e => {
  const b = e.target.closest('[data-fl]');
  if (b && O && O.E) {
    const n = flBits({ ...F0, [b.dataset.fl]: (FILT.find(f => f[0] === b.dataset.fl) || [])[2] });
    if (n) shapeP(O.E, n);
  }
};
$('filts').onclick = e => {
  const b = e.target.closest('button');
  if (!b) return;
  const a = selAll().filter(l => l.kind === 'shape'),
    f = FILT.find(x => x[0] === b.dataset.fl);
  if (!a.length) return;
  pushUndo();
  const on = a[0].fl && a[0].fl[f[0]];
  a.forEach(L => {
    const o = { ...(L.fl || {}) };
    if (on) delete o[f[0]];
    else o[f[0]] = f[2];
    L.fl = Object.keys(o).length ? o : null;
  });
  refresh();
  save();
};
$('blends').onclick = e => {
  const b = e.target.closest('button');
  if (!b) return;
  pushUndo();
  selAll().forEach(L => (L.blend = b.dataset.bl));
  refresh();
  save();
};
let clip = null;
const LOOKK = LK.filter(k => !['vis', 'media', 'snd', 'vol'].includes(k));
$('copyLook').onclick = () => {
  const L = selL();
  if (!L) return;
  clip = lookOf(L);
  $('pasteLook').disabled = false;
  hint('Copied. Tap another shape, then Paste look.');
};
$('pasteLook').onclick = () => {
  if (!clip) return;
  pushUndo();
  selAll().forEach(L => {
    if (L.kind !== 'shape') return;
    startMix(L);
    LOOKK.forEach(k => (L[k] = J(clip[k])));
    if (clip.src === 'media') {
      L.media = clip.media;
    }
  });
  refresh();
  save();
};
$('resetLook').onclick = () => {
  pushUndo();
  selAll().forEach(L =>
    ['speed', 'size', 'op', 'bri', 'con', 'sat', 'hue', 'soft', 'crush', 'blend', 'fl', 'k'].forEach(
      k => (L[k] = J(LOOK0[k])),
    ),
  );
  refresh();
  save();
};
$('spread').onchange = e => {
  pushUndo();
  selAll().forEach(L => (L.spread = e.target.checked));
  save();
};
$('beatL').onchange = e => {
  pushUndo();
  selAll().forEach(L => (L.beat = e.target.checked));
  save();
};
$('fxText').oninput = e => {
  pushUndo('text');
  selAll().forEach(L => (L.text = e.target.value));
  save();
};

/* ---------- shape tab ---------- */
$('shpName').oninput = e => {
  const L = selL();
  if (L) {
    pushUndo('name');
    L.name = e.target.value;
    renderList();
    save();
  }
};
$('outs').innerHTML = Object.keys(PRE)
  .map(k => `<button data-o="${k}">${PRE[k][0]}</button>`)
  .join('');
$('outs').onclick = e => {
  const b = e.target.closest('button');
  if (!b) return;
  const t = b.dataset.o;
  pushUndo();
  selAll().forEach(L => {
    if (L.kind !== 'shape') return;
    const r = (L.ol && L.ol.r) || 0;
    L.ol =
      t === 'rect'
        ? r
          ? { t: 'rect', r }
          : null
        : t === 'frame'
          ? { t, w: 0.12, r }
          : t === 'text'
            ? { t, text: 'HELLO', font: 'block' }
            : { t, pts: PRE[t][1](), r: 0 };
    if (t === 'text' && L.spread === null) L.spread = false;
  });
  if (mode === 'points') setMode('corners', true);
  refresh();
  save();
  if (t === 'text')
    setTimeout(() => {
      $('olText').focus();
      $('olText').select();
    }, 50);
};
$('olText').oninput = e => {
  pushUndo('oltext');
  selAll().forEach(L => {
    if (L.ol && L.ol.t === 'text') L.ol = { ...L.ol, text: e.target.value };
  });
  save();
};
$('fonts').innerHTML = Object.keys(FONTS)
  .map(
    k =>
      `<button data-fo="${k}" style="font-family:${FONTS[k][2].replace(/"/g, "'")}">${FONTS[k][0]}</button>`,
  )
  .join('');
$('fonts').onclick = e => {
  const b = e.target.closest('button');
  if (!b) return;
  pushUndo();
  selAll().forEach(L => {
    if (L.ol && L.ol.t === 'text') L.ol = { ...L.ol, font: b.dataset.fo };
  });
  refresh();
  save();
};
$('bords').innerHTML =
  '<button data-bd="">None</button>' +
  Object.keys(BORD)
    .map(k => `<button data-bd="${k}">${BORD[k][1]}</button>`)
    .join('');
$('bords').onpointerover = e => {
  const b = e.target.closest('[data-bd]'),
    k = b && BORD[b.dataset.bd];
  if (k && O && O.E) edgeP(O.E, k[0]);
}; // get it ready while you point at it
$('bords').onclick = e => {
  const b = e.target.closest('button');
  if (!b) return;
  pushUndo();
  const t = b.dataset.bd;
  selAll().forEach(L => {
    L.bd = t
      ? {
          c: t === 'xmas' || t === 'led' ? 'rainbow' : t === 'fire' ? 'rainbow' : '#7fd6ff',
          w: 1,
          sp: 1,
          ...(L.bd || {}),
          st: t,
        }
      : L.kind === 'line'
        ? { ...(L.bd || {}), st: 'neon' }
        : null;
    if (L.bd && (t === 'xmas' || t === 'led' || t === 'fire')) L.bd.c = 'rainbow';
  });
  refresh();
  save();
};
const BDC = [
  'rainbow',
  '#7fd6ff',
  '#ffffff',
  '#ff2b4a',
  '#ff8a1f',
  '#ffe14a',
  '#3dff74',
  '#2f6bff',
  '#a34dff',
  '#ff45c8',
];
$('bdCols').innerHTML =
  BDC.map(
    c =>
      `<button data-bc="${c}" aria-label="${c}">${c === 'rainbow' ? ['#f00', '#ff0', '#0f0', '#0af', '#a0f'].map(x => `<i style="background:${x}"></i>`).join('') : `<i style="background:${c}"></i>`}</button>`,
  ).join('') + '<input type="color" id="bdOwn" aria-label="Any color">';
const setBc = c => {
  pushUndo('bc');
  selAll().forEach(L => {
    if (L.bd) L.bd = { ...L.bd, c };
  });
  save();
};
$('bdCols').onclick = e => {
  const b = e.target.closest('[data-bc]');
  if (b) {
    setBc(b.dataset.bc);
    refresh();
  }
};
$('bdOwn').oninput = e => setBc(e.target.value);
$('solidT').onchange = e => {
  pushUndo();
  selAll().forEach(L => (L.solid = e.target.checked));
  refresh();
  save();
};
$('p-shp').addEventListener('click', e => {
  const b = e.target.closest('[data-sz],[data-rt]');
  if (!b) return;
  const a = selAll().filter(l => !l.lock);
  if (!a.length) return;
  pushUndo('sz');
  const pts = a.flatMap(l => l.p),
    cx = ((Math.min(...pts.map(q => q[0])) + Math.max(...pts.map(q => q[0]))) / 2) * VW,
    cy = ((Math.min(...pts.map(q => q[1])) + Math.max(...pts.map(q => q[1]))) / 2) * VH,
    k = +b.dataset.sz || 1,
    r = ((+b.dataset.rt || 0) * Math.PI) / 180,
    c = Math.cos(r) * k,
    s = Math.sin(r) * k;
  a.forEach(
    l =>
      (l.p = l.p.map(q => {
        const x = q[0] * VW - cx,
          y = q[1] * VH - cy;
        return [(cx + x * c - y * s) / VW, (cy + x * s + y * c) / VH];
      })),
  );
  save();
});
function dup() {
  const a = selAll();
  if (!a.length) return;
  pushUndo();
  const n = [],
    gm = {};
  a.forEach(L => {
    const c = J(L);
    c.id = uid();
    c.p = c.p.map(q => [q[0] + 0.03, q[1] + 0.03]);
    c.snd = false;
    if (c.group) c.group = gm[c.group] || (gm[c.group] = uid('G'));
    if (c.name)
      c.name =
        c.name.replace(/ \d+$/, '') +
        ' ' +
        (S.layers.filter(l => (l.name || '').startsWith(c.name.replace(/ \d+$/, ''))).length + 1);
    S.layers.splice(S.layers.indexOf(L) + 1, 0, c);
    n.push(c.id);
  });
  S.sel = n[0];
  S.multi = n.slice(1);
  act = { id: S.sel, k: null, i: 0 };
  refresh();
  save();
}
function delSel() {
  const a = selAll();
  if (!a.length) return;
  pushUndo();
  S.layers = S.layers.filter(l => !a.includes(l));
  a.forEach(L => {
    freePic(L.id);
    freePic(L.id + '~');
    RT.delete(L.id);
  });
  pick(null);
  act = null;
  refresh();
  save();
  hint('Deleted. Undo brings it back.', 2200);
}
$('dupB').onclick = dup;
$('delB').onclick = delSel;
$('fullB').onclick = () => {
  pushUndo();
  selAll().forEach(L => {
    if (L.kind !== 'shape' || L.lock) return;
    L.p = [
      [0, 0],
      [1, 0],
      [1, 1],
      [0, 1],
    ];
    if (L.solid) return;
    /* a full wall goes behind your doors and things, but over other full walls */
    S.layers.splice(S.layers.indexOf(L), 1);
    let i = 0;
    while (i < S.layers.length && isWall(S.layers[i])) i++;
    S.layers.splice(i, 0, L);
  });
  refresh();
  save();
};
$('squareB').onclick = () => {
  pushUndo();
  selAll().forEach(L => {
    if (L.kind !== 'shape' || L.lock) return;
    const xs = L.p.map(q => q[0]).sort((a, b) => a - b),
      ys = L.p.map(q => q[1]).sort((a, b) => a - b),
      x0 = (xs[0] + xs[1]) / 2,
      x1 = (xs[2] + xs[3]) / 2,
      y0 = (ys[0] + ys[1]) / 2,
      y1 = (ys[2] + ys[3]) / 2;
    if (x1 - x0 > 0.01 && y1 - y0 > 0.01)
      L.p = [
        [x0, y0],
        [x1, y0],
        [x1, y1],
        [x0, y1],
      ];
    L.bend = null;
    L.grid = null;
  });
  if (mode === 'grid' || mode === 'bend') setMode('corners', true);
  refresh();
  save();
};
$('lockB').onclick = () => {
  pushUndo();
  const L = selL(),
    v = !L.lock;
  selAll().forEach(l => (l.lock = v));
  refresh();
  save();
};
const moveLayer = d => {
  const L = selL();
  if (!L) return;
  const i = S.layers.indexOf(L),
    j = i + d;
  if (j < 0 || j >= S.layers.length) return;
  pushUndo();
  S.layers.splice(i, 1);
  S.layers.splice(j, 0, L);
  refresh();
  save();
};
$('upB').onclick = () => moveLayer(1);
$('downB').onclick = () => moveLayer(-1);

/* ---------- mapping bar ---------- */
$('modes').innerHTML = MODES.map(m => `<button data-m="${m[0]}" title="${m[2]}">${m[1]}</button>`).join('');
$('modes').onclick = e => {
  const b = e.target.closest('button');
  if (b) setMode(b.dataset.m);
};
$('gridOpts').onclick = e => {
  const b = e.target.closest('button'),
    L = selL();
  if (!b || !L) return;
  if (b.dataset.g) {
    pushUndo();
    selAll().forEach(l => {
      if (l.kind === 'shape') regrid(l, +b.dataset.g, +b.dataset.g);
    });
  } else if (b.id === 'foldBtn') {
    pushUndo();
    const v = !L.fold;
    selAll().forEach(l => (l.fold = v));
  } else if (b.id === 'gridReset') {
    pushUndo();
    L.grid = newGrid(L.grid.n, L.grid.m);
  }
  act = { id: L.id, k: null, i: 0 };
  refresh();
  save();
};
$('bendReset').onclick = () => {
  pushUndo();
  selAll().forEach(l => (l.bend = null));
  refresh();
  save();
};
$('ptRound').onclick = () => {
  const L = selL();
  if (!L || !L.ol || !L.ol.pts) return;
  pushUndo();
  if (act && act.k === 'p' && L.ol.pts[act.i]) L.ol.pts[act.i][2] = L.ol.pts[act.i][2] ? 0 : 1;
  else {
    const v = L.ol.pts.some(p => !p[2]) ? 1 : 0;
    L.ol.pts.forEach(p => (p[2] = v));
  }
  L.ol.t = 'poly';
  refit(L);
  refresh();
  save();
};
function delPoint() {
  const L = selL();
  if (!L || !L.ol || !L.ol.pts || !act || act.k !== 'p') {
    hint('Tap a point first.', 1500);
    return;
  }
  if (L.ol.pts.length < 4) {
    hint('An outline needs at least 3 points.', 2000);
    return;
  }
  pushUndo();
  L.ol.pts.splice(act.i, 1);
  L.ol.t = 'poly';
  act = { id: L.id, k: null, i: 0 };
  refit(L);
  refresh();
  save();
}
$('ptDel').onclick = delPoint;
$('snapB').onclick = () => {
  S.snap = !S.snap;
  syncTop();
  save();
  hint(S.snap ? 'Snap on: corners line up with other shapes.' : 'Snap off.', 1500);
};
$('lightB').onclick = () => tog('lightUp');
$('zIn').onclick = () => zoomTo(view.z * 1.5);
$('zOut').onclick = () => zoomTo(view.z / 1.5);
$('zPct').onclick = () => zoomTo(1);
const bigView = () => {
  const on = document.body.classList.toggle('big');
  pressed($('bigB'), on);
  stageKey = '';
};
$('bigB').onclick = bigView;

/* ---------- top bar ---------- */
const TOG = { show: 'showB', outl: 'outlB', blackout: 'blkB', lightUp: 'lightB' };
function tog(k) {
  S[k] = !S[k];
  if (k === 'show' && S.show) {
    S.lightUp = false;
    S.test = false;
    S.blackout = false;
  }
  if (k === 'outl' && S.outl) S.show = false;
  syncTop();
  save();
  if (k === 'show')
    hint(S.show ? 'Show time. Outlines are hidden. Press it again to edit.' : 'Back to editing.', 2200);
  if (k === 'test')
    hint(S.test ? 'Test picture is on the wall. Pick it again to turn it off.' : 'Test picture off.', 2000);
}
function syncTop() {
  for (const k in TOG) pressed($(TOG[k]), k === 'outl' ? S.outl && !S.show : S[k]);
  pressed($('snapB'), S.snap);
  $('projName').textContent = S.name || 'My wall';
  $('undoB').disabled = !hist.length;
  $('redoB').disabled = !redoS.length;
}
$('showB').onclick = () => tog('show');
$('outlB').onclick = () => tog('outl');
$('blkB').onclick = () => tog('blackout');
$('undoB').onclick = undo;
$('redoB').onclick = redo;
$('openOut').onclick = () => {
  audioOn();
  openOut();
};
$('fillB').onclick = fillOut;
$('sndPill').onclick = audioOn;
function toggleHere() {
  const o = $('localOut');
  if (outWin) {
    hint('The projector window is already open.');
    return;
  }
  const on = !o.classList.contains('on');
  o.classList.toggle('on', on);
  stageKey = '';
  if (on) {
    const r = document.documentElement.requestFullscreen && document.documentElement.requestFullscreen();
    if (r) r.catch(() => {});
    hint('Press E or Esc to come back', 2500);
  } else if (document.fullscreenElement) document.exitFullscreen().catch(() => {});
}
$('localOut').onclick = toggleHere;
function menu(btn, items) {
  const m = $('menu');
  if (!m.hidden && m.for === btn) {
    m.hidden = true;
    return;
  }
  m.for = btn;
  m.innerHTML = '';
  items.forEach(i => {
    if (i === '-') {
      m.append(document.createElement('hr'));
      return;
    }
    if (i instanceof Node) {
      m.append(i);
      return;
    }
    const b = document.createElement('button');
    b.innerHTML =
      ic(i[0]) + `<span>${esc(i[1])}</span>` + (i[3] && !small ? `<span class="k">${i[3]}</span>` : '');
    b.onclick = () => {
      m.hidden = true;
      i[2]();
    };
    m.append(b);
  });
  m.hidden = false;
  const r = btn.getBoundingClientRect(),
    w = m.offsetWidth;
  m.style.top = r.bottom + 6 + 'px';
  m.style.left = clamp(r.left, 8, innerWidth - w - 8) + 'px';
}
addEventListener(
  'pointerdown',
  e => {
    const m = $('menu');
    if (!m.hidden && !m.contains(e.target) && !(m.for && m.for.contains(e.target))) m.hidden = true;
  },
  true,
);
$('moreB').onclick = () =>
  menu($('moreB'), [
    ...(REMOTE ? [] : [['phone', 'Control it from my phone', openPhone]]),
    ['ruler', 'Fit my projector', () => toggleCoach(true)],
    ['test', S.test ? 'Turn test picture off' : 'Test picture', () => tog('test'), 'T'],
    ...(REMOTE
      ? []
      : [
          ['full', 'Full screen on this computer', toggleHere, 'E'],
          ['rec', REC ? 'Stop recording' : 'Record a video', recToggle],
        ]),
    '-',
    [
      'save',
      'Copy or paste a wall',
      () => {
        $('fileM').hidden = false;
        $('json').value = '';
      },
    ],
  ]);
const layoutOnly = () =>
  J({
    ...S,
    sel: null,
    multi: [],
    show: false,
    test: false,
    blackout: false,
    touch: null,
    act: null,
    photoShot: false,
  });
const savePS = () => {
  try {
    localStorage.setItem(PKEY, JSON.stringify(PS));
  } catch (e) {
    hint('This browser is out of space for saved walls.');
  }
  save();
};
function applyState(d) {
  pushUndo();
  const keep = S.coach;
  for (const k of [...PIC.keys()]) freePic(k);
  RT.clear();
  S = fix(J(d));
  S.coach = keep;
  act = null;
  tool = null;
  $('toolBar').hidden = true;
  view = { z: 1, x: 0.5, y: 0.5 };
  refresh();
  save();
}
$('projBtn').onclick = () => {
  const w = document.createElement('div');
  w.className = 'link';
  w.style.margin = '2px 2px 6px';
  w.innerHTML =
    '<input type="text" maxlength="40" aria-label="Name of this wall"><button class="pri">Save</button>';
  const i = w.firstChild;
  i.value = S.name || 'My wall';
  w.lastChild.onclick = () => {
    S.name = i.value.trim() || 'My wall';
    PS[S.name] = layoutOnly();
    savePS();
    syncTop();
    $('menu').hidden = true;
    hint('Saved "' + S.name + '"', 1800);
  };
  i.onkeydown = e => {
    e.stopPropagation();
    if (e.key === 'Enter') w.lastChild.click();
  };
  const rows = Object.keys(PS).map(n => {
    const d = document.createElement('div');
    d.className = 'sv';
    d.innerHTML = `<button>${esc(n)}</button><button aria-label="Delete ${esc(n)}">${ic('trash')}</button>`;
    d.firstChild.onclick = () => {
      applyState(PS[n]);
      S.name = n;
      syncTop();
      $('menu').hidden = true;
      hint('Opened "' + n + '"', 1600);
    };
    let arm = 0;
    d.lastChild.onclick = ev => {
      if (Date.now() - arm > 3000) {
        arm = Date.now();
        ev.currentTarget.textContent = 'Sure?';
        return;
      }
      delete PS[n];
      savePS();
      d.remove();
    };
    return d;
  });
  menu($('projBtn'), [
    w,
    [
      'plus',
      'New empty wall',
      () => {
        applyState(DEF());
        hint('Your old wall is one Undo away.', 3000);
      },
    ],
    ...(rows.length ? ['-'] : []),
    ...rows,
  ]);
};
$('jCopy').onclick = async () => {
  const t = JSON.stringify(layoutOnly());
  $('json').value = t;
  try {
    await navigator.clipboard.writeText(t);
    hint('Copied.');
  } catch (e) {
    $('json').select();
    hint('Select the text and copy it.');
  }
};
$('jOpen').onclick = () => {
  try {
    const d = JSON.parse($('json').value);
    if (!d || !Array.isArray(d.layers)) throw 0;
    applyState(d);
    $('fileM').hidden = true;
    hint('Opened.');
  } catch (e) {
    hint('That is not a wall. Copy the whole text and try again.');
  }
};

/* ---------- scenes and show tab ---------- */
function renderScenes() {
  $('scenes').innerHTML =
    (S.scenes.length
      ? `<button id="scPlay" class="${S.auto.on && S.auto.what === 'scenes' ? 'pri' : ''}" style="min-height:56px" aria-label="Play scenes">${ic(S.auto.on && S.auto.what === 'scenes' ? 'pause' : 'play')}</button>`
      : '') +
    S.scenes
      .map(
        s =>
          `<button class="sc" data-sc="${s.id}" aria-pressed="${s.id === S.cur}" style="${s.th ? `background-image:url(${s.th})` : ''}"><span>${esc(s.name)}</span></button>`,
      )
      .join('') +
    `<button id="scAdd" class="pln" style="min-height:56px">${ic('plus')}${S.scenes.length ? '' : 'Add a scene'}</button>` +
    (S.scenes.length ? '' : '<small>Scenes keep your mapping and change the look, with a fade.</small>');
  $('scList').innerHTML =
    S.scenes
      .map(s => `<button data-sc="${s.id}" aria-pressed="${s.id === S.cur}">${esc(s.name)}</button>`)
      .join('') +
    '<button data-sa>' +
    ic('plus') +
    'Add</button>' +
    (S.scenes.length ? '<button data-sd>Delete this one</button>' : '');
}
const scClick = e => {
  const b = e.target.closest('button');
  if (!b) return;
  if (b.dataset.sc) goScene(b.dataset.sc);
  else if (b.id === 'scAdd' || b.dataset.sa !== undefined) addScene();
  else if (b.dataset.sd !== undefined) delScene(S.cur);
  else if (b.id === 'scPlay') {
    const on = !(S.auto.on && S.auto.what === 'scenes');
    if (on && S.scenes.length < 2) {
      hint('Add a second scene first.');
      return;
    }
    S.auto.on = on;
    S.auto.what = 'scenes';
    showT = 0;
    refresh();
    save();
  }
};
$('scenes').onclick = scClick;
$('scList').onclick = scClick;
$('scenes').ondblclick = e => {
  const b = e.target.closest('.sc');
  if (!b) return;
  const s = sceneBy(b.dataset.sc),
    n = prompt('Name this scene', s.name);
  if (n) {
    s.name = n.slice(0, 24);
    refresh();
    save();
  }
};
const chk = (id, f) =>
  ($(id).onchange = e => {
    f(e.target.checked);
    refresh();
    save();
  });
chk('autoOn', v => {
  S.auto.on = v;
  showT = 0;
});
chk('autoPal', v => (S.auto.pal = v));
chk('autoBeat', v => (S.auto.beat = v));
chk('beatT', v => (S.beatGlow = v));
chk('micT', v => {
  S.mic = v;
  audioOn();
});
chk('hero', v => {
  S.hero = v;
  if (v && !SH.length) hint('Blip needs a shape to walk on.');
});
$('autoSec').onchange = e => {
  S.auto.sec = clamp(+e.target.value || 12, 2, 600);
  refresh();
  save();
};
$('autoWhat').onclick = e => {
  const b = e.target.closest('button');
  if (b) {
    S.auto.what = b.dataset.w;
    refresh();
    save();
  }
};
$('nextB').onclick = () => (S.auto.what === 'scenes' && S.scenes.length > 1 ? nextScene() : nextLook());
$('song').onchange = e => {
  const f = e.target.files[0];
  e.target.value = '';
  if (!f) return;
  const rec = { id: 'M' + uid(), name: f.name, type: 'audio', blob: f };
  makeMedia(rec);
  dbPut(rec);
  S.layers.forEach(l => (l.snd = false));
  S.song = { id: rec.id, on: true, vol: 1 };
  audioOn();
  refresh();
  save();
};
$('songP').onclick = () => {
  if (!S.song.id || (!MEDIA.has(S.song.id) && !REMOTE)) {
    hint('Choose a song first. A video plays its own sound.');
    return;
  }
  S.song.on = !S.song.on;
  audioOn();
  refresh();
  save();
};
$('touchB').onclick = () => {
  if (tool && tool.t === 'touch') endTool();
  else startTool('touch');
};
$('recBtn').onclick = recToggle;

/* ---------- video tab ---------- */
const mediaRow = (m, on) => `<div class="it${on ? ' on' : ''}">
    <button class="pk" data-m="${m.id}">${picSpan(thumbOf(m), m.type === 'audio' ? 'music' : m.type === 'image' ? 'photo' : 'video')}<b>${esc(m.name)}</b></button>
    <div><button data-rm="${m.id}" aria-label="Remove ${esc(m.name)}" title="Remove">${ic('trash')}</button></div>
  </div>`;
function renderLib() {
  if ($('p-vid').hidden) {
    renderListSoon();
    return;
  }
  const L = selL(),
    it = [...MEDIA.values()].filter(m => m.id !== 'cam' && !(S.photo && S.photo.id === m.id));
  $('lib').innerHTML = it.length
    ? it
        .map(m => mediaRow(m, (L && L.src === 'media' && L.media === m.id) || S.song.id === m.id))
        .join('')
    : '<small>None yet. Paste a link or upload one.</small>';
  if (it.some(m => m.type !== 'audio' && (!m.th || m.thTry))) renderListSoon();
}
let rlT = 0;
function renderListSoon() {
  if (rlT) return;
  rlT = setTimeout(() => {
    rlT = 0;
    renderList();
    if (!$('p-vid').hidden) renderLib();
  }, 1600);
}
$('lib').onclick = e => {
  const b = e.target.closest('button');
  if (!b) return;
  if (b.dataset.m) {
    const M = MEDIA.get(b.dataset.m);
    if (!M) return;
    if (M.type === 'audio') {
      S.layers.forEach(l => (l.snd = false));
      S.song = { ...S.song, id: M.id, on: true };
      audioOn();
      refresh();
      save();
      return;
    }
    if (intoThis()) {
      fillWith(canTake(), M.id, M.type === 'video');
      vidTo = 'this';
    } else mediaLayer(M.id, M.type === 'video');
    refresh();
    save();
  }
  if (b.dataset.rm) {
    const id = b.dataset.rm;
    if (b.dataset.sure) {
      dropMedia(id);
      if (NET) {
        SHAREDM.delete(id);
        fetch('/media/' + id, { method: 'DELETE' }).catch(() => {});
      }
      refresh();
      renderLib();
      save();
    } else {
      b.dataset.sure = '1';
      b.textContent = 'Sure?';
      b.style.width = 'auto';
      setTimeout(() => renderLib(), 2600);
    }
  }
};
$('fits').onclick = e => {
  const b = e.target.closest('button');
  if (!b) return;
  pushUndo();
  selAll().forEach(L => (L.fit = b.dataset.fit));
  refresh();
  save();
};
$('p-vid').addEventListener('click', e => {
  const b = e.target.closest('[data-turn],[data-flip]');
  if (!b) return;
  pushUndo();
  selAll().forEach(L => {
    if (b.dataset.turn) L.rot = ((L.rot || 0) + 90) % 360;
    else L[b.dataset.flip] = !L[b.dataset.flip];
  });
  refresh();
  save();
});
$('matchB').onclick = () => {
  const L = selL();
  if (!L) return;
  pushUndo();
  if (!matchMedia2(L)) hint('The video is still loading. Try again in a second.');
  refresh();
  save();
};
$('vReset').onclick = () => {
  pushUndo();
  selAll().forEach(L => Object.assign(L, { zoom: 1, px: 0, py: 0, rot: 0, flipx: false, flipy: false }));
  refresh();
  save();
};
$('vSnd').onclick = () => {
  const L = selL();
  if (L) toggleSound(L);
};
$('camB').onclick = () => {
  pushUndo();
  const L =
    selL() && selL().kind === 'shape'
      ? selL()
      : addShape({}, [
          [0.3, 0.25],
          [0.7, 0.25],
          [0.7, 0.7],
          [0.3, 0.7],
        ]);
  startMix(L);
  L.src = 'cam';
  L.flipx = true;
  refresh();
  save();
};

/* ---------- keep every button showing the truth ---------- */
/* where the next video goes: a new shape, or the picked one. A shape that already has a video keeps it unless you say so */
let vidTo = null,
  vidKey = '';
const canTake = () => selAll().filter(l => l.kind === 'shape' && !l.lock && !(l.solid && l.src === 'black')),
  intoThis = () => {
    const a = canTake();
    return a.length > 0 && (vidTo ? vidTo === 'this' : a[0].src !== 'media');
  };
const syncTo = () => {
  const k = S.sel + '|' + S.multi.length;
  if (k !== vidKey) {
    vidKey = k;
    vidTo = null;
  }
  $('vidTo').hidden = !canTake().length;
  const t = intoThis();
  $('vidTo')
    .querySelectorAll('button')
    .forEach(b => pressed(b, (b.dataset.vt === 'this') === t));
};
$('vidTo').onclick = e => {
  const b = e.target.closest('[data-vt]');
  if (b) {
    vidTo = b.dataset.vt;
    syncTo();
  }
};
$('bareB').onclick = () => {
  const L = selL();
  if (!L) return;
  if (L.kind === 'line') {
    setTab('shp');
    return;
  }
  const w = behind(L);
  if (!w) {
    add('wall');
    return;
  }
  pick(w.id);
  act = { id: w.id, k: null, i: 0 };
  refresh();
  save();
};
function syncProps() {
  syncTo();
  const L = selL(),
    sh = !!L && L.kind === 'shape',
    fx = sh && L.src === 'fx',
    D = fx ? FX.get(L.fx) : null;
  document.querySelectorAll('[data-need]').forEach(e => (e.hidden = !!L));
  document.querySelectorAll('[data-have]').forEach(e => (e.hidden = !L));
  document.querySelectorAll('[data-shape]').forEach(e => (e.hidden = !sh));
  $('fxGrid')
    .querySelectorAll('.fx')
    .forEach(b => pressed(b, fx && b.dataset.fx === L.fx));
  const p = fx ? L.pal || '' : null;
  $('pals')
    .querySelectorAll('button')
    .forEach(b => pressed(b, p !== null && b.dataset.p === p));
  $('mine').hidden = p !== 'mine';
  if (p === 'mine' && L.cols)
    $('mine')
      .querySelectorAll('input')
      .forEach((i, j) => {
        if (document.activeElement !== i) i.value = L.cols[j];
      });
  if (!L) {
    $('vidSel').hidden = true;
    return;
  }
  document.querySelectorAll('input[type=range][data-k]').forEach(i => {
    if (document.activeElement !== i || !i.matches(':active')) i.value = num(L[i.dataset.k], 1);
    outFor(i);
  });
  const line = L.kind === 'line',
    bk = sh && L.src === 'black',
    bare = line || bk; // nothing to adjust on these, so say where the picture is
  document.querySelectorAll('[data-pic]').forEach(e => (e.hidden = bare));
  $('adjBare').hidden = !bare;
  $('softRow').hidden = line;
  $('beatRow').hidden = bk && !L.bd;
  if (bare) {
    $('bareTx').textContent = line
      ? 'This is a light line. Its color and speed are in Shape.'
      : 'This one stays black. The picture is on the wall behind it.';
    $('bareB').textContent = line ? 'Open Shape' : behind(L) ? 'Change the wall' : 'Light up the wall';
  }
  $('fxSet').hidden = !fx;
  if (fx) {
    $('fxNm').textContent = D.n;
    $('txtRow').hidden = !D.text;
    if (document.activeElement !== $('fxText')) $('fxText').value = L.text || '';
    $('spread').checked = isWide(L);
    const key = D.id;
    if ($('knobs').dataset.k !== key) {
      $('knobs').dataset.k = key;
      $('knobs').innerHTML = (D.ks || [])
        .map(
          (k, i) =>
            `<label class="sl">${esc(k[0])}<output></output><input type="range" data-n="${i}" min="0" max="1" step=".01" data-d="${k[1]}"></label>`,
        )
        .join('');
    }
    const kv = knobs(L);
    $('knobs')
      .querySelectorAll('input')
      .forEach((i, j) => {
        if (!i.matches(':active')) i.value = kv[j];
        outFor(i);
      });
  }
  $('blends')
    .querySelectorAll('button')
    .forEach(b => pressed(b, b.dataset.bl === (L.blend || 'normal')));
  $('beatL').checked = L.beat !== false;
  const fl = L.fl || {};
  $('filts')
    .querySelectorAll('button')
    .forEach(b => pressed(b, !!fl[b.dataset.fl]));
  const act2 = FILT.filter(f => fl[f[0]] && f.length > 3),
    fk = act2.map(f => f[0]).join();
  if ($('filtSl').dataset.k !== fk) {
    $('filtSl').dataset.k = fk;
    $('filtSl').innerHTML = act2
      .map(
        f =>
          `<label class="sl">${f[1]}<output></output><input type="range" data-f="${f[0]}" min="${f[3]}" max="${f[4]}" step="${f[5]}" data-d="${f[2]}"></label>`,
      )
      .join('');
  }
  $('filtSl')
    .querySelectorAll('input')
    .forEach(i => {
      if (!i.matches(':active')) i.value = fl[i.dataset.f];
      outFor(i);
    });
  if (document.activeElement !== $('shpName')) {
    $('shpName').value = L.name || '';
    $('shpName').placeholder = nameOf(L);
  }
  const o = L.ol,
    t = o ? (o.t === 'poly' ? '' : o.t) : 'rect';
  $('outs')
    .querySelectorAll('button')
    .forEach(b => pressed(b, sh && b.dataset.o === t));
  $('olTextRow').hidden = $('fonts').hidden = !(o && o.t === 'text');
  if (o && o.t === 'text') {
    if (document.activeElement !== $('olText')) $('olText').value = o.text || '';
    $('fonts')
      .querySelectorAll('button')
      .forEach(b => pressed(b, b.dataset.fo === (o.font || 'block')));
  }
  $('olR').hidden = !!(o && (o.t === 'text' || o.t === 'ell'));
  $('olRr').value = (o && o.r) || 0;
  outFor($('olRr'));
  $('olW').hidden = !(o && o.t === 'frame');
  if (o && o.t === 'frame') {
    $('olWw').value = num(o.w, 0.12);
    outFor($('olWw'));
  }
  const b = L.bd;
  $('bords')
    .querySelectorAll('button')
    .forEach(x => pressed(x, x.dataset.bd === (b ? b.st : '')));
  $('bdOpts').hidden = !b;
  if (b) {
    document.querySelectorAll('input[data-b]').forEach(i => {
      if (!i.matches(':active')) i.value = num(b[i.dataset.b], 1);
      outFor(i);
    });
    $('bdCols')
      .querySelectorAll('button')
      .forEach(x => pressed(x, x.dataset.bc === b.c));
    if (b.c && b.c[0] === '#') $('bdOwn').value = b.c;
  }
  $('solidT').checked = !!L.solid;
  $('lockB').textContent = L.lock ? 'Unlock' : 'Lock';
  const m = sh && (L.src === 'media' || L.src === 'cam');
  $('vidSel').hidden = !m;
  if (m) {
    const M = MEDIA.get(L.media);
    $('vHush').hidden = !(L.snd && M && (M.hush || silent(M)));
    $('vSnd').innerHTML = ic(L.snd ? 'snd' : 'mute') + (L.snd ? 'On' : 'Off');
    pressed($('vSnd'), L.snd);
    $('vSnd').disabled = L.src === 'cam' || !!(M && M.type !== 'video');
    $('fits')
      .querySelectorAll('button')
      .forEach(x => pressed(x, x.dataset.fit === L.fit));
  }
}
function syncUI() {
  $('autoOn').checked = S.auto.on;
  if (document.activeElement !== $('autoSec')) $('autoSec').value = S.auto.sec;
  $('autoPal').checked = S.auto.pal;
  $('autoBeat').checked = S.auto.beat;
  $('autoWhat')
    .querySelectorAll('button')
    .forEach(b => pressed(b, b.dataset.w === S.auto.what));
  $('nextB').textContent = S.auto.what === 'scenes' ? 'Next scene now' : 'Next look now';
  $('beatT').checked = S.beatGlow;
  $('micT').checked = !!S.mic;
  $('hero').checked = S.hero;
  document.querySelectorAll('input[data-s]').forEach(i => {
    if (!i.matches(':active')) i.value = num(S[i.dataset.s], +i.dataset.d);
    outFor(i);
  });
  const M = MEDIA.get(S.song.id);
  $('songP').textContent = S.song.on && S.song.id ? 'Pause' : 'Play';
  $('songNm').textContent = S.song.id ? (M ? M.name : 'A song on the computer') : '';
}
function refresh() {
  renderList();
  syncTop();
  syncMode();
  syncProps();
  syncUI();
  renderScenes();
  if (!$('p-vid').hidden) renderLib();
  $('start').hidden = S.layers.length > 0 || !!tool || (REMOTE && !net.ok);
}

/* ---------- keys ---------- */
function onKey(e) {
  const t = (e.target.tagName || '').toLowerCase(),
    ty = e.target.type;
  if (t === 'textarea' || t === 'select' || (t === 'input' && !['range', 'checkbox', 'color'].includes(ty)))
    return;
  const k = e.key.toLowerCase(),
    mod = e.ctrlKey || e.metaKey;
  if (mod && k === 'z') {
    e.preventDefault();
    if (e.shiftKey) {
      redo();
    } else {
      undo();
    }
    return;
  }
  if (mod && k === 'y') {
    e.preventDefault();
    redo();
    return;
  }
  if (mod && k === 'd') {
    e.preventDefault();
    dup();
    return;
  }
  if (mod && k === 'a') {
    e.preventDefault();
    const a = S.layers.filter(l => l.kind === 'shape');
    if (a.length) {
      S.sel = a[0].id;
      S.multi = a.slice(1).map(l => l.id);
      refresh();
      save();
    }
    return;
  }
  if (mod) return;
  if (k === 'escape') {
    const o = [...document.querySelectorAll('.ovl')].find(x => !x.hidden);
    if (!$('menu').hidden) {
      $('menu').hidden = true;
      return;
    }
    if (coachOn) {
      toggleCoach(false);
      return;
    }
    if (o) {
      closeOvl(o);
      return;
    }
    if (tool) {
      tool = null;
      endTool();
      return;
    }
    if ($('localOut').classList.contains('on')) {
      toggleHere();
      return;
    }
    pick(null);
    act = null;
    refresh();
    save();
    return;
  }
  if (tool && k === 'enter') {
    finishTool();
    return;
  }
  if (t === 'input' && k.startsWith('arrow')) return;
  const mv = { arrowleft: [-1, 0], arrowright: [1, 0], arrowup: [0, -1], arrowdown: [0, 1] }[k];
  if (mv) {
    if (!selL()) return;
    e.preventDefault();
    nudge(mv[0], mv[1], e.shiftKey ? 10 : e.altKey ? 0.25 : 1);
    return;
  }
  if (k === 'delete' || k === 'backspace') {
    e.preventDefault();
    if (act && act.k === 'p' && mode === 'points') delPoint();
    else delSel();
    return;
  }
  if (t === 'button' && (k === ' ' || k === 'enter')) return;
  const f = {
    h: () => tog('show'),
    o: () => tog('outl'),
    l: () => tog('lightUp'),
    t: () => tog('test'),
    b: () => tog('blackout'),
    f: bigView,
    e: toggleHere,
    p: () => {
      S.auto.on = !S.auto.on;
      showT = 0;
      refresh();
      save();
      hint(S.auto.on ? 'Auto-play on' : 'Auto-play off', 1200);
    },
    d: dup,
    ' ': () => $('nextB').click(),
    1: () => setMode('corners'),
    2: () => setMode('bend'),
    3: () => setMode('grid'),
    4: () => setMode('points'),
    5: () => setMode('pic'),
    '+': () => zoomTo(view.z * 1.5),
    '=': () => zoomTo(view.z * 1.5),
    '-': () => zoomTo(view.z / 1.5),
    0: () => zoomTo(1),
  }[k];
  if (f) {
    e.preventDefault();
    f();
  }
}
addEventListener('keydown', e => {
  if (e.key === 'Alt') noSnap = true;
  onKey(e);
});
addEventListener('keyup', e => {
  if (e.key === 'Alt') noSnap = false;
});
/* the arrow pad on the phone */
let nPx = 1;
{
  let nt = 0;
  const stop = () => clearInterval(nt);
  $('nudge')
    .querySelectorAll('[data-n]')
    .forEach(b => {
      const [x, y] = b.dataset.n.split(',').map(Number);
      b.addEventListener('pointerdown', e => {
        e.preventDefault();
        stop();
        nudge(x, y, nPx);
        const t0 = performance.now();
        nt = setInterval(() => {
          if (performance.now() - t0 > 350) nudge(x, y, nPx);
        }, 45);
      });
      ['pointerup', 'pointercancel', 'pointerleave'].forEach(v => b.addEventListener(v, stop));
    });
  $('nStep').onclick = () => {
    nPx = nPx === 1 ? 5 : nPx === 5 ? 0.25 : 1;
    $('nStep').textContent = nPx === 0.25 ? '¼ px' : nPx + ' px';
  };
}
addEventListener('resize', layoutUI);
