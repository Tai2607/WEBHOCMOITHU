/* Linh khí trận: hạt sáng, tinh tú, phù văn và thị sai con trỏ */
(function () {
  const U = IA.u;
  const canvas = U.qs('#fxCanvas');
  const ctx = canvas.getContext('2d', { alpha: true });
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  const HUES = ['#f2c14e', '#34f5c5', '#b98cff', '#60a5fa', '#ff4fd8'];
  const GLYPHS = '天地玄黃宇宙洪荒日月盈昃辰宿列張寒來暑往秋收冬藏'.split('');
  const TRIGRAMS = ['☰', '☱', '☲', '☳', '☴', '☵', '☶', '☷'];

  let W = 0, H = 0, dpr = 1;
  let motes = [], stars = [], sparks = [], shooting = null;
  let sprites = {};
  let energy = 0, targetEnergy = 0;
  let running = false, rafId = 0, last = 0, t = 0;

  function makeSprite(color) {
    const s = document.createElement('canvas');
    const size = 48; s.width = size; s.height = size;
    const c = s.getContext('2d');
    const g = c.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
    g.addColorStop(0, color);
    g.addColorStop(0.22, color + 'cc');
    g.addColorStop(0.55, color + '33');
    g.addColorStop(1, color + '00');
    c.fillStyle = g;
    c.beginPath(); c.arc(size / 2, size / 2, size / 2, 0, Math.PI * 2); c.fill();
    return s;
  }

  function buildSprites() { HUES.forEach(h => { sprites[h] = makeSprite(h); }); }

  function seed() {
    const area = W * H;
    const moteCount = U.clamp(Math.round(area / 15000), 34, 120);
    const starCount = U.clamp(Math.round(area / 9000), 40, 170);
    motes = Array.from({ length: moteCount }, () => newMote(true));
    stars = Array.from({ length: starCount }, () => ({
      x: Math.random() * W,
      y: Math.random() * H * 0.72,
      r: U.rand(0.4, 1.5),
      a: U.rand(0.18, 0.8),
      p: Math.random() * Math.PI * 2,
      s: U.rand(0.4, 1.6)
    }));
  }

  function newMote(anywhere) {
    const hue = U.pick(HUES);
    return {
      x: Math.random() * W,
      y: anywhere ? Math.random() * H : H + U.rand(10, 90),
      r: U.rand(1.1, 4.2),
      vy: U.rand(6, 26),
      vx: U.rand(-7, 7),
      hue,
      a: U.rand(0.22, 0.75),
      p: Math.random() * Math.PI * 2,
      w: U.rand(0.25, 0.9)
    };
  }

  function resize() {
    const rect = canvas.getBoundingClientRect();
    W = Math.max(1, rect.width); H = Math.max(1, rect.height);
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.round(W * dpr);
    canvas.height = Math.round(H * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    seed();
    if (reduced) drawStatic();
  }

  function drawStatic() {
    ctx.clearRect(0, 0, W, H);
    stars.forEach(s => {
      ctx.globalAlpha = s.a * 0.7;
      ctx.fillStyle = '#f6ecd9';
      ctx.fillRect(s.x, s.y, s.r, s.r);
    });
    motes.forEach(m => {
      ctx.globalAlpha = m.a * 0.6;
      const sp = sprites[m.hue];
      ctx.drawImage(sp, m.x - m.r * 3, m.y - m.r * 3, m.r * 6, m.r * 6);
    });
    ctx.globalAlpha = 1;
  }

  function frame(now) {
    if (!running) return;
    rafId = requestAnimationFrame(frame);
    const dt = Math.min(0.05, (now - last) / 1000 || 0.016);
    last = now; t += dt;
    energy += (targetEnergy - energy) * Math.min(1, dt * 3.2);

    ctx.clearRect(0, 0, W, H);

    /* tinh tú */
    for (let i = 0; i < stars.length; i++) {
      const s = stars[i];
      const tw = 0.55 + 0.45 * Math.sin(t * s.s + s.p);
      ctx.globalAlpha = s.a * tw;
      ctx.fillStyle = i % 7 === 0 ? '#ffe08a' : i % 5 === 0 ? '#a8cdff' : '#f6ecd9';
      ctx.fillRect(s.x, s.y, s.r, s.r);
    }

    /* sao băng */
    if (!shooting && Math.random() < 0.0022) {
      shooting = { x: U.rand(W * 0.1, W * 0.9), y: U.rand(0, H * 0.35), vx: U.rand(-380, -160), vy: U.rand(120, 240), life: 1 };
    }
    if (shooting) {
      shooting.x += shooting.vx * dt; shooting.y += shooting.vy * dt; shooting.life -= dt * 0.85;
      if (shooting.life <= 0) shooting = null;
      else {
        const g = ctx.createLinearGradient(shooting.x, shooting.y, shooting.x - shooting.vx * 0.16, shooting.y - shooting.vy * 0.16);
        g.addColorStop(0, 'rgba(255,240,200,' + (0.8 * shooting.life) + ')');
        g.addColorStop(1, 'rgba(255,240,200,0)');
        ctx.globalAlpha = 1; ctx.strokeStyle = g; ctx.lineWidth = 1.7; ctx.lineCap = 'round';
        ctx.beginPath(); ctx.moveTo(shooting.x, shooting.y);
        ctx.lineTo(shooting.x - shooting.vx * 0.16, shooting.y - shooting.vy * 0.16); ctx.stroke();
      }
    }

    /* linh khí */
    const boost = 1 + energy * 1.5;
    for (let i = 0; i < motes.length; i++) {
      const m = motes[i];
      m.p += dt * m.w;
      m.y -= m.vy * dt * boost;
      m.x += (m.vx + Math.sin(m.p) * 13) * dt;
      if (m.y < -30 || m.x < -60 || m.x > W + 60) { motes[i] = newMote(false); continue; }
      const pulse = 0.65 + 0.35 * Math.sin(m.p * 1.7);
      ctx.globalAlpha = U.clamp(m.a * pulse * (0.8 + energy * 0.55), 0, 1);
      const size = m.r * (5.5 + energy * 2.2);
      ctx.drawImage(sprites[m.hue], m.x - size / 2, m.y - size / 2, size, size);
    }

    /* vụ nổ linh khí */
    for (let i = sparks.length - 1; i >= 0; i--) {
      const s = sparks[i];
      s.life -= dt / s.dur;
      if (s.life <= 0) { sparks.splice(i, 1); continue; }
      s.vy += 42 * dt;
      s.vx *= 0.985; s.vy *= 0.985;
      s.x += s.vx * dt; s.y += s.vy * dt;
      ctx.globalAlpha = U.clamp(s.life, 0, 1) * 0.95;
      const size = s.r * (2 + s.life * 5);
      ctx.drawImage(sprites[s.hue], s.x - size / 2, s.y - size / 2, size, size);
    }

    ctx.globalAlpha = 1;
  }

  function start() {
    if (running || reduced) return;
    running = true; last = performance.now();
    rafId = requestAnimationFrame(frame);
  }
  function stop() { running = false; cancelAnimationFrame(rafId); }

  /* phù văn & bát quái trên vòng trận */
  function buildFormation() {
    const g = U.qs('#fmGlyphs');
    const tg = U.qs('#fmTrigrams');
    if (!g || !tg) return;
    const NS = 'http://www.w3.org/2000/svg';
    g.innerHTML = ''; tg.innerHTML = '';
    GLYPHS.forEach((ch, i) => {
      const ang = (i / GLYPHS.length) * Math.PI * 2 - Math.PI / 2;
      const r = 246;
      const el = document.createElementNS(NS, 'text');
      el.setAttribute('x', (300 + Math.cos(ang) * r).toFixed(1));
      el.setAttribute('y', (300 + Math.sin(ang) * r).toFixed(1));
      el.textContent = ch;
      g.appendChild(el);
    });
    TRIGRAMS.forEach((ch, i) => {
      const ang = (i / TRIGRAMS.length) * Math.PI * 2 - Math.PI / 2;
      const r = 192;
      const el = document.createElementNS(NS, 'text');
      el.setAttribute('x', (300 + Math.cos(ang) * r).toFixed(1));
      el.setAttribute('y', (300 + Math.sin(ang) * r).toFixed(1));
      el.textContent = ch;
      tg.appendChild(el);
    });
  }

  /* thị sai */
  let px = 0, py = 0, tx = 0, ty = 0, parallaxRaf = 0;
  const layers = () => U.qsa('#temple g[data-depth]');
  let cachedLayers = null;
  function parallaxLoop() {
    px += (tx - px) * 0.07; py += (ty - py) * 0.07;
    if (!cachedLayers) cachedLayers = layers();
    cachedLayers.forEach(l => {
      const d = parseFloat(l.dataset.depth) || 0;
      l.style.transform = `translate(${(-px * d * 46).toFixed(2)}px, ${(-py * d * 30).toFixed(2)}px)`;
    });
    const fm = U.qs('#formation');
    if (fm) fm.style.marginLeft = (-px * 14).toFixed(1) + 'px';
    if (Math.abs(tx - px) > 0.001 || Math.abs(ty - py) > 0.001) parallaxRaf = requestAnimationFrame(parallaxLoop);
    else parallaxRaf = 0;
  }

  function onPointer(e) {
    if (reduced) return;
    const cx = (e.clientX / window.innerWidth) * 2 - 1;
    const cy = (e.clientY / window.innerHeight) * 2 - 1;
    tx = U.clamp(cx, -1, 1); ty = U.clamp(cy, -1, 1);
    if (!parallaxRaf) parallaxRaf = requestAnimationFrame(parallaxLoop);
  }

  let resizeTimer = null;
  window.addEventListener('resize', () => {
    clearTimeout(resizeTimer);
    resizeTimer = setTimeout(() => { cachedLayers = null; resize(); }, 160);
  }, { passive: true });

  document.addEventListener('visibilitychange', () => { document.hidden ? stop() : start(); });

  IA.fx = {
    init() {
      buildSprites();
      buildFormation();
      resize();
      start();
      window.addEventListener('pointermove', onPointer, { passive: true });
    },
    burst(x, y, n) {
      if (reduced) return;
      const count = n || 40;
      for (let i = 0; i < count; i++) {
        const a = Math.random() * Math.PI * 2;
        const sp = U.rand(60, 460);
        sparks.push({
          x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - 40,
          r: U.rand(1.2, 3.6), hue: U.pick(HUES), life: 1, dur: U.rand(0.7, 1.7)
        });
      }
      if (sparks.length > 420) sparks.splice(0, sparks.length - 420);
      start();
    },
    burstAt(node, n) {
      if (!node) return;
      const r = node.getBoundingClientRect();
      IA.fx.burst(r.left + r.width / 2, r.top + r.height / 2, n);
    },
    setEnergy(v) { targetEnergy = U.clamp(v, 0, 1); },
    get particleCount() { return motes.length + sparks.length; }
  };
})();