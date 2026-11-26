/* Ba cửa ngõ: Đăng nhập · Ghi danh · Hồi phục mật ấn */
(function () {
  const U = IA.u, D = IA.domain, ui = IA.ui;

  function field(o) {
    const tail = o.tail || '';
    return `<div class="field" data-field="${o.id}">
      <label class="field-lbl" for="${o.id}"><span>${U.esc(o.label)}</span>${o.hint ? `<span class="hint">${U.esc(o.hint)}</span>` : ''}</label>
      <div class="input-wrap">
        <input class="input${tail ? ' has-tail' : ''}" id="${o.id}" name="${o.id}" type="${o.type || 'text'}"
          placeholder="${U.attr(o.placeholder || '')}" autocomplete="${o.autocomplete || 'off'}"
          ${o.required ? 'required' : ''} ${o.minlength ? `minlength="${o.minlength}"` : ''} ${o.maxlength ? `maxlength="${o.maxlength}"` : ''}
          ${o.value ? `value="${U.attr(o.value)}"` : ''} ${o.inputmode ? `inputmode="${o.inputmode}"` : ''} />
        ${U.icon(o.icon || 'user', 'ico')}
        ${tail}
      </div>
      ${o.note ? `<span class="field-note">${U.esc(o.note)}</span>` : ''}
      <div class="field-msg" role="alert"></div>
    </div>`;
  }

  const eyeTail = (target) => `<button class="tail-btn" type="button" data-eye="${target}" aria-label="Hiện hoặc ẩn mật ấn" aria-pressed="false">${U.icon('eye')}</button>`;

  function bindEye(scope) {
    U.qsa('[data-eye]', scope).forEach(btn => {
      btn.addEventListener('click', () => {
        const inp = U.qs('#' + btn.dataset.eye, scope);
        const show = inp.type === 'password';
        inp.type = show ? 'text' : 'password';
        btn.innerHTML = U.icon(show ? 'eyeOff' : 'eye');
        btn.setAttribute('aria-pressed', String(show));
        inp.focus();
        IA.audio.cue('toggle');
      });
    });
  }

  function bindFocusEnergy(scope) {
    U.qsa('.input', scope).forEach(inp => {
      inp.addEventListener('focus', () => {
        document.body.dataset.focus = '1';
        IA.fx.setEnergy(0.65);
        IA.audio.cue('focus');
      });
      inp.addEventListener('blur', () => {
        if (!U.qs('.input:focus', scope)) { document.body.dataset.focus = '0'; IA.fx.setEnergy(0); }
      });
      inp.addEventListener('input', () => {
        const f = inp.closest('.field');
        if (f && f.classList.contains('bad')) ui.fieldError(inp, '');
      });
    });
  }

  function bindCaps(scope) {
    U.qsa('input[type="password"]', scope).forEach(inp => {
      const warn = U.qs('.caps-warn[data-for="' + inp.id + '"]', scope);
      if (!warn) return;
      const check = (e) => {
        const on = e.getModifierState && e.getModifierState('CapsLock');
        warn.classList.toggle('on', !!on);
      };
      inp.addEventListener('keydown', check);
      inp.addEventListener('keyup', check);
      inp.addEventListener('blur', () => warn.classList.remove('on'));
    });
  }

  function ladderHTML() {
    const max = D.REALMS.length;
    return `<div class="ladder">
      <div class="ladder-h">${U.icon('mountain')}<span>Tiên lộ cửu trọng</span></div>
      <div class="ladder-track">
        ${D.REALMS.map((r, i) => `<div class="lr" data-n="${i + 1}" style="height:${18 + (i / (max - 1)) * 82}%;--lc:${r.color}">
            <span class="tip"><b class="han">${r.han}</b> · ${U.esc(r.name)} · ${U.num(r.min)} tu vi</span>
          </div>`).join('')}
      </div>
      <div class="ladder-foot"><span>Luyện khí</span><span>Chân tiên</span></div>
    </div>`;
  }

  function worldHTML(o) {
    return `<aside class="world">
      <span class="world-eyebrow"><span class="dot han">仙</span>${U.esc(o.eyebrow)}</span>
      <h1><span class="l1">${U.esc(o.h1a)}</span><span class="l2">${U.esc(o.h1b)}</span></h1>
      <div class="han-title">天地玄黃 · 宇宙洪荒</div>
      <p class="lede">${o.lede}</p>
      <div class="world-stats" id="worldStats">
        <div class="wstat"><b data-stat="disciples">—</b><span>Tu sĩ nhập môn</span></div>
        <div class="wstat j"><b data-stat="hours">—</b><span>Giờ bế quan</span></div>
        <div class="wstat v"><b data-stat="lessons">${D.LESSONS.length}</b><span>Bộ công pháp</span></div>
      </div>
      ${ladderHTML()}
      <blockquote class="quote" id="worldQuote"><p></p><cite></cite></blockquote>
    </aside>`;
  }

  function mountWorld(scope) {
    const q = U.qs('#worldQuote', scope);
    let qi = U.randInt(0, D.QUOTES.length - 1);
    function showQuote() {
      if (!q || !q.isConnected) return;
      const item = D.QUOTES[qi % D.QUOTES.length];
      q.classList.add('fade');
      setTimeout(() => {
        if (!q.isConnected) return;
        U.qs('p', q).textContent = '“' + item.t + '”';
        U.qs('cite', q).textContent = item.c;
        q.classList.remove('fade');
      }, 420);
      qi++;
    }
    showQuote();
    const timer = setInterval(() => { if (!q || !q.isConnected) { clearInterval(timer); return; } showQuote(); }, 8200);

    IA.auth.publicStats().then(s => {
      if (!scope.isConnected) return;
      const a = U.qs('[data-stat="disciples"]', scope);
      const b = U.qs('[data-stat="hours"]', scope);
      if (a) countTo(a, s.disciples || 0);
      if (b) countTo(b, Math.round((s.studyMinutes || 0) / 60));
    }).catch(() => {
      const a = U.qs('[data-stat="disciples"]', scope);
      const b = U.qs('[data-stat="hours"]', scope);
      if (a) a.textContent = '—';
      if (b) b.textContent = '—';
    });
  }

  function countTo(node, target) {
    const dur = 900, t0 = performance.now();
    function step(now) {
      if (!node.isConnected) return;
      const k = Math.min(1, (now - t0) / dur);
      const eased = 1 - Math.pow(1 - k, 3);
      node.textContent = U.num(Math.round(target * eased));
      if (k < 1) requestAnimationFrame(step);
    }
    requestAnimationFrame(step);
  }

  function qiSubmit(btn, work) {
    const fill = U.qs('.qi-fill', btn);
    let pct = 0;
    btn.classList.add('loading');
    btn.disabled = true;
    const label = U.qs('.lbl', btn);
    const original = label ? label.textContent : '';
    if (label) label.textContent = 'Đang vận công…';
    IA.audio.cue('whoosh');
    const iv = setInterval(() => {
      pct = Math.min(96, pct + 7 + Math.random() * 9);
      if (fill) fill.style.width = pct + '%';
    }, 55);
    return Promise.resolve()
      .then(work)
      .then(res => {
        clearInterval(iv);
        if (fill) fill.style.width = '100%';
        return new Promise(r => setTimeout(() => r(res), 180));
      })
      .catch(e => {
        clearInterval(iv);
        if (fill) fill.style.width = '0%';
        btn.classList.remove('loading');
        btn.disabled = false;
        if (label) label.textContent = original;
        throw e;
      });
  }

  function resetBtn(btn) {
    btn.classList.remove('loading');
    btn.disabled = false;
    const fill = U.qs('.qi-fill', btn);
    if (fill) fill.style.width = '0%';
  }

  function submitBtn(id, text) {
    return `<button class="btn btn-gold btn-block btn-lg submit-qi" id="${id}" type="submit">
      <span class="qi-fill"></span><span class="lbl">${U.esc(text)}</span>${U.icon('arrowRight')}</button>`;
  }

  function termsModal() {
    const m = ui.modal({
      title: 'Học quy của Học Viện Bất Tử',
      sub: 'Áp dụng cho mọi tu sĩ ghi danh',
      icon: 'scroll',
      wide: true,
      body: `
        <h4>1. Đạo tâm và danh tính</h4>
        <p>Mỗi tu sĩ chỉ được giữ một danh tính trong Tiên Bảng. Đạo hiệu và thư tín phải thuộc về chính ngươi; mạo danh người khác là phạm học quy và sẽ bị phong ấn tài khoản.</p>
        <h4>2. Mật ấn là của riêng ngươi</h4>
        <ul>
          <li>Học viện lưu mật ấn dưới dạng băm Argon2id, không bao giờ lưu chữ gốc.</li>
          <li>Không ai — kể cả trưởng lão quản trị — có thể đọc lại mật ấn của ngươi.</li>
          <li>Không chia sẻ mật ấn, không dùng lại mật ấn của nơi khác.</li>
        </ul>
        <h4>3. Dữ liệu tu luyện</h4>
        <p>Hồ sơ của ngươi gồm danh tính, đạo hiệu, thư tín, cảnh giới, tu vi, thời gian bế quan và chuỗi ngày học. Máy chủ học viện kiểm tra phiên và quyền trên từng yêu cầu, bảo đảm mỗi tu sĩ chỉ đọc và sửa được hồ sơ của chính mình.</p>
        <p>Trưởng lão quản trị được xem số liệu tổng hợp và thông tin tài khoản để vận hành học viện, và có thể xuất báo cáo ra CSV / Excel / Google Sheets. Mật ấn không bao giờ nằm trong bất kỳ bản xuất nào.</p>
        <h4>4. Công bằng trong tu luyện</h4>
        <ul>
          <li>Không dùng công cụ tự động để cày tu vi ảo.</li>
          <li>Không can thiệp vào dữ liệu của tu sĩ khác.</li>
          <li>Không tải nội dung độc hại lên học viện.</li>
        </ul>
        <h4>5. Rời khỏi học viện</h4>
        <p>Ngươi có thể yêu cầu xoá tài khoản bất cứ lúc nào. Trưởng lão sẽ thu hồi hồ sơ khỏi Tiên Bảng; bản sao lưu có thể còn tồn tại tối đa 30 ngày trước khi bị huỷ hoàn toàn.</p>
        <h4>6. Thay đổi học quy</h4>
        <p>Học quy có thể được cập nhật. Thay đổi lớn sẽ được thông báo ngay tại tiên môn trước khi có hiệu lực.</p>`,
      footer: `<button class="btn btn-ghost btn-sm" data-close>Đã đọc</button><button class="btn btn-gold btn-sm" data-agree>${U.icon('check')} Ta đồng ý</button>`
    });
    m.on('[data-close]', 'click', () => m.close());
    m.on('[data-agree]', 'click', () => {
      const cb = U.qs('#terms');
      if (cb) { cb.checked = true; cb.dispatchEvent(new Event('change')); }
      m.close();
      ui.toast({ type: 'ok', title: 'Đã khắc tâm niệm', text: 'Ngươi đã chấp thuận học quy.' });
    });
  }

  /* ══════════ ĐĂNG NHẬP ══════════ */
  function login(root, params) {
    const flash = params && params.flash;
    root.innerHTML = `<section class="auth-stage">
      ${worldHTML({
      eyebrow: 'Tiên môn khai mở',
      h1a: 'Trở về',
      h1b: 'động phủ của ngươi',
      lede: 'Học viện giữ lại <b>cảnh giới</b>, <b>tu vi</b> và <b>chuỗi ngày bế quan</b> của ngươi. Chỉ cần khai mở tiên môn một lần, công phu bao ngày vẫn còn nguyên đó.'
    })}
      <div class="form-panel">
        <form class="glass auth-card" id="loginForm" novalidate>
          <span class="corner tl"></span><span class="corner tr"></span><span class="corner bl"></span><span class="corner br"></span>
          <div class="card-talisman"><span class="line"></span><span class="seal"><span class="han">門</span></span><span class="line"></span></div>
          <h2>Khai mở tiên môn</h2>
          <p class="sub">Nhập thư tín hoặc đạo hiệu cùng mật ấn để trở lại con đường tu luyện.</p>
          <div class="auth-tabs"><a href="#/login" class="on" data-nav>Đăng nhập</a><a href="#/register" data-nav>Ghi danh</a></div>
          <div id="loginNotice">${flash ? ui.notice(flash.kind, flash.title, flash.text) : ''}</div>
          ${field({ id: 'identifier', label: 'Thư tín hoặc đạo hiệu', icon: 'user', placeholder: 'thu-tin@ten-mien.com hoặc dao_hieu', autocomplete: 'username', required: true })}
          ${field({ id: 'password', label: 'Mật ấn', icon: 'lock', type: 'password', placeholder: '••••••••', autocomplete: 'current-password', required: true, tail: eyeTail('password') })}
          <div class="caps-warn" data-for="password">${U.icon('alert')}<span>Phím Caps Lock đang bật</span></div>
          <div class="form-row">
            <label class="switch"><input type="checkbox" id="remember" checked><span class="track"></span><span class="txt">Ghi nhớ tiên môn</span></label>
            <a class="link-gold" href="#/reset" data-nav>Quên mật ấn?</a>
          </div>
          ${submitBtn('loginSubmit', 'Khai mở tiên môn')}
          <p class="card-foot">Chưa có tên trong Tiên Bảng? <a class="link-gold" href="#/register" data-nav>Ghi danh nhập môn</a></p>
        </form>
      </div>
    </section>`;

    const scope = root;
    mountWorld(scope);
    bindEye(scope); bindFocusEnergy(scope); bindCaps(scope);

    const form = U.qs('#loginForm', scope);
    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      const idf = U.qs('#identifier', scope);
      const pw = U.qs('#password', scope);
      const notice = U.qs('#loginNotice', scope);
      notice.innerHTML = '';
      let bad = false;
      if (!idf.value.trim()) { ui.fieldError(idf, 'Hãy nhập thư tín hoặc đạo hiệu.'); bad = true; } else ui.fieldError(idf, '');
      if (!pw.value) { ui.fieldError(pw, 'Hãy nhập mật ấn.'); bad = true; } else ui.fieldError(pw, '');
      if (bad) { IA.audio.cue('error'); return; }

      const btn = U.qs('#loginSubmit', scope);
      try {
        const res = await qiSubmit(btn, () => IA.auth.signIn({
          identifier: idf.value.trim(), password: pw.value, remember: U.qs('#remember', scope).checked
        }));
        IA.fx.burstAt(btn, 70);
        IA.ui.breakthrough('入');
        ui.toast({ type: 'ok', title: 'Tiên môn đã mở', text: 'Chào mừng ' + (res.profile.full_name || res.profile.username) + ' trở về động phủ.' });
        setTimeout(() => IA.router.go('/dashboard', { replace: true }), 620);
      } catch (err) {
        resetBtn(btn);
        notice.innerHTML = ui.notice('err', err.code === 'suspended' ? 'Tài khoản bị phong ấn' : 'Không khai mở được tiên môn', err.message);
        ui.fieldError(pw, err.code === 'invalid_credentials' ? 'Mật ấn hoặc danh tính không khớp.' : '');
        IA.audio.cue('error');
        IA.fx.setEnergy(0);
        notice.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
      }
    });
  }

  /* ══════════ GHI DANH ══════════ */
  function register(root) {
    root.innerHTML = `<section class="auth-stage">
      ${worldHTML({
      eyebrow: 'Ghi danh nhập môn',
      h1a: 'Khắc tên lên',
      h1b: 'Tiên Bảng học viện',
      lede: 'Một danh tính, một động phủ, một con đường. Từ <b>Luyện Khí</b> đầu tiên cho tới <b>Chân Tiên</b>, mọi bước tiến của ngươi đều được ghi lại.'
    })}
      <div class="form-panel">
        <form class="glass auth-card wide" id="regForm" novalidate>
          <span class="corner tl"></span><span class="corner tr"></span><span class="corner bl"></span><span class="corner br"></span>
          <div class="card-talisman"><span class="line"></span><span class="seal"><span class="han">名</span></span><span class="line"></span></div>
          <h2>Ghi danh nhập môn</h2>
          <p class="sub">Điền tâm niệm bên dưới. Mật ấn được băm ngay trước khi lưu — học viện không giữ chữ gốc.</p>
          <div class="auth-tabs"><a href="#/login" data-nav>Đăng nhập</a><a href="#/register" class="on" data-nav>Ghi danh</a></div>
          <div id="regNotice"></div>
          ${field({ id: 'fullName', label: 'Danh tính', icon: 'user', placeholder: 'Lâm Vân Khê', autocomplete: 'name', required: true, maxlength: 80 })}
          ${field({ id: 'username', label: 'Đạo hiệu', icon: 'spark', placeholder: 'lam_van_khe', autocomplete: 'username', required: true, minlength: 3, maxlength: 20, hint: '3–20 ký tự a–z, 0–9, _' })}
          ${field({ id: 'email', label: 'Thư tín', icon: 'mail', type: 'email', placeholder: 'ngươi@thu-tin.com', autocomplete: 'email', required: true, inputmode: 'email' })}
          ${field({ id: 'password', label: 'Mật ấn', icon: 'lock', type: 'password', placeholder: 'Tối thiểu 8 ký tự, hoa + thường + số', autocomplete: 'new-password', required: true, tail: eyeTail('password') })}
          <div class="caps-warn" data-for="password">${U.icon('alert')}<span>Phím Caps Lock đang bật</span></div>
          <div class="strength" id="strength">
            <div class="strength-bars">${'<i></i>'.repeat(5)}</div>
            <div class="strength-meta"><span class="lv" style="color:var(--slate)">Căn cơ: chưa có</span><span class="req">Mật ấn càng dài, đạo cơ càng vững</span></div>
            <div class="reqs">
              <span data-req="len">${U.icon('check')}8+ ký tự</span>
              <span data-req="case">${U.icon('check')}hoa + thường</span>
              <span data-req="num">${U.icon('check')}chữ số</span>
              <span data-req="sym">${U.icon('check')}ký tự đặc biệt</span>
            </div>
          </div>
          ${field({ id: 'confirm', label: 'Nhắc lại mật ấn', icon: 'key', type: 'password', placeholder: 'Nhập lại y hệt', autocomplete: 'new-password', required: true, tail: eyeTail('confirm') })}
          <div class="field" data-field="terms" style="margin:16px 0 20px">
            <label class="check"><input type="checkbox" id="terms"><span class="box">${U.icon('check')}</span>
              <span>Ta đã đọc và đồng ý với <a href="#/register" id="termsLink">học quy của học viện</a>, gồm việc hồ sơ tu luyện được lưu trên máy chủ học viện và chỉ chính ngươi mới đọc được.</span></label>
            <div class="field-msg" role="alert"></div>
          </div>
          ${submitBtn('regSubmit', 'Khắc tên lên Tiên Bảng')}
          <p class="card-foot">Đã có tên trong Tiên Bảng? <a class="link-gold" href="#/login" data-nav>Khai mở tiên môn</a></p>
        </form>
      </div>
    </section>`;

    const scope = root;
    mountWorld(scope);
    bindEye(scope); bindFocusEnergy(scope); bindCaps(scope);

    U.qs('#termsLink', scope).addEventListener('click', (e) => { e.preventDefault(); termsModal(); });

    const pw = U.qs('#password', scope);
    const bars = U.qsa('#strength .strength-bars i', scope);
    const lv = U.qs('#strength .lv', scope);
    pw.addEventListener('input', () => {
      const s = D.passwordScore(pw.value);
      bars.forEach((b, i) => {
        const on = i < s.score;
        b.style.background = on ? s.level.c : 'rgba(185,140,255,.14)';
        b.style.boxShadow = on ? '0 0 10px -2px ' + s.level.c : 'none';
      });
      lv.textContent = pw.value ? 'Căn cơ: ' + s.level.n : 'Căn cơ: chưa có';
      lv.style.color = pw.value ? s.level.c : 'var(--slate)';
      U.qsa('#strength .reqs span', scope).forEach(sp => sp.classList.toggle('ok', !!s.checks[sp.dataset.req]));
      const cf = U.qs('#confirm', scope);
      if (cf.value) checkConfirm();
      IA.fx.setEnergy(0.3 + s.score * 0.13);
    });

    const cf = U.qs('#confirm', scope);
    function checkConfirm() {
      if (!cf.value) { ui.fieldError(cf, ''); return; }
      if (cf.value !== pw.value) ui.fieldError(cf, 'Mật ấn nhắc lại chưa khớp.');
      else ui.fieldGood(cf);
    }
    cf.addEventListener('input', checkConfirm);

    const un = U.qs('#username', scope);
    const unNote = U.el('span', 'field-note');
    un.closest('.field').appendChild(unNote);
    const unWrap = un.closest('.field');
    const note = (text, color) => { unNote.textContent = text; unNote.style.color = color || ''; };
    const checkName = U.debounce(async () => {
      const v = un.value.trim();
      ui.fieldError(un, '');
      unWrap.classList.remove('good');
      if (!v) { note(''); return; }
      if (!U.validUsername(v)) { note('Chỉ dùng chữ không dấu, số và gạch dưới (3–20 ký tự).', 'var(--amber)'); return; }
      note('Đang dò Tiên Bảng…', 'var(--slate)');
      try {
        const r = await IA.auth.usernameAvailable(v);
        if (un.value.trim() !== v) return;
        if (r.available) { note('✓ Đạo hiệu này còn trống, có thể khắc.', 'var(--jade)'); ui.fieldGood(un); }
        else { note(''); ui.fieldError(un, 'Đạo hiệu đã có người dùng, hãy chọn đạo hiệu khác.'); }
      } catch (e) { note(''); }
    }, 420);
    un.addEventListener('input', checkName);

    const em = U.qs('#email', scope);
    em.addEventListener('blur', () => {
      if (em.value && !U.validEmail(em.value)) ui.fieldError(em, 'Thư tín chưa đúng dạng ten@mien.com');
      else ui.fieldError(em, '');
    });

    U.qs('#regForm', scope).addEventListener('submit', async (e) => {
      e.preventDefault();
      const notice = U.qs('#regNotice', scope);
      notice.innerHTML = '';
      const full = U.qs('#fullName', scope);
      const terms = U.qs('#terms', scope);
      let bad = false;
      if (full.value.trim().length < 2) { ui.fieldError(full, 'Danh tính cần ít nhất 2 ký tự.'); bad = true; } else ui.fieldError(full, '');
      if (!U.validUsername(un.value)) { ui.fieldError(un, 'Đạo hiệu chỉ gồm 3–20 ký tự chữ, số hoặc gạch dưới.'); bad = true; } else ui.fieldError(un, '');
      if (!U.validEmail(em.value)) { ui.fieldError(em, 'Thư tín chưa đúng dạng ten@mien.com'); bad = true; } else ui.fieldError(em, '');
      const s = D.passwordScore(pw.value);
      if (!s.valid) { ui.fieldError(pw, 'Mật ấn cần tối thiểu 8 ký tự gồm chữ hoa, chữ thường và chữ số.'); bad = true; } else ui.fieldError(pw, '');
      if (cf.value !== pw.value || !cf.value) { ui.fieldError(cf, 'Mật ấn nhắc lại chưa khớp.'); bad = true; } else ui.fieldError(cf, '');
      if (!terms.checked) {
        const f = terms.closest('.field');
        f.classList.add('bad');
        U.qs('.field-msg', f).innerHTML = U.icon('alert') + '<span>Cần chấp thuận học quy trước khi ghi danh.</span>';
        bad = true;
      } else terms.closest('.field').classList.remove('bad');
      if (bad) { IA.audio.cue('error'); const first = U.qs('.field.bad .input', scope); if (first) first.focus(); return; }

      const btn = U.qs('#regSubmit', scope);
      try {
        const res = await qiSubmit(btn, () => IA.auth.signUp({
          fullName: full.value.trim(), username: un.value.trim(), email: em.value.trim(), password: pw.value,
          confirmPassword: cf.value, acceptTerms: terms.checked
        }));
        IA.fx.burstAt(btn, 90);
        IA.ui.breakthrough('名');
        ui.toast({ type: 'ok', title: 'Ghi danh thành công', text: 'Chào mừng ' + res.profile.full_name + ' nhập môn ở cảnh giới Luyện Khí.' });
        setTimeout(() => IA.router.go('/dashboard', { replace: true }), 700);
      } catch (err) {
        resetBtn(btn);
        notice.innerHTML = ui.notice('err', 'Chưa khắc được tên', err.message);
        if (err.code === 'email_taken') ui.fieldError(em, err.message);
        if (err.code === 'username_taken') ui.fieldError(un, err.message);
        if (err.code === 'weak_password') ui.fieldError(pw, err.message);
        if (err.fields) Object.keys(err.fields).forEach(k => {
          const map = { fullName: full, username: un, email: em, password: pw, confirmPassword: cf };
          if (map[k]) ui.fieldError(map[k], err.fields[k]);
        });
        IA.audio.cue('error');
        notice.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
      }
    });
  }

  /* ══════════ HỒI PHỤC MẬT ẤN ══════════ */
  function reset(root, params) {
    const st = { step: 1, email: '', token: '', busy: false };
    const urlToken = params && params.token ? String(params.token) : '';

    root.innerHTML = `<section class="auth-stage">
      ${worldHTML({
      eyebrow: 'Hồi phục mật ấn',
      h1a: 'Tìm lại',
      h1b: 'chìa khoá động phủ',
      lede: 'Mật ấn mất đi không có nghĩa công phu mất đi. Cảnh giới, tu vi và chuỗi ngày bế quan vẫn nằm nguyên trong Tiên Bảng, chờ ngươi trở lại.'
    })}
      <div class="form-panel">
        <form class="glass auth-card" id="resetForm" novalidate>
          <span class="corner tl"></span><span class="corner tr"></span><span class="corner bl"></span><span class="corner br"></span>
          <div class="card-talisman"><span class="line"></span><span class="seal"><span class="han">印</span></span><span class="line"></span></div>
          <h2>Hồi phục mật ấn</h2>
          <p class="sub" id="resetSub">Nhập thư tín đã ghi danh. Học viện sẽ gửi một liên kết để đặt lại mật ấn.</p>
          <div class="steps" id="resetSteps"></div>
          <div id="resetBody"></div>
          <p class="card-foot">Nhớ ra mật ấn rồi? <a class="link-gold" href="#/login" data-nav>Quay lại tiên môn</a></p>
        </form>
      </div>
    </section>`;

    const scope = root;
    mountWorld(scope);
    const body = U.qs('#resetBody', scope);
    const stepsEl = U.qs('#resetSteps', scope);
    const sub = U.qs('#resetSub', scope);

    function drawSteps() {
      const names = ['Gửi liên kết', 'Mở hộp thư', 'Mật ấn mới'];
      stepsEl.innerHTML = names.map((n, i) => {
        const idx = i + 1;
        const cls = idx < st.step ? 'done' : idx === st.step ? 'on' : '';
        return `${i ? '<span class="bar"></span>' : ''}<span class="st ${cls}"><i>${idx < st.step ? '✓' : idx}</i><span>${n}</span></span>`;
      }).join('');
    }

    function strengthMeter(p1, bars, lv) {
      p1.addEventListener('input', () => {
        const s = D.passwordScore(p1.value);
        bars.forEach((b, i) => {
          const on = i < s.score;
          b.style.background = on ? s.level.c : 'rgba(185,140,255,.14)';
          b.style.boxShadow = on ? '0 0 10px -2px ' + s.level.c : 'none';
        });
        lv.textContent = p1.value ? 'Căn cơ: ' + s.level.n : 'Căn cơ: chưa có';
        lv.style.color = p1.value ? s.level.c : 'var(--slate)';
      });
    }

    function draw(notice) {
      drawSteps();
      if (st.step === 1) {
        sub.textContent = 'Nhập thư tín đã ghi danh. Học viện sẽ gửi một liên kết để đặt lại mật ấn.';
        body.innerHTML = `
          ${field({ id: 'resetEmail', label: 'Thư tín đã ghi danh', icon: 'mail', type: 'email', placeholder: 'ngươi@thu-tin.com', autocomplete: 'email', required: true, value: st.email, inputmode: 'email' })}
          <div id="resetNotice">${notice || ''}</div>
          ${submitBtn('resetSubmit', 'Gửi liên kết hồi phục')}
          <p class="oauth-note" style="margin-top:14px">Vì an toàn, học viện không cho biết thư tín nào đã ghi danh. Liên kết có hiệu lực 30 phút và chỉ dùng được một lần.</p>`;
        bindEye(scope); bindFocusEnergy(scope);
        U.qs('#resetEmail', scope).focus();
        U.qs('#resetSubmit', scope).addEventListener('click', request);
      } else if (st.step === 2) {
        sub.textContent = 'Mở hộp thư và bấm vào liên kết bên trong để khắc mật ấn mới.';
        body.innerHTML = `
          <div id="resetNotice">${ui.notice('info', 'Linh phù đã lên đường', 'Nếu ' + U.esc(st.email) + ' đã ghi danh, một thư hồi phục sẽ tới hộp thư trong ít phút. Hãy kiểm tra cả thư rác.')}</div>
          <div class="row" style="justify-content:space-between;margin-top:16px">
            <button class="link-gold" type="button" id="backStep">${U.icon('arrowLeft')} Đổi thư tín</button>
            <button class="link-gold link-jade" type="button" id="resend">${U.icon('refresh')} Gửi lại</button>
          </div>`;
        U.qs('#backStep', scope).addEventListener('click', () => { st.step = 1; draw(); });
        U.qs('#resend', scope).addEventListener('click', request);
      } else {
        sub.textContent = 'Khắc mật ấn mới. Mọi phiên đang mở sẽ bị đóng để bảo vệ động phủ.';
        body.innerHTML = `
          <div id="resetNotice">${ui.notice('ok', 'Liên kết hợp lệ', 'Hãy đặt mật ấn mới cho động phủ của ngươi.')}</div>
          ${field({ id: 'newPw', label: 'Mật ấn mới', icon: 'lock', type: 'password', placeholder: 'Tối thiểu 8 ký tự, hoa + thường + số', autocomplete: 'new-password', required: true, tail: eyeTail('newPw') })}
          <div class="strength" id="strength2">
            <div class="strength-bars">${'<i></i>'.repeat(5)}</div>
            <div class="strength-meta"><span class="lv" style="color:var(--slate)">Căn cơ: chưa có</span><span class="req">Đừng dùng lại mật ấn cũ</span></div>
          </div>
          ${field({ id: 'newPw2', label: 'Nhắc lại mật ấn mới', icon: 'key', type: 'password', placeholder: 'Nhập lại y hệt', autocomplete: 'new-password', required: true, tail: eyeTail('newPw2') })}
          ${submitBtn('pwSubmit', 'Khắc mật ấn mới')}`;
        bindEye(scope); bindFocusEnergy(scope); bindCaps(scope);
        const p1 = U.qs('#newPw', scope), p2 = U.qs('#newPw2', scope);
        p1.focus();
        strengthMeter(p1, U.qsa('#strength2 .strength-bars i', scope), U.qs('#strength2 .lv', scope));
        p2.addEventListener('input', () => {
          if (!p2.value) return ui.fieldError(p2, '');
          if (p2.value !== p1.value) ui.fieldError(p2, 'Mật ấn nhắc lại chưa khớp.'); else ui.fieldGood(p2);
        });
        U.qs('#pwSubmit', scope).addEventListener('click', finish);
      }
      U.qsa('[data-nav]', body).forEach(a => a.addEventListener('click', IA.router.linkHandler));
    }

    async function request(e) {
      if (e) e.preventDefault();
      if (st.busy) return;
      const em = U.qs('#resetEmail', scope);
      const value = em ? em.value.trim() : st.email;
      if (!U.validEmail(value)) { if (em) ui.fieldError(em, 'Thư tín chưa đúng dạng ten@mien.com'); IA.audio.cue('error'); return; }
      st.email = value;
      st.busy = true;
      const btn = U.qs('#resetSubmit', scope) || U.qs('#resend', scope);
      const work = () => IA.auth.requestReset(value);
      try {
        if (btn && btn.id === 'resetSubmit') await qiSubmit(btn, work); else await work();
        st.step = 2;
        IA.audio.cue('chime');
        draw();
        ui.toast({ type: 'ok', title: 'Linh phù đã lên đường', text: 'Kiểm tra hộp thư ' + value });
      } catch (err) {
        if (btn) resetBtn(btn);
        const n = U.qs('#resetNotice', scope);
        if (n) n.innerHTML = ui.notice('err', 'Không gửi được liên kết', err.message);
        IA.audio.cue('error');
      } finally { st.busy = false; }
    }

    async function finish(e) {
      if (e) e.preventDefault();
      if (st.busy) return;
      const p1 = U.qs('#newPw', scope), p2 = U.qs('#newPw2', scope);
      const notice = U.qs('#resetNotice', scope);
      let bad = false;
      if (!D.passwordScore(p1.value).valid) { ui.fieldError(p1, 'Mật ấn cần tối thiểu 8 ký tự gồm chữ hoa, chữ thường và chữ số.'); bad = true; } else ui.fieldError(p1, '');
      if (p1.value !== p2.value || !p2.value) { ui.fieldError(p2, 'Mật ấn nhắc lại chưa khớp.'); bad = true; } else ui.fieldError(p2, '');
      if (bad) { IA.audio.cue('error'); return; }
      st.busy = true;
      const btn = U.qs('#pwSubmit', scope);
      try {
        await qiSubmit(btn, () => IA.auth.resetWithToken(st.token, p1.value));
        IA.ui.breakthrough('印');
        IA.fx.burstAt(btn, 80);
        notice.innerHTML = ui.notice('ok', 'Mật ấn đã được khắc lại', 'Ngươi có thể khai mở tiên môn bằng mật ấn mới ngay bây giờ.');
        ui.toast({ type: 'ok', title: 'Hồi phục thành công', text: 'Mọi phiên cũ đã được đóng.' });
        setTimeout(() => IA.router.go('/login', {
          replace: true,
          flash: { kind: 'ok', title: 'Mật ấn mới đã có hiệu lực', text: 'Hãy đăng nhập lại để trở về động phủ.' }
        }), 1500);
      } catch (err) {
        resetBtn(btn);
        notice.innerHTML = ui.notice('err', 'Chưa khắc được mật ấn', err.message);
        if (err.code === 'invalid_token' || err.code === 'expired_token') {
          notice.innerHTML += `<button class="btn btn-outline btn-sm" type="button" id="restartReset" style="margin-bottom:16px">${U.icon('refresh')} Xin liên kết mới</button>`;
          U.qs('#restartReset', scope).addEventListener('click', () => { st.step = 1; st.token = ''; draw(); });
        }
        IA.audio.cue('error');
      } finally { st.busy = false; }
    }

    U.qs('#resetForm', scope).addEventListener('submit', (e) => {
      e.preventDefault();
      if (st.step === 1) request(); else if (st.step === 3) finish();
    });

    if (urlToken) {
      /* Xoá token khỏi thanh địa chỉ ngay để không nằm lại trong lịch sử trình duyệt */
      try { history.replaceState(null, '', location.pathname + location.search + '#/reset'); } catch (e) { }
      st.step = 3;
      st.token = urlToken;
      draw();
      IA.auth.verifyResetToken(urlToken).catch((err) => {
        st.step = 1; st.token = '';
        draw(ui.notice('err', 'Liên kết không dùng được', err.message));
      });
    } else {
      draw();
    }
  }

  IA.views = IA.views || {};
  IA.views.auth = { login, register, reset, termsModal };
})();