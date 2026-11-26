/* Linh âm: tiếng gió trong điện, chuông ngọc và tiếng vận công.
   Mặc định BẬT, khởi động sau thao tác đầu tiên của người dùng (chính sách autoplay của trình duyệt). */
(function () {
  const U = IA.u;
  const KEY = IA.config.storageKeys.sound;

  let ctx = null, master = null, ambGain = null, windSrc = null, started = false;
  let enabled = U.store.get(KEY, true) !== false;
  let bellTimer = null;
  const nodes = [];

  function ensure() {
    if (ctx) return ctx;
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    try { ctx = new AC(); } catch (e) { return null; }
    master = ctx.createGain();
    master.gain.value = 0;
    master.connect(ctx.destination);
    return ctx;
  }

  function noiseBuffer(seconds) {
    const len = Math.floor(ctx.sampleRate * seconds);
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const d = buf.getChannelData(0);
    let b0 = 0, b1 = 0, b2 = 0;
    for (let i = 0; i < len; i++) {
      const w = Math.random() * 2 - 1;
      b0 = 0.997 * b0 + w * 0.0555179;
      b1 = 0.963 * b1 + w * 0.0750759;
      b2 = 0.57 * b2 + w * 0.153852;
      d[i] = (b0 + b1 + b2 + w * 0.1848) * 0.22;
    }
    return buf;
  }

  function startAmbience() {
    if (started || !ctx) return;
    started = true;

    ambGain = ctx.createGain();
    ambGain.gain.value = 0.5;
    const lp = ctx.createBiquadFilter();
    lp.type = 'lowpass'; lp.frequency.value = 620; lp.Q.value = 0.4;
    ambGain.connect(lp); lp.connect(master);

    [110, 164.81, 220].forEach((f, i) => {
      const o = ctx.createOscillator();
      o.type = i === 2 ? 'triangle' : 'sine';
      o.frequency.value = f;
      o.detune.value = (i - 1) * 6;
      const g = ctx.createGain();
      g.gain.value = i === 2 ? 0.035 : 0.075;
      const lfo = ctx.createOscillator();
      lfo.frequency.value = 0.045 + i * 0.021;
      const lg = ctx.createGain(); lg.gain.value = i === 2 ? 0.022 : 0.045;
      lfo.connect(lg); lg.connect(g.gain);
      o.connect(g); g.connect(ambGain);
      o.start(); lfo.start();
      nodes.push(o, lfo);
    });

    windSrc = ctx.createBufferSource();
    windSrc.buffer = noiseBuffer(6);
    windSrc.loop = true;
    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass'; bp.frequency.value = 480; bp.Q.value = 0.7;
    const wg = ctx.createGain(); wg.gain.value = 0.16;
    const wlfo = ctx.createOscillator(); wlfo.frequency.value = 0.06;
    const wlg = ctx.createGain(); wlg.gain.value = 260;
    wlfo.connect(wlg); wlg.connect(bp.frequency);
    windSrc.connect(bp); bp.connect(wg); wg.connect(master);
    windSrc.start(); wlfo.start();
    nodes.push(windSrc, wlfo);

    scheduleBell();
  }

  function scheduleBell() {
    clearTimeout(bellTimer);
    bellTimer = setTimeout(() => {
      if (enabled && ctx && ctx.state === 'running' && !document.hidden) {
        const scale = [523.25, 587.33, 698.46, 783.99, 1046.5];
        bell(U.pick(scale), 0.045, 3.4);
      }
      scheduleBell();
    }, U.randInt(17000, 38000));
  }

  function bell(freq, vol, dur) {
    if (!ctx || !enabled) return;
    const t = ctx.currentTime;
    const g = ctx.createGain();
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(vol, t + 0.012);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    g.connect(master);
    [1, 2.02, 3.01, 4.7].forEach((m, i) => {
      const o = ctx.createOscillator();
      o.type = 'sine'; o.frequency.value = freq * m;
      const og = ctx.createGain(); og.gain.value = [1, 0.42, 0.2, 0.09][i];
      o.connect(og); og.connect(g);
      o.start(t); o.stop(t + dur + 0.05);
    });
  }

  function blip(freq, vol, dur, type) {
    if (!ctx || !enabled) return;
    const t = ctx.currentTime;
    const o = ctx.createOscillator();
    o.type = type || 'sine';
    o.frequency.setValueAtTime(freq, t);
    const g = ctx.createGain();
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(vol, t + 0.008);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g); g.connect(master);
    o.start(t); o.stop(t + dur + 0.02);
    return o;
  }

  function sweep(up) {
    if (!ctx || !enabled) return;
    const t = ctx.currentTime;
    const s = ctx.createBufferSource();
    s.buffer = noiseBuffer(1.2);
    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass'; bp.Q.value = 3.2;
    bp.frequency.setValueAtTime(up ? 320 : 2200, t);
    bp.frequency.exponentialRampToValueAtTime(up ? 2600 : 260, t + 0.55);
    const g = ctx.createGain();
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(0.1, t + 0.09);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.62);
    s.connect(bp); bp.connect(g); g.connect(master);
    s.start(t); s.stop(t + 0.7);
  }

  const api = {
    get enabled() { return enabled; },

    unlock() {
      if (!enabled) return;
      const c = ensure();
      if (!c) return;
      if (c.state === 'suspended') c.resume().catch(() => { });
      startAmbience();
      master.gain.cancelScheduledValues(c.currentTime);
      master.gain.setTargetAtTime(0.17, c.currentTime, 1.4);
    },

    setEnabled(on) {
      enabled = !!on;
      U.store.set(KEY, enabled);
      if (enabled) { api.unlock(); }
      else if (ctx && master) {
        master.gain.cancelScheduledValues(ctx.currentTime);
        master.gain.setTargetAtTime(0, ctx.currentTime, 0.25);
      }
      return enabled;
    },

    toggle() { return api.setEnabled(!enabled); },

    cue(name) {
      if (!enabled) return;
      const c = ensure();
      if (!c || c.state !== 'running') return;
      switch (name) {
        case 'tick': blip(1180, 0.028, 0.07, 'sine'); break;
        case 'focus': blip(760, 0.022, 0.11, 'triangle'); break;
        case 'toggle': blip(540, 0.035, 0.1, 'square'); break;
        case 'chime': bell(880, 0.07, 1.6); break;
        case 'error': {
          const o = blip(196, 0.075, 0.42, 'sawtooth');
          if (o) o.frequency.exponentialRampToValueAtTime(88, c.currentTime + 0.4);
          break;
        }
        case 'whoosh': sweep(true); break;
        case 'portal': sweep(false); bell(523.25, 0.05, 1.9); break;
        case 'breakthrough':
          [523.25, 659.25, 783.99, 1046.5, 1318.5].forEach((f, i) => setTimeout(() => bell(f, 0.085, 2.6), i * 105));
          sweep(true);
          break;
        case 'levelup':
          [659.25, 880, 1174.7].forEach((f, i) => setTimeout(() => bell(f, 0.08, 2.2), i * 130));
          break;
        case 'complete': bell(1046.5, 0.06, 1.2); break;
        default: break;
      }
    },

    suspendForHidden(hidden) {
      if (!ctx || !master) return;
      if (!enabled) return;
      master.gain.setTargetAtTime(hidden ? 0 : 0.17, ctx.currentTime, 0.4);
    }
  };

  ['pointerdown', 'keydown', 'touchstart'].forEach(ev =>
    window.addEventListener(ev, function once() {
      api.unlock();
      ['pointerdown', 'keydown', 'touchstart'].forEach(e2 => window.removeEventListener(e2, once));
    }, { once: true, passive: true })
  );

  document.addEventListener('visibilitychange', () => api.suspendForHidden(document.hidden));

  IA.audio = api;
})();