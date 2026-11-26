/* Tiện ích chung + bộ phù ấn (icon) */
(function () {
  const U = {};

  U.qs = (s, r) => (r || document).querySelector(s);
  U.qsa = (s, r) => Array.from((r || document).querySelectorAll(s));
  U.el = (tag, cls, html) => { const n = document.createElement(tag); if (cls) n.className = cls; if (html != null) n.innerHTML = html; return n; };

  U.esc = (v) => String(v == null ? '' : v)
    .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;').replace(/'/g, '&#39;');

  U.attr = (v) => U.esc(v).replace(/`/g, '&#96;');

  U.clamp = (n, a, b) => Math.min(b, Math.max(a, n));
  U.rand = (a, b) => a + Math.random() * (b - a);
  U.randInt = (a, b) => Math.floor(U.rand(a, b + 1));
  U.pick = (arr) => arr[Math.floor(Math.random() * arr.length)];

  U.uid = (p) => (p || 'id') + '_' + Date.now().toString(36) + Math.random().toString(36).slice(2, 9);

  U.uuid = () => {
    if (crypto.randomUUID) return crypto.randomUUID();
    const b = crypto.getRandomValues(new Uint8Array(16));
    b[6] = (b[6] & 0x0f) | 0x40; b[8] = (b[8] & 0x3f) | 0x80;
    const h = Array.from(b, x => x.toString(16).padStart(2, '0')).join('');
    return `${h.slice(0, 8)}-${h.slice(8, 12)}-${h.slice(12, 16)}-${h.slice(16, 20)}-${h.slice(20)}`;
  };

  U.debounce = (fn, ms) => { let t; return function (...a) { clearTimeout(t); t = setTimeout(() => fn.apply(this, a), ms); }; };

  U.hashStr = (s) => { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return (h >>> 0); };

  U.num = (n) => new Intl.NumberFormat('vi-VN').format(Math.round(Number(n) || 0));

  U.hours = (minutes) => {
    const m = Math.max(0, Math.round(Number(minutes) || 0));
    if (m < 60) return m + ' phút';
    const h = Math.floor(m / 60), r = m % 60;
    return r ? `${h} giờ ${r}p` : `${h} giờ`;
  };

  U.clock = (sec) => {
    const s = Math.max(0, Math.floor(sec));
    const h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60), x = s % 60;
    const p = (n) => String(n).padStart(2, '0');
    return (h ? p(h) + ':' : '') + p(m) + ':' + p(x);
  };

  U.date = (d) => {
    const t = d instanceof Date ? d : new Date(d);
    if (isNaN(t)) return '—';
    return t.toLocaleDateString('vi-VN', { day: '2-digit', month: '2-digit', year: 'numeric' });
  };
  U.dateTime = (d) => {
    const t = d instanceof Date ? d : new Date(d);
    if (isNaN(t)) return '—';
    return t.toLocaleString('vi-VN', { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' });
  };
  U.ago = (d) => {
    const t = new Date(d).getTime();
    if (isNaN(t)) return '—';
    const s = Math.max(1, Math.floor((Date.now() - t) / 1000));
    if (s < 60) return 'vừa xong';
    if (s < 3600) return Math.floor(s / 60) + ' phút trước';
    if (s < 86400) return Math.floor(s / 3600) + ' giờ trước';
    if (s < 2592000) return Math.floor(s / 86400) + ' ngày trước';
    return U.date(d);
  };
  U.dayKey = (d) => {
    const t = d ? new Date(d) : new Date();
    return `${t.getFullYear()}-${String(t.getMonth() + 1).padStart(2, '0')}-${String(t.getDate()).padStart(2, '0')}`;
  };
  U.daysBetween = (a, b) => Math.round((new Date(U.dayKey(b)) - new Date(U.dayKey(a))) / 86400000);

  U.initials = (name) => {
    const parts = String(name || '?').trim().split(/\s+/).filter(Boolean);
    if (!parts.length) return '?';
    if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
    return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
  };

  U.sigilAngle = (seed) => (U.hashStr(String(seed || 'x')) % 360);

  U.sigil = (profile, size) => {
    const s = size || 40;
    const ang = U.sigilAngle(profile && (profile.username || profile.user_id) || 'x');
    const url = profile && profile.avatar_url;
    const inner = url
      ? `<img src="${U.attr(url)}" alt="" loading="lazy" onerror="this.remove()">`
      : `<b>${U.esc(U.initials(profile && profile.full_name))}</b>`;
    return `<span class="sigil s${s}" style="--ang:${ang}deg">${inner}</span>`;
  };

  U.validEmail = (v) => /^[^\s@]+@[^\s@]+\.[a-z]{2,}$/i.test(String(v || '').trim());
  U.validUsername = (v) => /^[a-z0-9_]{3,20}$/i.test(String(v || '').trim());

  U.slug = (s) => String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/đ/g, 'd').replace(/Đ/g, 'D')
    .toLowerCase().replace(/[^a-z0-9]+/g, '_').replace(/^_+|_+$/g, '').slice(0, 20);

  U.download = (filename, blob) => {
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url; a.download = filename; a.rel = 'noopener';
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 4000);
  };

  U.copy = async (text) => {
    try {
      if (navigator.clipboard && window.isSecureContext) { await navigator.clipboard.writeText(text); return true; }
    } catch (e) { /* rơi xuống phương án dự phòng */ }
    try {
      const ta = document.createElement('textarea');
      ta.value = text; ta.setAttribute('readonly', ''); ta.style.cssText = 'position:fixed;left:-9999px;top:0';
      document.body.appendChild(ta); ta.select();
      const ok = document.execCommand('copy'); ta.remove(); return ok;
    } catch (e) { return false; }
  };

  U.store = {
    get(key, fallback, session) {
      try { const raw = (session ? sessionStorage : localStorage).getItem(key); return raw == null ? fallback : JSON.parse(raw); }
      catch (e) { return fallback; }
    },
    set(key, val, session) {
      try { (session ? sessionStorage : localStorage).setItem(key, JSON.stringify(val)); return true; } catch (e) { return false; }
    },
    del(key, session) { try { (session ? sessionStorage : localStorage).removeItem(key); } catch (e) { } }
  };

  U.sleep = (ms) => new Promise(r => setTimeout(r, ms));

  /* ── BỘ PHÙ ẤN ── */
  const P = {
    mail: '<rect x="2.5" y="4.5" width="19" height="15" rx="3"/><path d="m3 7 8.1 5.6a1.6 1.6 0 0 0 1.8 0L21 7"/>',
    user: '<circle cx="12" cy="8" r="3.6"/><path d="M4.5 20a7.5 7.5 0 0 1 15 0"/>',
    users: '<circle cx="9" cy="8" r="3.2"/><path d="M2.6 19.5a6.4 6.4 0 0 1 12.8 0"/><path d="M16.4 5.2a3.2 3.2 0 0 1 0 6"/><path d="M17.6 13.4a6.4 6.4 0 0 1 3.8 5.9"/>',
    lock: '<rect x="4.5" y="10.5" width="15" height="10" rx="2.6"/><path d="M8 10.5V7.6a4 4 0 0 1 8 0v2.9"/><circle cx="12" cy="15.4" r="1.3"/>',
    key: '<circle cx="8" cy="15" r="4"/><path d="m11 12 8-8 2 2-2 2 2 2-2.5 2.5L16 10l-2 2"/>',
    eye: '<path d="M2.2 12S5.8 5.8 12 5.8 21.8 12 21.8 12 18.2 18.2 12 18.2 2.2 12 2.2 12Z"/><circle cx="12" cy="12" r="3"/>',
    eyeOff: '<path d="M3 3l18 18"/><path d="M10.6 6.1A9.7 9.7 0 0 1 12 6c6.2 0 9.8 6 9.8 6a17 17 0 0 1-3.4 4.1"/><path d="M6.4 7.9A16.6 16.6 0 0 0 2.2 12S5.8 18 12 18a9.6 9.6 0 0 0 3.6-.7"/><path d="M9.9 10.1a3 3 0 0 0 4.2 4.2"/>',
    check: '<path d="m4.5 12.5 5 5 10-11"/>',
    x: '<path d="M6 6l12 12M18 6 6 18"/>',
    alert: '<path d="M12 3.6 1.8 20.4h20.4L12 3.6Z"/><path d="M12 10v4.2"/><circle cx="12" cy="17.4" r=".9" fill="currentColor" stroke="none"/>',
    info: '<circle cx="12" cy="12" r="9"/><path d="M12 11v5.4"/><circle cx="12" cy="7.9" r=".9" fill="currentColor" stroke="none"/>',
    arrowRight: '<path d="M4 12h15"/><path d="m13 6 6 6-6 6"/>',
    arrowLeft: '<path d="M20 12H5"/><path d="m11 6-6 6 6 6"/>',
    chevL: '<path d="m14.5 5-7 7 7 7"/>',
    chevR: '<path d="m9.5 5 7 7-7 7"/>',
    chevD: '<path d="m5 9.5 7 7 7-7"/>',
    logout: '<path d="M14.5 4.5H18a2 2 0 0 1 2 2v11a2 2 0 0 1-2 2h-3.5"/><path d="M10 8 6 12l4 4"/><path d="M6 12h9"/>',
    login: '<path d="M9.5 4.5H6a2 2 0 0 0-2 2v11a2 2 0 0 0 2 2h3.5"/><path d="m14 8 4 4-4 4"/><path d="M18 12H9"/>',
    settings: '<circle cx="12" cy="12" r="3"/><path d="M19.4 14.5a1.6 1.6 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.6 1.6 0 0 0-2.7 1.1v.3a2 2 0 1 1-4 0v-.2a1.6 1.6 0 0 0-2.8-1.1l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.6 1.6 0 0 0-1.1-2.7H3a2 2 0 1 1 0-4h.2a1.6 1.6 0 0 0 1.1-2.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.6 1.6 0 0 0 2.7-1.1V3a2 2 0 1 1 4 0v.2a1.6 1.6 0 0 0 2.8 1.1l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.6 1.6 0 0 0 1.1 2.7h.3a2 2 0 1 1 0 4h-.2a1.6 1.6 0 0 0-1.2 1Z"/>',
    shield: '<path d="M12 3 4.5 6v6c0 4.6 3.2 7.9 7.5 9 4.3-1.1 7.5-4.4 7.5-9V6L12 3Z"/><path d="m9 12 2.2 2.2L15.4 10"/>',
    crown: '<path d="M3 7.5 7 12l5-7 5 7 4-4.5-2 11.5H5L3 7.5Z"/><path d="M5 19h14"/>',
    flame: '<path d="M12 2.8s5.4 4 5.4 9.2A5.4 5.4 0 0 1 12 21.2a5.4 5.4 0 0 1-5.4-9.2c0-2 1-3.6 1.8-4.6.4 1.4 1.4 2.2 2.2 2.2 1.4 0 1.4-3.6 1.4-6.8Z"/>',
    clock: '<circle cx="12" cy="12" r="8.6"/><path d="M12 7v5.2l3.4 2"/>',
    book: '<path d="M4 4.6h6a3 3 0 0 1 3 3V20a2.4 2.4 0 0 0-2.4-2.4H4V4.6Z"/><path d="M20 4.6h-6a3 3 0 0 0-3 3V20a2.4 2.4 0 0 1 2.4-2.4H20V4.6Z"/>',
    scroll: '<path d="M6 3.5h11a2 2 0 0 1 2 2v13a2 2 0 0 1-2 2H7"/><path d="M6 3.5a2 2 0 0 0-2 2v2h4"/><path d="M7 20.5a2 2 0 0 1-2-2V7.5"/><path d="M9.5 8.5h6M9.5 12h6M9.5 15.5h3.5"/>',
    spark: '<path d="M12 2.6 14 9l6.4 2-6.4 2-2 6.4-2-6.4L3.6 11 10 9l2-6.4Z"/><path d="M18.6 3.4 19.4 5.6 21.6 6.4 19.4 7.2 18.6 9.4 17.8 7.2 15.6 6.4 17.8 5.6Z"/>',
    chart: '<path d="M4 20V4"/><path d="M4 20h16"/><rect x="7" y="12" width="3" height="5" rx="1"/><rect x="12" y="8" width="3" height="9" rx="1"/><rect x="17" y="5" width="3" height="12" rx="1"/>',
    trend: '<path d="m3 16.5 5.5-5.5 3.5 3.5L21 5"/><path d="M15.5 5H21v5.5"/>',
    download: '<path d="M12 3.5v11"/><path d="m7.5 10.5 4.5 4.5 4.5-4.5"/><path d="M4.5 19.5h15"/>',
    search: '<circle cx="10.8" cy="10.8" r="6.3"/><path d="m15.5 15.5 4 4"/>',
    filter: '<path d="M3.5 5.5h17l-6.6 7.6v5.6l-3.8 2v-7.6L3.5 5.5Z"/>',
    trash: '<path d="M4.5 6.5h15"/><path d="M9 6.5V4.8a1.3 1.3 0 0 1 1.3-1.3h3.4A1.3 1.3 0 0 1 15 4.8v1.7"/><path d="M6.5 6.5 7.4 19a1.6 1.6 0 0 0 1.6 1.5h6a1.6 1.6 0 0 0 1.6-1.5l.9-12.5"/><path d="M10.5 10v6.5M13.5 10v6.5"/>',
    edit: '<path d="M4 20h4.2L19 9.2a2.1 2.1 0 0 0-3-3L5.2 17 4 20Z"/><path d="m14.8 7.4 2.8 2.8"/>',
    refresh: '<path d="M20 11.5A8 8 0 0 0 6.3 6.3L3.5 9"/><path d="M3.5 4.5V9H8"/><path d="M4 12.5a8 8 0 0 0 13.7 5.2l2.8-2.7"/><path d="M20.5 19.5V15H16"/>',
    plus: '<path d="M12 5v14M5 12h14"/>',
    star: '<path d="m12 3.6 2.6 5.4 5.9.8-4.3 4.1 1 5.9-5.2-2.8-5.2 2.8 1-5.9L3.5 9.8l5.9-.8L12 3.6Z"/>',
    mountain: '<path d="m2 19 6.5-11 4 6.2 2.6-4.2L22 19H2Z"/><circle cx="17.5" cy="6" r="2.2"/>',
    database: '<ellipse cx="12" cy="6" rx="7.5" ry="3"/><path d="M4.5 6v12c0 1.7 3.4 3 7.5 3s7.5-1.3 7.5-3V6"/><path d="M4.5 12c0 1.7 3.4 3 7.5 3s7.5-1.3 7.5-3"/>',
    sheet: '<rect x="3.5" y="3.5" width="17" height="17" rx="2.4"/><path d="M3.5 9.5h17M3.5 15h17M9.5 3.5v17M15 3.5v17"/>',
    play: '<path d="M7.5 4.8 19 12 7.5 19.2V4.8Z"/>',
    pause: '<rect x="6.5" y="4.8" width="4" height="14.4" rx="1.4"/><rect x="13.5" y="4.8" width="4" height="14.4" rx="1.4"/>',
    stop: '<rect x="5.5" y="5.5" width="13" height="13" rx="2.4"/>',
    calendar: '<rect x="3.5" y="5" width="17" height="15.5" rx="2.6"/><path d="M3.5 10h17M8.5 3v4M15.5 3v4"/>',
    copy: '<rect x="8.5" y="8.5" width="12" height="12" rx="2.4"/><path d="M15.5 5.5v-.6a1.4 1.4 0 0 0-1.4-1.4H5a1.5 1.5 0 0 0-1.5 1.5v9.1a1.4 1.4 0 0 0 1.4 1.4h.6"/>',
    external: '<path d="M14 4.5h5.5V10"/><path d="M19.5 4.5 11 13"/><path d="M18 14v4.5a2 2 0 0 1-2 2H5.5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2H10"/>',
    undo: '<path d="M4 9.5h10a5.5 5.5 0 0 1 0 11h-4"/><path d="M7.5 5.5 3.5 9.5l4 4"/>',
    sound: '<path d="M4 9.5h3.5L12 5.5v13L7.5 14.5H4v-5Z"/><path d="M15.5 9a4 4 0 0 1 0 6"/><path d="M18 6.5a7.5 7.5 0 0 1 0 11"/>',
    mute: '<path d="M4 9.5h3.5L12 5.5v13L7.5 14.5H4v-5Z"/><path d="m16 9.5 5 5M21 9.5l-5 5"/>',
    target: '<circle cx="12" cy="12" r="8.5"/><circle cx="12" cy="12" r="4.6"/><circle cx="12" cy="12" r="1.1" fill="currentColor" stroke="none"/>',
    lotus: '<path d="M12 4.5c2.2 2 3.2 4.2 3.2 6.6 0 2.4-1.3 4.6-3.2 6.4-1.9-1.8-3.2-4-3.2-6.4 0-2.4 1-4.6 3.2-6.6Z"/><path d="M12 17.5c-3.4 1.6-6.6.8-8.6-2 2.2-2.3 5-2.8 7.4-1.6"/><path d="M12 17.5c3.4 1.6 6.6.8 8.6-2-2.2-2.3-5-2.8-7.4-1.6"/>',
    ban: '<circle cx="12" cy="12" r="8.5"/><path d="m6 6 12 12"/>',
    save: '<path d="M5.5 4.5h10L19.5 8.5v11a1 1 0 0 1-1 1h-13a1 1 0 0 1-1-1v-14a1 1 0 0 1 1-1Z"/><path d="M8 4.5v5h7v-5"/><rect x="8" y="13.5" width="8" height="7"/>',
    google: '<path d="M21.6 12.2c0-.7-.06-1.35-.18-2H12v3.8h5.4a4.6 4.6 0 0 1-2 3v2.5h3.2c1.9-1.75 3-4.3 3-7.3Z" fill="#4285F4" stroke="none"/><path d="M12 22c2.7 0 4.96-.9 6.6-2.4l-3.2-2.5c-.9.6-2.05.95-3.4.95-2.6 0-4.8-1.76-5.6-4.12H3.1v2.58A10 10 0 0 0 12 22Z" fill="#34A853" stroke="none"/><path d="M6.4 13.93a6 6 0 0 1 0-3.86V7.5H3.1a10 10 0 0 0 0 9l3.3-2.57Z" fill="#FBBC05" stroke="none"/><path d="M12 5.95c1.47 0 2.78.5 3.82 1.5l2.84-2.84C16.95 2.98 14.7 2 12 2A10 10 0 0 0 3.1 7.5l3.3 2.57C7.2 7.7 9.4 5.95 12 5.95Z" fill="#EA4335" stroke="none"/>'
  };

  U.icon = (name, cls) => {
    const d = P[name] || P.info;
    const filled = name === 'google' || name === 'play' || name === 'flame' || name === 'star';
    return `<svg viewBox="0 0 24 24" fill="${filled && name !== 'google' ? 'currentColor' : 'none'}" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"${cls ? ` class="${cls}"` : ''} aria-hidden="true">${d}</svg>`;
  };
  U.iconNames = Object.keys(P);

  IA.u = U;
})();