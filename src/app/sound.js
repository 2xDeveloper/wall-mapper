/* =============== sound: videos, songs, microphone, and the beat =============== */
const A = {
  ctx: null,
  mix: null,
  an: null,
  buf: null,
  spec: new Uint8Array(64),
  lv: 0,
  bands: [0, 0, 0],
  beat: 0,
  hit: false,
  avg: 0.15,
  last: 0,
  live: false,
  quiet: 9,
  need: false,
  mic: null,
  micAsk: false,
};
const running = () => !!A.ctx && A.ctx.state === 'running';
/* browsers only allow sound after a click, so every click tries to switch it on */
function audioOn() {
  if (REMOTE) return;
  if (!A.ctx) {
    const C = window.AudioContext || window.webkitAudioContext;
    if (!C) return;
    A.ctx = new C({ latencyHint: 'playback' });
    A.mix = A.ctx.createGain();
    A.an = A.ctx.createAnalyser();
    A.an.fftSize = 2048;
    A.an.smoothingTimeConstant = 0.72;
    A.mix.connect(A.an);
    A.mix.connect(A.ctx.destination);
    A.buf = new Uint8Array(A.an.frequencyBinCount);
    A.ctx.onstatechange = () => sndNote();
  }
  if (A.ctx.state !== 'running') A.ctx.resume().catch(() => {});
}
['pointerdown', 'keydown'].forEach(ev =>
  addEventListener(
    ev,
    () => {
      if (A.need || S.mic || !A.ctx) audioOn();
    },
    true,
  ),
);
function route(M) {
  if (M.node) return true;
  try {
    M.node = A.ctx.createMediaElementSource(M.el);
    M.gain = A.ctx.createGain();
    M.gain.gain.value = 0;
    M.node.connect(M.gain);
    M.gain.connect(A.mix);
    return true;
  } catch (e) {
    return false;
  }
}
/* some videos have no sound at all. Chrome counts the sound it has decoded */
const silent = M =>
  M.type === 'video' &&
  M.el.webkitAudioDecodedByteCount === 0 &&
  M.el.currentTime > 1.5 &&
  M.el.readyState >= 2;
function stepSound(now, dt) {
  const on = new Map(),
    use = (id, sp, v) => {
      const o = on.get(id) || { v: 0, sp };
      o.v = Math.max(o.v, v);
      on.set(id, o);
    };
  S.layers.forEach(L => {
    if (L.kind !== 'shape') return;
    const r = RT.get(L.id);
    if (L.src === 'media' && L.media && (L.vis || (r && r.fade > 0)))
      use(L.media, L.speed, L.snd && L.vis ? L.vol : 0);
    if (r && r.old && r.old.src === 'media' && r.old.media) use(r.old.media, r.old.speed, 0);
  });
  if (S.song.id && S.song.on && MEDIA.has(S.song.id) && !REMOTE) use(S.song.id, 1, S.song.vol);
  let need = false,
    voice = null,
    voices = 0;
  MEDIA.forEach(M => {
    if (M.type === 'image' || (REMOTE && M.type === 'audio')) return;
    const o = on.get(M.id),
      el = M.el;
    if (!o) {
      if (!el.paused) el.pause();
      if (M.gain) M.gain.gain.value = 0;
      return;
    }
    wake(M);
    const want = o.v > 0 && !REMOTE;
    if (want && !running()) need = true;
    const loud = want && running() && route(M);
    if (el.muted === loud) el.muted = !loud;
    if (loud && M.type === 'video' && !el.paused && el.readyState > 2) {
      voice = M;
      voices++;
    }
    if (M.gain) {
      const g = loud ? o.v * num(S.vol, 1) : 0;
      M.gain.gain.value += (g - M.gain.gain.value) * Math.min(1, dt * 8);
    }
    const sp = clamp(o.sp, 0, 4);
    if (sp < 0.07) {
      if (!el.paused) el.pause();
      return;
    }
    if (Math.abs(el.playbackRate - sp) > 0.01)
      try {
        el.playbackRate = sp;
      } catch (e) {}
    if (M.type === 'audio' && !running()) return;
    if (el.paused && el.readyState >= 2 && !M.hold && now - (M.tryAt || 0) > 700) {
      M.tryAt = now;
      el.play().catch(() => {});
    }
  });
  if (need !== A.need) {
    A.need = need;
    sndNote();
  }
  // microphone, for music from a real speaker in the room
  if (!REMOTE) {
    if (S.mic && !A.mic && !A.micAsk && running()) openMic();
    if (!S.mic && A.mic) {
      A.mic.s.getTracks().forEach(t => t.stop());
      try {
        A.mic.n.disconnect();
      } catch (e) {}
      A.mic = null;
    }
  }
  A.hit = false;
  let any = false;
  if (running() && A.an) {
    A.an.getByteFrequencyData(A.buf);
    const hz = A.ctx.sampleRate / 2048;
    let lo = 0,
      mi = 0,
      hi = 0;
    for (let i = 0; i < 64; i++) {
      const f0 = 38 * Math.pow(300, i / 64),
        f1 = 38 * Math.pow(300, (i + 1) / 64),
        a = Math.max(1, Math.floor(f0 / hz)),
        b = Math.max(a + 1, Math.ceil(f1 / hz));
      let m = 0;
      for (let k = a; k < b; k++) m = Math.max(m, A.buf[k]);
      m *= 0.82 + (i / 64) * 0.5;
      m = Math.min(255, m);
      A.spec[i] = Math.max(m, A.spec[i] * Math.exp(-dt * 7));
      if (i < 14) lo += m;
      else if (i < 40) mi += m;
      else hi += m;
    }
    // some videos have a sound track with nothing in it: say so, instead of leaving people guessing
    if (voices === 1 && !S.mic && !S.song.on && voice.gain && voice.gain.gain.value > 0.2) {
      let mx = 0;
      for (let i = 1; i < 700; i++) if (A.buf[i] > mx) mx = A.buf[i];
      if (mx) {
        voice.quiet = 0;
        if (voice.hush) {
          voice.hush = false;
          syncProps();
        }
      } else if ((voice.quiet = (voice.quiet || 0) + dt) > 4 && !voice.hush) {
        voice.hush = true;
        hint('This video has no sound in it. The video itself is silent.', 5000);
        syncProps();
      }
    }
    let s = 0;
    for (let i = 2; i < 9; i++) s += A.buf[i];
    const e = s / 7 / 255,
      k = 1 - Math.exp(-dt * 18);
    any = s > 40 || mi > 400;
    A.bands = [lo / 14 / 255, mi / 26 / 255, hi / 24 / 255].map((v, i) => A.bands[i] + (v - A.bands[i]) * k);
    A.lv += (e - A.lv) * k;
    A.avg += (e - A.avg) * Math.min(1, dt * 1.6);
    if (e > A.avg * 1.17 && e > 0.28 && now - A.last > 270) {
      A.last = now;
      A.beat = 1;
      A.hit = true;
    }
  }
  A.quiet = any ? 0 : A.quiet + dt;
  A.live = A.quiet < 1.5;
  A.beat *= Math.exp(-dt * 6.5);
  // nothing playing: keep the sound bars gently moving so they never look broken
  if (!A.live) {
    const t = now / 1000,
      k = 1 - Math.exp(-dt * 4);
    for (let i = 0; i < 64; i++) {
      const v =
        70 * Math.exp(-i / 40) * (0.55 + 0.45 * Math.sin(t * 1.9 + i * 0.55) * Math.sin(t * 0.8 + i * 0.21)) +
        14;
      A.spec[i] += (v - A.spec[i]) * k;
    }
    A.bands = A.bands.map((v, i) => v + ([0.22, 0.18, 0.12][i] - v) * k);
    A.lv += (0.0 - A.lv) * k;
  }
  const m = $('lvl');
  if (m && m.offsetParent) m.style.transform = `scaleX(${A.live ? clamp(A.lv * 1.15, 0, 1) : 0})`;
}
async function openMic() {
  A.micAsk = true;
  try {
    const s = await navigator.mediaDevices.getUserMedia({
      audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: true },
    });
    const n = A.ctx.createMediaStreamSource(s),
      g = A.ctx.createGain();
    g.gain.value = 1.6;
    n.connect(g);
    g.connect(A.an);
    A.mic = { s, n };
    hint('Listening to the room. Play music out loud.', 3000);
  } catch (e) {
    S.mic = false;
    save();
    syncUI();
    hint('Chrome did not get the microphone. Click the icon in the address bar and allow it.', 6000);
  }
  A.micAsk = false;
}
function sndNote() {
  const n = $('sndPill');
  if (n) n.hidden = !A.need;
}
function toggleSound(L) {
  pushUndo();
  if (L.snd) {
    L.snd = false;
  } else {
    soloSound(L);
    const M = MEDIA.get(L.media);
    if (M && silent(M))
      hint('This video file has no sound in it. Add its link again to get the version with sound.', 6000);
  }
  refresh();
  save();
}
