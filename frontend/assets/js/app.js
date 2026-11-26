/* Khai mở tiên môn: khởi động, thanh điều hướng, thực đơn tu sĩ, công tắc linh âm. */
(function () {
  const U = IA.u, ui = IA.ui;
  let menuOpen = false;
  let booted = false;

  function navHTML() {
    const a = IA.auth;
    if (!a.isAuthed) {
      return `<a href="#/login" data-nav>Nhập môn</a>
              <a href="#/register" data-nav>Ghi danh</a>
              <a href="#/reset" data-nav>Hồi phục mật ấn</a>`;
    }
    return `<a href="#/dashboard" data-nav>Động phủ</a>`
      + (a.isAdmin ? `<a href="#/admin" data-nav>Tàng Kinh Các</a>` : '')
      + `<a href="#/reset" data-nav>Mật ấn</a>`;
  }

  function userHTML() {
    const p = IA.auth.profile;
    if (!p) {
      return `<a class="btn btn-gold btn-sm" href="#/login" data-nav>${U.icon('login')} Nhập môn</a>`;
    }
    const realm = IA.domain.realmById(p.current_realm);
    return `<div class="usermenu${menuOpen ? ' open' : ''}" id="userMenu">
      <button class="usermenu-btn" type="button" id="userBtn" aria-haspopup="true" aria-expanded="${menuOpen}">
        ${U.sigil(p, 32)}
        <span class="nm">${U.esc(p.full_name || p.username)}</span>
        ${U.icon('chevD')}
      </button>
      <div class="usermenu-pop" role="menu" aria-label="Thực đơn tu sĩ">
        <div class="head">
          <b>${U.esc(p.full_name || p.username)}</b>
          <span>${U.esc(p.email)}</span>
          <div style="margin-top:8px;display:flex;gap:6px;flex-wrap:wrap">
            <span class="tag tag-gold">${U.icon('mountain')} ${U.esc(realm.name)}</span>
            <span class="tag ${p.role === 'administrator' ? 'tag-violet' : 'tag-azure'}">${U.icon(p.role === 'administrator' ? 'crown' : 'user')} ${p.role === 'administrator' ? 'Trưởng lão' : 'Tu sĩ'}</span>
          </div>
        </div>
        <a href="#/dashboard" data-nav role="menuitem">${U.icon('lotus')} Động phủ tu luyện</a>
        <button type="button" data-act="profile" role="menuitem">${U.icon('edit')} Hồ sơ &amp; mật ấn</button>
        ${p.role === 'administrator' ? `<a href="#/admin" data-nav role="menuitem">${U.icon('shield')} Tàng Kinh Các</a>` : ''}
        <button type="button" data-act="server" role="menuitem">${U.icon('database')} Trạng thái máy chủ</button>
        <button type="button" data-act="sound" role="menuitem">${U.icon(IA.audio.enabled ? 'sound' : 'mute')} Linh âm: ${IA.audio.enabled ? 'đang mở' : 'đã tắt'}</button>
        <button type="button" class="danger" data-act="logout" role="menuitem">${U.icon('logout')} Xuất quan (đăng xuất)</button>
      </div>
    </div>`;
  }

  function paintTopbar() {
    const nav = U.qs('#topnav');
    nav.innerHTML = navHTML();
    U.qsa('[data-nav]', nav).forEach(a => a.addEventListener('click', IA.router.linkHandler));
    U.qsa('#topnav a').forEach(a => {
      const on = a.getAttribute('href') === '#' + IA.router.current;
      a.classList.toggle('on', on);
      if (on) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current');
    });

    const slot = U.qs('#userSlot');
    slot.innerHTML = userHTML();
    U.qsa('[data-nav]', slot).forEach(a => a.addEventListener('click', (e) => { closeMenu(); IA.router.linkHandler(e); }));
    const btn = U.qs('#userBtn', slot);
    if (btn) btn.addEventListener('click', (e) => { e.stopPropagation(); toggleMenu(); });
    U.qsa('[data-act]', slot).forEach(b => b.addEventListener('click', () => act(b.dataset.act)));

    const chip = U.qs('#modeChip');
    const down = IA.auth.state.serverDown;
    chip.dataset.mode = down ? 'offline' : 'online';
    chip.innerHTML = `<i></i><span>${down ? 'Máy chủ ngoại tuyến' : 'Máy chủ · PostgreSQL'}</span>`;
    chip.title = down
      ? 'Không liên lạc được với máy chủ học viện. Bấm để kiểm tra lại.'
      : 'Phiên đăng nhập và dữ liệu nằm trên máy chủ Node.js + PostgreSQL. Bấm để kiểm tra.';

    const sb = U.qs('#soundBtn');
    sb.setAttribute('aria-pressed', String(IA.audio.enabled));
    sb.innerHTML = U.icon(IA.audio.enabled ? 'sound' : 'mute');
    sb.title = IA.audio.enabled ? 'Tắt toàn bộ linh âm' : 'Mở linh âm linh cảnh';
    sb.setAttribute('aria-label', sb.title);
  }

  function toggleMenu() {
    menuOpen = !menuOpen;
    IA.audio.cue('toggle');
    const m = U.qs('#userMenu');
    if (m) {
      m.classList.toggle('open', menuOpen);
      const b = U.qs('#userBtn', m);
      if (b) b.setAttribute('aria-expanded', String(menuOpen));
      if (menuOpen) { const f = U.qs('.usermenu-pop a, .usermenu-pop button', m); if (f) f.focus(); }
    }
  }

  function closeMenu() {
    if (!menuOpen) return;
    menuOpen = false;
    const m = U.qs('#userMenu');
    if (m) { m.classList.remove('open'); const b = U.qs('#userBtn', m); if (b) b.setAttribute('aria-expanded', 'false'); }
  }

  async function act(kind) {
    closeMenu();
    if (kind === 'sound') { IA.audio.toggle(); paintTopbar(); return; }
    if (kind === 'server') { checkServer(); return; }
    if (kind === 'profile') {
      if (IA.router.current !== '/dashboard') {
        IA.router.go('/dashboard');
        setTimeout(() => IA.views.dashboard.openProfile(), 420);
      } else IA.views.dashboard.openProfile();
      return;
    }
    if (kind === 'logout') {
      const yes = await ui.confirm({
        title: 'Xuất quan?', sub: 'Phiên tu luyện sẽ được đóng trên thiết bị này.',
        text: 'Tu vi và công pháp của ngươi đã được ghi vào tàng kinh các, không mất mát gì.',
        okLabel: 'Xuất quan', cancelLabel: 'Ở lại'
      });
      if (!yes) return;
      try { await IA.auth.signOut(); }
      catch (e) { ui.toast({ type: 'err', title: 'Không đóng được phiên', text: e.message }); }
    }
  }

  async function checkServer() {
    try {
      const h = await IA.auth.checkServer();
      IA.auth.state.serverDown = false;
      ui.toast({ type: h.db === 'up' ? 'ok' : 'warn', title: h.db === 'up' ? 'Máy chủ và cơ sở dữ liệu đều ổn' : 'Máy chủ sống nhưng cơ sở dữ liệu chưa đáp lời',
        text: 'API: ' + IA.api.base, timeout: 6000 });
    } catch (e) {
      const dbDown = e.status === 503;
      IA.auth.state.serverDown = !dbDown;
      ui.toast({ type: 'err', title: dbDown ? 'Cơ sở dữ liệu không khả dụng' : 'Máy chủ ngoại tuyến', text: e.message, timeout: 8000 });
    }
    paintTopbar();
  }

  function bindChrome() {
    U.qs('#soundBtn').addEventListener('click', () => { IA.audio.toggle(); paintTopbar(); });
    U.qs('#modeChip').addEventListener('click', () => checkServer());

    document.addEventListener('click', (e) => {
      if (menuOpen && !e.target.closest('#userMenu')) closeMenu();
    });
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && menuOpen) { closeMenu(); const b = U.qs('#userBtn'); if (b) b.focus(); }
    });

    const bar = U.qs('#topbar');
    const onScroll = () => bar.classList.toggle('solid', window.scrollY > 18);
    window.addEventListener('scroll', onScroll, { passive: true });
    onScroll();

    document.addEventListener('focusin', (e) => {
      const typing = /^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName || '');
      document.body.dataset.focus = typing ? '1' : '0';
      if (IA.fx.setEnergy) IA.fx.setEnergy(typing ? 1 : 0.55);
    });

    let reported = false;
    window.addEventListener('error', (e) => {
      if (reported) return;
      reported = true;
      console.error(e.error || e.message);
    });
  }

  async function boot() {
    if (booted) return;
    booted = true;
    try { IA.fx.init(); } catch (e) { console.error('fx', e); }
    bindChrome();
    await IA.auth.boot();
    IA.router.bind();
    paintTopbar();
    if (!location.hash || location.hash === '#' || location.hash === '#/') {
      IA.router.go(IA.auth.isAuthed ? '/dashboard' : '/login', { replace: true, silent: true });
    } else {
      IA.router.render();
    }
    const veil = U.qs('#bootVeil');
    setTimeout(() => { veil.classList.add('gone'); setTimeout(() => veil.remove(), 700); }, 260);
    IA.auth.on(() => paintTopbar());
  }

  IA.app = { boot, paintTopbar, closeMenu };

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
})();