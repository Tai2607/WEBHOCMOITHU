/* Thông báo nổi · hộp thoại · ngăn kéo · hiệu ứng đột phá */
(function () {
  const U = IA.u;
  const root = () => U.qs('#overlayRoot');
  const stack = [];

  function lockScroll(on) {
    document.body.style.overflow = on ? 'hidden' : '';
  }

  function trap(container, e) {
    if (e.key !== 'Tab') return;
    const f = U.qsa('a[href],button:not([disabled]),input:not([disabled]),select,textarea,[tabindex]:not([tabindex="-1"])', container)
      .filter(n => n.offsetParent !== null || n === document.activeElement);
    if (!f.length) return;
    const first = f[0], last = f[f.length - 1];
    if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
    else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
  }

  function layer(opts) {
    const prevFocus = document.activeElement;
    const scrim = U.el('div', 'scrim');
    const box = U.el('div', opts.kind === 'drawer' ? 'drawer' : 'glass modal' + (opts.wide ? ' wide' : ''));
    box.setAttribute('role', 'dialog');
    box.setAttribute('aria-modal', 'true');
    box.setAttribute('aria-label', opts.title || 'Hộp thoại');

    const headCls = opts.kind === 'drawer' ? 'drawer-h' : 'modal-h';
    box.innerHTML =
      `<div class="${headCls}">
         ${opts.icon ? `<span class="ic" style="width:34px;height:34px;border-radius:12px;display:grid;place-items:center;background:rgba(242,193,78,.13);color:var(--gold);flex-shrink:0">${U.icon(opts.icon)}</span>` : ''}
         <div class="grow"><h3>${U.esc(opts.title || '')}</h3>${opts.sub ? `<div class="sub">${U.esc(opts.sub)}</div>` : ''}</div>
         <button class="x" type="button" aria-label="Đóng">${U.icon('x')}</button>
       </div>
       <div class="${opts.kind === 'drawer' ? 'drawer-b' : 'modal-b'}">${opts.body || ''}</div>
       ${opts.footer ? `<div class="${opts.kind === 'drawer' ? 'drawer-f' : 'modal-f'}">${opts.footer}</div>` : ''}`;

    root().appendChild(scrim);
    root().appendChild(box);
    lockScroll(true);
    requestAnimationFrame(() => { scrim.classList.add('on'); box.classList.add('on'); });

    const entry = { scrim, box, close };
    stack.push(entry);

    function close(result) {
      const i = stack.indexOf(entry);
      if (i < 0) return;
      stack.splice(i, 1);
      scrim.classList.remove('on');
      box.classList.remove('on');
      document.removeEventListener('keydown', onKey, true);
      setTimeout(() => { scrim.remove(); box.remove(); if (!stack.length) lockScroll(false); }, 380);
      if (prevFocus && prevFocus.focus) try { prevFocus.focus(); } catch (e) { }
      if (opts.onClose) opts.onClose(result);
    }

    function onKey(e) {
      if (stack[stack.length - 1] !== entry) return;
      if (e.key === 'Escape') { e.preventDefault(); close(null); }
      else trap(box, e);
    }
    document.addEventListener('keydown', onKey, true);
    scrim.addEventListener('click', () => { if (opts.dismissible !== false) close(null); });
    U.qs('.x', box).addEventListener('click', () => close(null));

    setTimeout(() => {
      const target = U.qs('[data-autofocus]', box) || U.qs('input,select,textarea,button:not(.x)', box);
      if (target) try { target.focus(); } catch (e) { }
    }, 260);

    return {
      close, box,
      body: U.qs(opts.kind === 'drawer' ? '.drawer-b' : '.modal-b', box),
      foot: U.qs(opts.kind === 'drawer' ? '.drawer-f' : '.modal-f', box),
      setBody(html) { this.body.innerHTML = html; },
      on(sel, ev, fn) { U.qsa(sel, box).forEach(n => n.addEventListener(ev, fn)); return this; }
    };
  }

  const ui = {
    modal: (o) => layer(Object.assign({ kind: 'modal' }, o)),
    drawer: (o) => layer(Object.assign({ kind: 'drawer' }, o)),

    confirm(o) {
      return new Promise(resolve => {
        let done = false;
        const m = layer({
          kind: 'modal', title: o.title || 'Xác nhận', sub: o.sub, icon: o.danger ? 'alert' : 'info',
          body: `<p style="font-size:14px;line-height:1.7">${o.html || U.esc(o.text || '')}</p>`,
          footer: `<button class="btn btn-ghost btn-sm" data-no>${U.esc(o.cancelLabel || 'Thôi')}</button>
                   <button class="btn ${o.danger ? 'btn-danger' : 'btn-gold'} btn-sm" data-yes>${U.esc(o.okLabel || 'Đồng ý')}</button>`,
          onClose: () => { if (!done) { done = true; resolve(false); } }
        });
        m.on('[data-no]', 'click', () => { done = true; m.close(); resolve(false); });
        m.on('[data-yes]', 'click', () => { done = true; m.close(); resolve(true); });
      });
    },

    toast(o) {
      const t = U.el('div', 'toast ' + (o.type || 'info'));
      const life = o.timeout == null ? 4600 : o.timeout;
      const ic = { ok: 'check', err: 'alert', warn: 'alert', info: 'info' }[o.type || 'info'];
      t.innerHTML =
        `<span class="ti">${U.icon(ic)}</span>
         <div class="grow"><b>${U.esc(o.title || '')}</b>${o.text ? `<p>${U.esc(o.text)}</p>` : ''}
         ${o.undo ? `<button class="undo" type="button">${U.icon('undo')} Hoàn tác</button>` : ''}</div>
         <button class="tx" type="button" aria-label="Đóng thông báo">${U.icon('x')}</button>
         ${life > 0 ? `<span class="bar" style="animation-duration:${life}ms"></span>` : ''}`;
      U.qs('#toastRoot').appendChild(t);
      let timer = life > 0 ? setTimeout(kill, life) : null;
      function kill() {
        if (!t.isConnected) return;
        clearTimeout(timer); t.classList.add('out');
        setTimeout(() => t.remove(), 320);
      }
      U.qs('.tx', t).addEventListener('click', kill);
      if (o.undo) U.qs('.undo', t).addEventListener('click', () => { kill(); o.undo(); });
      t.addEventListener('mouseenter', () => { clearTimeout(timer); const b = U.qs('.bar', t); if (b) b.style.animationPlayState = 'paused'; });
      t.addEventListener('mouseleave', () => { if (life > 0) timer = setTimeout(kill, 1600); const b = U.qs('.bar', t); if (b) b.style.animationPlayState = 'running'; });
      if (IA.audio) IA.audio.cue(o.type === 'err' ? 'error' : o.type === 'ok' ? 'chime' : 'tick');
      return { close: kill, node: t };
    },

    breakthrough(word) {
      const n = U.el('div', 'breakthrough');
      n.innerHTML = `<span class="ring"></span><span class="ring"></span><span class="ring"></span><span class="word han">${U.esc(word || '突破')}</span>`;
      document.body.appendChild(n);
      requestAnimationFrame(() => n.classList.add('go'));
      if (IA.fx) IA.fx.burst(window.innerWidth / 2, window.innerHeight / 2, 90);
      if (IA.audio) IA.audio.cue('breakthrough');
      setTimeout(() => n.remove(), 1300);
    },

    setLoading(btn, on, label) {
      if (!btn) return;
      if (on) {
        btn.dataset.lbl = btn.innerHTML;
        btn.classList.add('loading');
        btn.innerHTML = `<span class="spinner"></span><span class="lbl">${U.esc(label || 'Đang vận công…')}</span>`;
      } else {
        btn.classList.remove('loading');
        if (btn.dataset.lbl) { btn.innerHTML = btn.dataset.lbl; delete btn.dataset.lbl; }
      }
    },

    fieldError(field, msg) {
      const f = typeof field === 'string' ? U.qs(field) : field;
      if (!f) return;
      const wrap = f.closest('.field') || f;
      const m = U.qs('.field-msg', wrap);
      if (msg) {
        wrap.classList.add('bad'); wrap.classList.remove('good');
        if (m) m.innerHTML = U.icon('alert') + '<span>' + U.esc(msg) + '</span>';
        const inp = U.qs('.input', wrap); if (inp) inp.setAttribute('aria-invalid', 'true');
      } else {
        wrap.classList.remove('bad');
        if (m) m.innerHTML = '';
        const inp = U.qs('.input', wrap); if (inp) inp.removeAttribute('aria-invalid');
      }
    },

    fieldGood(field) {
      const f = typeof field === 'string' ? U.qs(field) : field;
      const wrap = f && (f.closest('.field') || f);
      if (!wrap) return;
      wrap.classList.remove('bad'); wrap.classList.add('good');
      const m = U.qs('.field-msg', wrap); if (m) m.innerHTML = '';
    },

    notice(kind, title, text, extra) {
      const ic = { ok: 'check', err: 'alert', info: 'info', warn: 'alert' }[kind] || 'info';
      return `<div class="notice ${kind}" role="${kind === 'err' ? 'alert' : 'status'}">${U.icon(ic)}<div class="grow"><b>${U.esc(title)}</b>${text ? `<div>${U.esc(text)}</div>` : ''}${extra || ''}</div></div>`;
    },

    codeBlock(code, label) {
      const id = U.uid('code');
      return `<div class="code-block"><button class="copy" type="button" data-copy="${id}">${U.icon('copy')} Chép</button><pre id="${id}">${U.esc(code)}</pre></div>`;
    },

    bindCopy(scope) {
      U.qsa('[data-copy]', scope || document).forEach(b => {
        if (b.dataset.bound) return; b.dataset.bound = '1';
        b.addEventListener('click', async () => {
          const pre = U.qs('#' + b.dataset.copy, scope || document);
          const ok = await U.copy(pre ? pre.textContent : '');
          b.innerHTML = ok ? U.icon('check') + ' Đã chép' : U.icon('x') + ' Lỗi';
          setTimeout(() => { b.innerHTML = U.icon('copy') + ' Chép'; }, 1800);
        });
      });
    }
  };

  IA.ui = ui;
})();