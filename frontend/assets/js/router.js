/* Tiên môn dẫn lộ: định tuyến hash, gác cổng phiên đăng nhập, chuyển cảnh vòng sáng. */
(function () {
  const U = IA.u;

  const ROUTES = {
    '/login':     { view: () => IA.views.auth.login,     mood: 'gate',  access: 'guest', title: 'Nhập môn' },
    '/register':  { view: () => IA.views.auth.register,  mood: 'gate',  access: 'guest', title: 'Ghi danh' },
    '/reset':     { view: () => IA.views.auth.reset,     mood: 'gate',  access: 'any',   title: 'Hồi phục mật ấn' },
    '/dashboard': { view: () => IA.views.dashboard.render, mood: 'app', access: 'auth', title: 'Động phủ tu luyện', dispose: () => IA.views.dashboard.dispose() },
    '/admin':     { view: () => IA.views.admin.render,   mood: 'admin', access: 'admin', title: 'Tàng Kinh Các · Quản trị' }
  };

  const st = { path: null, params: {}, flash: null, next: null, token: 0, rendering: false };

  function parse() {
    const raw = (location.hash || '').replace(/^#/, '') || '/login';
    const [p, qs] = raw.split('?');
    const path = ('/' + p.replace(/^\/+/, '')).replace(/\/+$/, '') || '/login';
    const query = {};
    if (qs) qs.split('&').forEach(kv => {
      const [k, v] = kv.split('=');
      if (k) query[decodeURIComponent(k)] = decodeURIComponent((v || '').replace(/\+/g, ' '));
    });
    return { path: ROUTES[path] ? path : '/login', query };
  }

  function guard(path) {
    const r = ROUTES[path];
    const authed = IA.auth.isAuthed;
    if (r.access === 'auth' || r.access === 'admin') {
      if (!authed) {
        st.next = path;
        return { to: '/login', flash: { kind: 'warn', title: 'Cửa động phủ đã khép', text: 'Hãy nhập môn trước khi bước vào ' + (path === '/admin' ? 'Tàng Kinh Các' : 'động phủ tu luyện') + '.' } };
      }
      if (r.access === 'admin' && !IA.auth.isAdmin) {
        return { to: '/dashboard', flash: { kind: 'err', title: 'Chưa đủ đạo hạnh', text: 'Tàng Kinh Các chỉ mở cho trưởng lão quản trị. Quyền này được kiểm tra cả ở tầng máy chủ.' } };
      }
    }
    if (r.access === 'guest' && authed) return { to: '/dashboard' };
    return null;
  }

  function wipe() {
    const n = U.qs('#portalWipe');
    if (!n) return;
    n.classList.remove('go');
    void n.offsetWidth;
    n.classList.add('go');
    setTimeout(() => n.classList.remove('go'), 760);
  }

  function paintNav() {
    U.qsa('#topnav a').forEach(a => {
      const on = a.getAttribute('href') === '#' + st.path;
      a.classList.toggle('on', on);
      if (on) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current');
    });
  }

  async function render() {
    const my = ++st.token;
    const { path, query } = parse();
    const bounce = guard(path);
    if (bounce) {
      if (bounce.flash) st.flash = bounce.flash;
      return go(bounce.to, { replace: true, silent: true });
    }

    const changed = st.path !== path;
    const flash = st.flash;
    st.path = path;
    st.params = Object.assign({}, query, flash ? { flash } : {});
    st.flash = null;

    const r = ROUTES[path];
    document.body.dataset.mood = r.mood;
    document.title = r.title + ' · IMMORTAL ACADEMY';
    paintNav();
    if (IA.app && IA.app.paintTopbar) IA.app.paintTopbar();

    const host = U.qs('#view');
    const routeAt = st.path;
    const guardHost = host;
    if (changed) {
      if (st.dispose) { try { st.dispose(); } catch (e) { console.error(e); } }
      st.dispose = r.dispose || null;
      wipe();
      IA.audio.cue('portal');
      host.innerHTML = '';
      host.classList.remove('view-enter');
      window.scrollTo({ top: 0, behavior: 'auto' });
    }

    st.rendering = true;
    try {
      await r.view()(guardHost, st.params);
    } catch (e) {
      console.error(e);
      host.innerHTML = '<div class="shell"><div class="panel"><h2>Linh trận gián đoạn</h2><p class="muted">'
        + U.esc(e.message || 'Lỗi không rõ') + '</p><button class="btn btn-qi" id="rtRetry">'
        + U.icon('refresh') + ' Khai mở lại</button></div></div>';
      const b = U.qs('#rtRetry', host);
      if (b) b.addEventListener('click', () => refresh());
    }
    st.rendering = false;
    if (my !== st.token) return;
    if (st.path !== routeAt) return;
    if (!guardHost.isConnected) return;
    if (flash && path !== '/login') IA.ui.toast({ type: flash.kind, title: flash.title, text: flash.text, timeout: 7000 });
    if (changed) {
      void host.offsetWidth;
      host.classList.add('view-enter');
      host.focus({ preventScroll: true });
    }
  }

  function go(path, opts) {
    const o = opts || {};
    if (path === '/dashboard' && st.next && st.next !== '/dashboard') {
      path = st.next;
      st.next = null;
    }
    if (o.flash) st.flash = o.flash;
    const target = '#' + path;
    if (location.hash === target) { render(); return; }
    if (o.replace) {
      try { history.replaceState(null, '', location.pathname + location.search + target); }
      catch (e) { location.replace(target); }
      render();
    } else {
      location.hash = target;
    }
  }

  function refresh() { render(); }

  function linkHandler(e) {
    const a = e.currentTarget;
    const href = a.getAttribute('href') || '';
    if (!href.startsWith('#/')) return;
    e.preventDefault();
    IA.audio.cue('tick');
    go(href.slice(1));
  }

  function bind() {
    window.addEventListener('hashchange', () => render());
    U.qsa('[data-nav]').forEach(a => {
      if (a.dataset.navBound) return;
      a.dataset.navBound = '1';
      a.addEventListener('click', linkHandler);
    });
    IA.auth.on((s, reason) => {
      if (reason === 'signout') { st.next = null; go('/login', { replace: true, flash: { kind: 'ok', title: 'Đã xuất quan', text: 'Phiên tu luyện đã đóng an toàn. Hẹn ngày tái ngộ.' } }); return; }
      if (reason === 'recovery') { go('/reset', { replace: true }); return; }
      if (reason === 'boot' || st.rendering || !st.path) return;
      if (IA.app && IA.app.paintTopbar) IA.app.paintTopbar();
      const bounce = guard(st.path);
      if (bounce) {
        if (bounce.flash) st.flash = bounce.flash;
        go(bounce.to, { replace: true, silent: true });
      }
    });
  }

  IA.router = { go, refresh, linkHandler, bind, render, parse, get current() { return st.path; }, routes: ROUTES };
})();