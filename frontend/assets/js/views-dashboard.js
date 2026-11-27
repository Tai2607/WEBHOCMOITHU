/* Động phủ tu luyện — trang được bảo vệ */
(function () {
  const U = IA.u, D = IA.domain, ui = IA.ui;

  const timer = { running: false, startedAt: 0, accumulated: 0, target: 25, iv: null, nodes: null };

  function elapsedSec() {
    return timer.accumulated + (timer.running ? (Date.now() - timer.startedAt) / 1000 : 0);
  }

  function stopTick() { clearInterval(timer.iv); timer.iv = null; }

  function paintTimer() {
    const n = timer.nodes;
    if (!n || !n.digits || !n.digits.isConnected) { stopTick(); timer.nodes = null; return; }
    const sec = elapsedSec();
    n.digits.textContent = U.clock(sec);
    const target = timer.target * 60;
    const pct = U.clamp(sec / target, 0, 1);
    const C = 2 * Math.PI * 74;
    n.ring.style.strokeDasharray = C;
    n.ring.style.strokeDashoffset = C * (1 - pct);
    n.face.classList.toggle('run', timer.running);
    n.state.textContent = timer.running ? 'Đang bế quan · linh khí nhập thể' : (sec > 0 ? 'Tạm xuất quan' : 'Chưa nhập định');
    if (timer.running && sec >= target) finish(true);
  }

  function startTick() {
    stopTick();
    timer.iv = setInterval(paintTimer, 250);
    paintTimer();
  }

  async function finish(auto) {
    const sec = elapsedSec();
    timer.running = false;
    timer.accumulated = 0;
    stopTick();
    const minutes = Math.max(1, Math.round(sec / 60));
    if (sec < 20) {
      paintTimer();
      ui.toast({ type: 'warn', title: 'Bế quan quá ngắn', text: 'Cần ít nhất 20 giây để linh khí kịp nhập thể.' });
      return;
    }
    paintTimer();
    try {
      const res = await IA.auth.recordStudy(minutes);
      IA.audio.cue('complete');
      ui.toast({ type: 'ok', title: (auto ? 'Viên mãn ' + timer.target + ' phút' : 'Xuất quan') + ' · +' + U.num(res.gained) + ' tu vi', text: 'Tổng thời gian bế quan: ' + U.hours(res.profile.total_study_time) });
      if (res.breakthrough) {
        setTimeout(() => { IA.ui.breakthrough(res.breakthrough.han); ui.toast({ type: 'ok', title: 'Đột phá cảnh giới!', text: 'Ngươi đã bước vào ' + res.breakthrough.name + '.', timeout: 7000 }); }, 400);
      } else {
        IA.fx.burst(window.innerWidth * 0.5, window.innerHeight * 0.4, 46);
      }
      IA.router.refresh();
    } catch (e) {
      ui.toast({ type: 'err', title: 'Không ghi được công phu', text: e.message });
    }
  }

  function timerPanel() {
    const presets = [15, 25, 45, 60];
    return `<section class="panel accent" id="timerPanel">
      <div class="panel-h"><span class="ic j">${U.icon('lotus')}</span>
        <div class="grow"><h3>Bế quan tu luyện</h3><div class="sub">Mỗi phút nhập định đổi lấy 11 điểm tu vi</div></div></div>
      <div class="timer-face${timer.running ? ' run' : ''}" id="timerFace">
        <div class="timer-ring">
          <span class="breath"></span>
          <svg viewBox="0 0 160 160"><circle class="tbg" cx="80" cy="80" r="74"/><circle class="tfg" id="timerRing" cx="80" cy="80" r="74"/></svg>
          <div style="position:relative;text-align:center">
            <div class="timer-digits" id="timerDigits">00:00</div>
            <div class="timer-state" id="timerState">Chưa nhập định</div>
          </div>
        </div>
        <div class="timer-acts">
          <button class="btn btn-qi btn-sm" id="timerToggle">${U.icon('play')}<span>Nhập định</span></button>
          <button class="btn btn-outline btn-sm" id="timerFinish">${U.icon('stop')} Xuất quan & ghi nhận</button>
        </div>
        <div class="timer-presets" id="timerPresets">
          ${presets.map(p => `<button class="chip j${p === timer.target ? ' on' : ''}" type="button" data-min="${p}">${p} phút</button>`).join('')}
        </div>
      </div>
    </section>`;
  }

  function bindTimer(scope) {
    const face = U.qs('#timerFace', scope);
    timer.nodes = {
      face, digits: U.qs('#timerDigits', scope), state: U.qs('#timerState', scope), ring: U.qs('#timerRing', scope)
    };
    const toggle = U.qs('#timerToggle', scope);
    function paintToggle() {
      toggle.innerHTML = timer.running ? U.icon('pause') + '<span>Tạm dừng</span>' : U.icon('play') + '<span>' + (elapsedSec() > 0 ? 'Tiếp tục' : 'Nhập định') + '</span>';
      toggle.className = 'btn btn-sm ' + (timer.running ? 'btn-outline' : 'btn-qi');
    }
    paintToggle();
    toggle.addEventListener('click', () => {
      if (timer.running) { timer.accumulated = elapsedSec(); timer.running = false; stopTick(); IA.audio.cue('toggle'); }
      else { timer.startedAt = Date.now(); timer.running = true; startTick(); IA.audio.cue('chime'); IA.fx.setEnergy(0.5); }
      paintToggle(); paintTimer();
    });
    U.qs('#timerFinish', scope).addEventListener('click', () => { paintToggle(); finish(false); setTimeout(paintToggle, 30); });
    U.qsa('[data-min]', scope).forEach(b => b.addEventListener('click', () => {
      timer.target = Number(b.dataset.min);
      U.qsa('[data-min]', scope).forEach(x => x.classList.toggle('on', x === b));
      IA.audio.cue('tick'); paintTimer();
    }));
    if (timer.running) startTick(); else paintTimer();
  }

  function realmPanel(p) {
    const pr = D.progress(p.current_exp);
    const C = 2 * Math.PI * 42;
    return `<section class="panel accent">
      <div class="panel-h"><span class="ic">${U.icon('mountain')}</span>
        <div class="grow"><h3>Cảnh giới hiện tại</h3><div class="sub">Tu vi tích luỹ quyết định bậc thang tiên lộ</div></div>
        <span class="tag tag-gold">${U.esc(pr.cur.name)}</span></div>
      <div class="realm-top">
        <div class="realm-orb">
          <svg viewBox="0 0 96 96">
            <defs><linearGradient id="gRealm" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#8b5cf6"/><stop offset="50%" stop-color="#34f5c5"/><stop offset="100%" stop-color="#f2c14e"/></linearGradient></defs>
            <circle class="bg" cx="48" cy="48" r="42"/>
            <circle class="fg" cx="48" cy="48" r="42" stroke-dasharray="${C.toFixed(1)}" stroke-dashoffset="${(C * (1 - pr.pct / 100)).toFixed(1)}"/>
          </svg>
          <span class="han">${pr.cur.han}</span>
        </div>
        <div class="realm-info">
          <div class="rn">${U.esc(pr.cur.name)} <span class="muted" style="font-size:15px">· tầng ${pr.cur.id}</span></div>
          <div class="rd">${U.esc(pr.cur.desc)}</div>
          <div class="nx">${pr.nxt ? `Còn <b>${U.num(pr.remain)}</b> tu vi nữa để đột phá <b>${U.esc(pr.nxt.name)}</b>` : 'Đã đạt đỉnh tiên lộ — đạo vô cùng tận.'}</div>
        </div>
      </div>
      <div class="xp-track"><div class="xp-fill" style="width:${pr.pct.toFixed(1)}%"></div></div>
      <div class="xp-legend"><span class="mono">${U.num(p.current_exp)} tu vi</span><span>${pr.pct.toFixed(1)}%${pr.nxt ? ' tới ' + U.esc(pr.nxt.name) : ' viên mãn'}</span></div>
      <div class="realm-steps">
        ${D.REALMS.map(r => `<div class="rs ${r.id < p.current_realm ? 'done' : r.id === p.current_realm ? 'now' : ''}">${r.han}
          <span class="tip"><b>${U.esc(r.name)}</b> · ${U.num(r.min)} tu vi</span></div>`).join('')}
      </div>
    </section>`;
  }

  const catalogState = { courseId: null, cat: 'Tất cả' };

  function visibleCourses() {
    const all = D.COURSES || [];
    const pub = all.filter(c => c.status === 'published');
    if (pub.length) return pub;
    return all;
  }

  function courseLessons(courseId) {
    if (!courseId || courseId === 'all') return D.LESSONS;
    const match = D.LESSONS.filter(l => l.course_id === courseId);
    return match.length ? match : D.LESSONS;
  }

  function ensureCourseSelected() {
    const courses = visibleCourses();
    if (!courses.length) { catalogState.courseId = null; return null; }
    if (!catalogState.courseId || !courses.some(c => c.id === catalogState.courseId)) {
      catalogState.courseId = courses[0].id;
      catalogState.cat = 'Tất cả';
    }
    return courses.find(c => c.id === catalogState.courseId) || courses[0];
  }

  /* Chuyển đổi Markdown bài giảng sang HTML an toàn (đã escape HTML trước) */
  function renderMarkdown(raw) {
    const text = String(raw || '').replace(/\r\n/g, '\n').trim();
    if (!text) return '<p class="muted">Bài giảng chưa có nội dung chi tiết.</p>';
    const lines = text.split('\n');
    const out = [];
    let i = 0;

    function inline(s) {
      let h = U.esc(s);
      h = h.replace(/`([^`]+)`/g, '<code>$1</code>');
      h = h.replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>');
      h = h.replace(/(^|[\s(])\*([^*]+)\*(?=[\s).,;:!?]|$)/g, '$1<em>$2</em>');
      return h;
    }

    while (i < lines.length) {
      const line = lines[i];
      if (!line.trim()) { i++; continue; }

      if (/^```/.test(line.trim())) {
        const buf = [];
        i++;
        while (i < lines.length && !/^```/.test(lines[i].trim())) { buf.push(lines[i]); i++; }
        if (i < lines.length) i++;
        out.push(`<div class="lr-code"><pre>${U.esc(buf.join('\n'))}</pre></div>`);
        continue;
      }

      if (line.trim().startsWith('|') && i + 1 < lines.length && /^\s*\|[\s:-]+\|/.test(lines[i + 1])) {
        const parseRow = (r) => r.trim().replace(/^\|/, '').replace(/\|$/, '').split('|').map(c => c.trim());
        const headers = parseRow(line);
        i += 2;
        const rows = [];
        while (i < lines.length && lines[i].trim().startsWith('|')) { rows.push(parseRow(lines[i])); i++; }
        out.push(`<div class="lr-table-wrap"><table class="lr-table"><thead><tr>${headers.map(h => `<th>${inline(h)}</th>`).join('')}</tr></thead><tbody>${rows.map(r => `<tr>${headers.map((_, idx) => `<td>${inline(r[idx] || '')}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`);
        continue;
      }

      const hm = /^(#{2,4})\s+(.*)$/.exec(line.trim());
      if (hm) {
        const lvl = hm[1].length;
        out.push(`<h${lvl + 1}>${inline(hm[2])}</h${lvl + 1}>`);
        i++; continue;
      }

      if (/^>\s?/.test(line.trim())) {
        const buf = [];
        while (i < lines.length && /^>\s?/.test(lines[i].trim())) { buf.push(lines[i].trim().replace(/^>\s?/, '')); i++; }
        out.push(`<blockquote class="lr-quote">${buf.map(inline).join('<br>')}</blockquote>`);
        continue;
      }

      if (/^\s*[-*]\s+/.test(line)) {
        const items = [];
        while (i < lines.length && /^\s*[-*]\s+/.test(lines[i])) {
          items.push(lines[i].replace(/^\s*[-*]\s+/, ''));
          i++;
        }
        out.push(`<ul class="lr-list">${items.map(it => `<li>${inline(it)}</li>`).join('')}</ul>`);
        continue;
      }

      if (/^\s*\d+\.\s+/.test(line)) {
        const items = [];
        while (i < lines.length && /^\s*\d+\.\s+/.test(lines[i])) {
          items.push(lines[i].replace(/^\s*\d+\.\s+/, ''));
          i++;
        }
        out.push(`<ol class="lr-olist">${items.map(it => `<li>${inline(it)}</li>`).join('')}</ol>`);
        continue;
      }

      const para = [];
      while (i < lines.length && lines[i].trim() && !/^(```|#{2,4}\s|>\s?|\s*[-*]\s+|\s*\d+\.\s+|\|)/.test(lines[i])) {
        para.push(lines[i].trim());
        i++;
      }
      out.push(`<p>${inline(para.join(' '))}</p>`);
    }
    return out.join('');
  }

  function openLessonReader(lessonId) {
    const l = D.LESSONS.find(x => x.id === lessonId);
    if (!l) return;
    const list = courseLessons(l.course_id || catalogState.courseId);
    const idx = list.findIndex(x => x.id === lessonId);
    const prev = idx > 0 ? list[idx - 1] : null;
    const next = idx >= 0 && idx + 1 < list.length ? list[idx + 1] : null;
    const course = (D.COURSES || []).find(c => c.id === l.course_id);
    const done = (IA.auth.profile && IA.auth.profile.lessons || []).includes(l.id);
    const color = D.catColor(l.cat);

    const m = ui.modal({
      title: l.title,
      sub: (course ? course.title + ' · ' : '') + (l.cat || 'Bài giảng'),
      icon: 'book',
      wide: true,
      body: `
        <div class="lr-meta">
          <span class="tag" style="color:${color};background:rgba(185,140,255,.1);box-shadow:inset 0 0 0 1px ${color}55">${U.esc(l.cat || 'Tổng quát')}</span>
          <span>${U.icon('clock')}${l.minutes} phút</span>
          <span>${U.icon('mountain')}${U.esc(D.realmName(l.tier))}</span>
          <span class="mono gold">+${U.num(l.exp)} tu vi</span>
          ${done ? `<span class="tag tag-jade">✓ Đã lĩnh ngộ</span>` : ''}
        </div>
        ${l.desc ? `<div class="lr-summary">${U.esc(l.desc)}</div>` : ''}
        <div class="lesson-reader">${renderMarkdown(l.content || l.desc)}</div>`,
      footer: `
        <div class="row wrap" style="margin-right:auto;gap:8px">
          ${prev ? `<button class="btn btn-ghost btn-sm" type="button" data-jump="${U.attr(prev.id)}">${U.icon('arrowLeft')} Bài trước</button>` : ''}
          ${next ? `<button class="btn btn-ghost btn-sm" type="button" data-jump="${U.attr(next.id)}">Bài tiếp ${U.icon('arrowRight')}</button>` : ''}
        </div>
        <button class="btn btn-ghost btn-sm" type="button" data-close>Đóng</button>
        <button class="btn ${done ? 'btn-outline' : 'btn-qi'} btn-sm" type="button" data-complete>${done ? 'Thu hồi lĩnh ngộ' : U.icon('check') + ' Lĩnh ngộ (+' + U.num(l.exp) + ' tu vi)'}</button>`
    });

    m.on('[data-close]', 'click', () => m.close());
    m.on('[data-jump]', 'click', (e) => {
      const targetId = e.currentTarget.dataset.jump;
      m.close();
      setTimeout(() => openLessonReader(targetId), 120);
    });
    m.on('[data-complete]', 'click', async (e) => {
      const btn = e.currentTarget;
      btn.disabled = true;
      try {
        const res = await IA.auth.completeLesson(l.id);
        IA.audio.cue(res.completed ? 'complete' : 'toggle');
        if (res.completed) IA.fx.burstAt(btn, 30);
        if (res.breakthrough) {
          IA.ui.breakthrough(res.breakthrough.han);
          ui.toast({ type: 'ok', title: 'Đột phá cảnh giới!', text: 'Ngươi đã bước vào ' + res.breakthrough.name + '.', timeout: 7000 });
        } else {
          ui.toast({ type: res.completed ? 'ok' : 'info', title: res.completed ? 'Lĩnh ngộ thành công' : 'Đã thu hồi công pháp', text: (res.completed ? '+' : '−') + U.num(l.exp) + ' tu vi' });
        }
        m.close();
        IA.router.refresh();
      } catch (err) {
        btn.disabled = false;
        ui.toast({ type: 'err', title: 'Không ghi được công pháp', text: err.message });
      }
    });
  }

  function lessonsPanel(p) {
    const done = p.lessons || [];
    const courses = visibleCourses();
    const activeCourse = ensureCourseSelected();
    const list = courseLessons(activeCourse ? activeCourse.id : null);
    const doneInCourse = list.filter(l => done.includes(l.id)).length;
    const cats = [];
    list.forEach(l => { if (l.cat && !cats.includes(l.cat)) cats.push(l.cat); });
    const filters = ['Tất cả', ...cats, 'Chưa lĩnh ngộ'];
    if (!filters.includes(catalogState.cat)) catalogState.cat = 'Tất cả';

    return `<section class="panel" id="catalogPanel">
      <div class="panel-h"><span class="ic v">${U.icon('book')}</span>
        <div class="grow">
          <h3>Tàng Kinh Các · ${activeCourse ? U.esc(activeCourse.title) : 'Công pháp'}</h3>
          <div class="sub">${courses.length > 1 ? `Chọn môn học bên dưới (${courses.length} môn) · bấm vào bài để đọc nội dung chi tiết` : 'Bấm vào từng bài để đọc nội dung chi tiết, sau đó bấm Lĩnh ngộ để nhận tu vi'}</div>
        </div>
        <span class="tag tag-jade" id="lessonCount">${doneInCourse}/${list.length}</span>
      </div>
      ${courses.length > 1 ? `<div class="course-grid" id="courseGrid">
        ${courses.map(c => {
          const cl = D.LESSONS.filter(l => l.course_id === c.id);
          const cd = cl.filter(l => done.includes(l.id)).length;
          const pct = cl.length ? Math.round((cd / cl.length) * 100) : 0;
          const on = activeCourse && c.id === activeCourse.id;
          return `<button class="course-card${on ? ' on' : ''}" type="button" data-course="${U.attr(c.id)}">
            <div class="cc-top">
              <b>${U.esc(c.title)}</b>
              <span class="tag ${pct === 100 && cl.length ? 'tag-jade' : on ? 'tag-gold' : 'tag-mute'}">${cd}/${cl.length} bài</span>
            </div>
            ${c.description ? `<p class="cc-desc">${U.esc(c.description)}</p>` : ''}
            <div class="course-bar"><i style="width:${pct}%"></i></div>
          </button>`;
        }).join('')}
      </div>` : ''}
      <div class="lesson-filter" id="lessonFilter">
        ${filters.map(c => `<button class="chip${c === catalogState.cat ? ' on' : ''}" type="button" data-cat="${U.attr(c)}">${U.esc(c)}</button>`).join('')}
      </div>
      <div id="lessonList"></div>
    </section>`;
  }

  function renderLessons(scope, p, cat) {
    const box = U.qs('#lessonList', scope);
    if (!box) return;
    const done = p.lessons || [];
    const activeCourse = ensureCourseSelected();
    let list = courseLessons(activeCourse ? activeCourse.id : null);
    if (cat === 'Chưa lĩnh ngộ') list = list.filter(l => !done.includes(l.id));
    else if (cat && cat !== 'Tất cả') list = list.filter(l => l.cat === cat);
    if (!list.length) {
      box.innerHTML = `<div class="empty">${U.icon('scroll')}<b>Không có bài giảng nào</b><p>Thử đổi bộ lọc hoặc chọn môn học khác xem sao.</p></div>`;
      return;
    }
    box.innerHTML = list.map(l => {
      const ok = done.includes(l.id);
      const color = D.catColor(l.cat);
      return `<article class="lesson${ok ? ' done' : ''}" data-lesson="${U.attr(l.id)}">
        <span class="glyph han" data-read="${U.attr(l.id)}" role="button" tabindex="0" title="Đọc bài giảng">${U.esc(l.han || '經')}</span>
        <div class="li" data-read="${U.attr(l.id)}" role="button" tabindex="0">
          <b>${U.esc(l.title)}</b>
          ${l.desc ? `<div class="lesson-desc">${U.esc(l.desc)}</div>` : ''}
          <div class="lm">
            <span style="color:${color}">${U.icon('star')}${U.esc(l.cat || 'Tổng quát')}</span>
            <span>${U.icon('clock')}${l.minutes} phút</span>
            <span>${U.icon('mountain')}${U.esc(D.realmName(l.tier))}</span>
          </div>
        </div>
        <span class="reward">${ok ? '✓ ' : '+'}${U.num(l.exp)}</span>
        <div class="lesson-acts">
          <button class="btn btn-ghost btn-sm" type="button" data-read="${U.attr(l.id)}">${U.icon('book')} Đọc</button>
          <button class="btn ${ok ? 'btn-ghost' : 'btn-outline'} btn-sm" type="button" data-toggle="${U.attr(l.id)}">${ok ? 'Thu hồi' : 'Lĩnh ngộ'}</button>
        </div>
      </article>`;
    }).join('');

    U.qsa('[data-read]', box).forEach(el => {
      const go = () => { IA.audio.cue('tick'); openLessonReader(el.dataset.read); };
      el.addEventListener('click', go);
      if (el.tagName !== 'BUTTON') {
        el.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); go(); } });
      }
    });

    U.qsa('[data-toggle]', box).forEach(btn => btn.addEventListener('click', async () => {
      const id = btn.dataset.toggle;
      const row = btn.closest('.lesson');
      const wasDone = row.classList.contains('done');
      row.classList.toggle('done', !wasDone);
      btn.disabled = true;
      try {
        const res = await IA.auth.completeLesson(id);
        IA.audio.cue(res.completed ? 'complete' : 'toggle');
        if (res.completed) IA.fx.burstAt(btn, 26);
        if (res.breakthrough) {
          IA.ui.breakthrough(res.breakthrough.han);
          ui.toast({ type: 'ok', title: 'Đột phá cảnh giới!', text: 'Ngươi đã bước vào ' + res.breakthrough.name + '.', timeout: 7000 });
        } else {
          const found = D.LESSONS.find(l => l.id === id);
          ui.toast({ type: res.completed ? 'ok' : 'info', title: res.completed ? 'Lĩnh ngộ thành công' : 'Đã thu hồi công pháp', text: (res.completed ? '+' : '−') + U.num(found ? found.exp : 0) + ' tu vi' });
        }
        IA.router.refresh();
      } catch (e) {
        row.classList.toggle('done', wasDone);
        ui.toast({ type: 'err', title: 'Không ghi được công pháp', text: e.message });
      } finally { btn.disabled = false; }
    }));
  }

  function bindCatalog(scope) {
    renderLessons(scope, IA.auth.profile, catalogState.cat);
    U.qsa('#courseGrid [data-course]', scope).forEach(btn => btn.addEventListener('click', () => {
      const nextId = btn.dataset.course;
      if (nextId === catalogState.courseId) return;
      catalogState.courseId = nextId;
      catalogState.cat = 'Tất cả';
      IA.audio.cue('tick');
      const host = U.qs('#catalogPanel', scope);
      if (host) {
        const tmp = document.createElement('div');
        tmp.innerHTML = lessonsPanel(IA.auth.profile);
        host.replaceWith(tmp.firstElementChild);
        bindCatalog(scope);
      }
    }));
    U.qsa('#lessonFilter .chip', scope).forEach(b => b.addEventListener('click', () => {
      catalogState.cat = b.dataset.cat;
      U.qsa('#lessonFilter .chip', scope).forEach(x => x.classList.toggle('on', x === b));
      renderLessons(scope, IA.auth.profile, catalogState.cat);
      IA.audio.cue('tick');
    }));
  }

  function weeklyPanel(p) {
    const log = p.study_log || {};
    const days = [];
    for (let i = 6; i >= 0; i--) {
      const d = new Date(Date.now() - i * 86400000);
      const key = U.dayKey(d);
      days.push({ key, label: ['CN', 'T2', 'T3', 'T4', 'T5', 'T6', 'T7'][d.getDay()], minutes: log[key] || 0, today: i === 0 });
    }
    const max = Math.max(30, ...days.map(d => d.minutes));
    const total = days.reduce((s, d) => s + d.minutes, 0);
    const hues = ['#f2c14e', '#34f5c5', '#60a5fa', '#b98cff', '#ff4fd8', '#ff7a6b', '#22d3ee'];
    return `<section class="panel">
      <div class="panel-h"><span class="ic a">${U.icon('chart')}</span>
        <div class="grow"><h3>Bế quan bảy ngày</h3><div class="sub">Tổng ${U.hours(total)}</div></div></div>
      <div class="bars">
        ${days.map((d, i) => `<div class="bcol${d.today ? ' today' : ''}" title="${d.key}: ${d.minutes} phút">
          <span class="bval">${d.minutes}</span>
          <span class="bfill" style="--bc:${hues[i]};height:${Math.max(3, (d.minutes / max) * 100)}%"></span>
          <span class="blbl">${d.label}</span>
        </div>`).join('')}
      </div>
      <div class="legend">${days.map((d, i) => `<span style="--lc:${hues[i]}"><i></i>${d.label} · ${d.minutes}p</span>`).join('')}</div>
    </section>`;
  }

  function streakPanel(p) {
    const log = p.study_log || {};
    const cells = [];
    for (let i = 27; i >= 0; i--) {
      const key = U.dayKey(new Date(Date.now() - i * 86400000));
      const m = log[key] || 0;
      const l = m === 0 ? 0 : m < 20 ? 1 : m < 45 ? 2 : m < 80 ? 3 : 4;
      cells.push(`<i data-l="${l}" title="${key}: ${m} phút"></i>`);
    }
    return `<section class="panel">
      <div class="panel-h"><span class="ic">${U.icon('flame')}</span>
        <div class="grow"><h3>Đạo tâm bất thoái</h3><div class="sub">28 ngày gần nhất</div></div></div>
      <div class="streak-flame">${U.icon('flame')}
        <div><b>${U.num(p.learning_streak || 0)} ngày</b><span>Chuỗi bế quan liên tiếp</span></div>
        <div style="margin-left:auto;text-align:right"><b style="font-size:19px">${U.num(p.total_study_time || 0)}</b><span>tổng số phút</span></div>
      </div>
      <div class="heatmap">${cells.join('')}</div>
      <div class="heat-foot"><span>Ít</span><span class="sc"><i style="background:rgba(185,140,255,.12)"></i><i style="background:rgba(52,245,197,.22)"></i><i style="background:rgba(52,245,197,.42)"></i><i style="background:rgba(52,245,197,.66)"></i><i style="background:linear-gradient(135deg,#a9ffe8,#f2c14e)"></i></span><span>Nhiều</span>
        <span style="margin-left:auto">Hôm nay: ${log[U.dayKey()] || 0} phút</span></div>
    </section>`;
  }

  function feedPanel(events) {
    const map = { join: ['g', 'spark'], login: ['v', 'login'], study: ['j', 'lotus'], lesson: ['j', 'book'], realm: ['g', 'mountain'], security: ['a', 'shield'], profile: ['v', 'edit'], admin: ['a', 'crown'] };
    const items = (events || []).slice(0, 14);
    return `<section class="panel">
      <div class="panel-h"><span class="ic v">${U.icon('scroll')}</span>
        <div class="grow"><h3>Nhật ký tu luyện</h3><div class="sub">Những dấu vết gần nhất</div></div></div>
      ${items.length ? `<ul class="feed">${items.map(e => {
      const m = map[e.type] || ['v', 'info'];
      return `<li><span class="fi ${m[0]}">${U.icon(m[1])}</span><div class="ft"><b>${U.esc(e.text)}</b><span>${U.ago(e.at)}</span></div></li>`;
    }).join('')}</ul>` : `<div class="empty">${U.icon('scroll')}<b>Nhật ký còn trống</b><p>Hãy bế quan hoặc lĩnh ngộ một bộ công pháp.</p></div>`}
    </section>`;
  }

  function profileDrawer(p) {
    const d = ui.drawer({
      title: 'Hồ sơ tu sĩ', sub: 'Chỉ ngươi sửa được hồ sơ của mình',
      body: `
        <div class="ud-head">${U.sigil(p, 56)}<div><div class="nm">${U.esc(p.full_name)}</div><div class="un">@${U.esc(p.username)}</div></div></div>
        <div class="field"><label class="field-lbl" for="pfName"><span>Danh tính</span></label>
          <div class="input-wrap"><input class="input" id="pfName" value="${U.attr(p.full_name)}" maxlength="80" data-autofocus>${U.icon('user', 'ico')}</div>
          <div class="field-msg" role="alert"></div></div>
        <div class="field"><label class="field-lbl" for="pfUser"><span>Đạo hiệu</span><span class="hint">a–z, 0–9, _</span></label>
          <div class="input-wrap"><input class="input" id="pfUser" value="${U.attr(p.username)}" maxlength="20">${U.icon('spark', 'ico')}</div>
          <div class="field-msg" role="alert"></div></div>
        <div class="field"><label class="field-lbl" for="pfAvatar"><span>Ảnh đại diện (https://)</span></label>
          <div class="input-wrap"><input class="input" id="pfAvatar" value="${U.attr(p.avatar_url || '')}" placeholder="Bỏ trống để dùng phù ấn">${U.icon('external', 'ico')}</div>
          <div class="field-msg" role="alert"></div>
          <span class="field-note">Phù ấn được sinh từ đạo hiệu, luôn hiển thị khi không có ảnh.</span></div>
        <div class="sect-t">Đổi mật ấn</div>
        <div class="field"><label class="field-lbl" for="pfPwCur"><span>Mật ấn hiện tại</span><span class="hint">chỉ cần khi đổi mật ấn</span></label>
          <div class="input-wrap"><input class="input" id="pfPwCur" type="password" placeholder="Bỏ trống nếu không đổi" autocomplete="current-password">${U.icon('key', 'ico')}</div>
          <div class="field-msg" role="alert"></div></div>
        <div class="field"><label class="field-lbl" for="pfPw"><span>Mật ấn mới</span></label>
          <div class="input-wrap"><input class="input has-tail" id="pfPw" type="password" placeholder="Bỏ trống nếu không đổi" autocomplete="new-password">${U.icon('lock', 'ico')}
          <button class="tail-btn" type="button" data-eye="pfPw" aria-label="Hiện mật ấn">${U.icon('eye')}</button></div>
          <div class="field-msg" role="alert"></div></div>
        <div class="field"><label class="field-lbl" for="pfPw2"><span>Nhắc lại mật ấn mới</span></label>
          <div class="input-wrap"><input class="input" id="pfPw2" type="password" autocomplete="new-password">${U.icon('key', 'ico')}</div>
          <div class="field-msg" role="alert"></div></div>
        <div class="sect-t">Siêu dữ liệu</div>
        <dl class="kv">
          <dt>Mã tu sĩ</dt><dd class="mono" style="font-size:11px">${U.esc(p.user_id)}</dd>
          <dt>Ngày ghi danh</dt><dd>${U.dateTime(p.created_at)}</dd>
          <dt>Vai trò</dt><dd>${p.role === 'administrator' ? 'Trưởng lão quản trị' : 'Tu sĩ'}</dd>
          <dt>Nguồn dữ liệu</dt><dd>Máy chủ Node.js · PostgreSQL</dd>
        </dl>`,
      footer: `<button class="btn btn-ghost btn-sm" data-cancel>Hủy</button><button class="btn btn-gold btn-sm grow" data-save>${U.icon('save')} Lưu hồ sơ</button>`
    });

    U.qsa('[data-eye]', d.box).forEach(btn => btn.addEventListener('click', () => {
      const inp = U.qs('#' + btn.dataset.eye, d.box);
      const show = inp.type === 'password';
      inp.type = show ? 'text' : 'password';
      btn.innerHTML = U.icon(show ? 'eyeOff' : 'eye');
    }));
    d.on('[data-cancel]', 'click', () => d.close());
    d.on('[data-save]', 'click', async () => {
      const name = U.qs('#pfName', d.box), un = U.qs('#pfUser', d.box), av = U.qs('#pfAvatar', d.box);
      const p1 = U.qs('#pfPw', d.box), p2 = U.qs('#pfPw2', d.box), cur = U.qs('#pfPwCur', d.box);
      let bad = false;
      if (name.value.trim().length < 2) { ui.fieldError(name, 'Danh tính cần ít nhất 2 ký tự.'); bad = true; } else ui.fieldError(name, '');
      if (!U.validUsername(un.value)) { ui.fieldError(un, 'Đạo hiệu 3–20 ký tự chữ, số, gạch dưới.'); bad = true; } else ui.fieldError(un, '');
      if (av.value.trim() && !/^https:\/\//i.test(av.value.trim())) { ui.fieldError(av, 'Đường dẫn ảnh phải bắt đầu bằng https://'); bad = true; } else ui.fieldError(av, '');
      if (p1.value) {
        if (!cur.value) { ui.fieldError(cur, 'Hãy nhập mật ấn hiện tại để đổi mật ấn.'); bad = true; } else ui.fieldError(cur, '');
        if (!D.passwordScore(p1.value).valid) { ui.fieldError(p1, 'Mật ấn cần tối thiểu 8 ký tự gồm chữ hoa, chữ thường và chữ số.'); bad = true; } else ui.fieldError(p1, '');
        if (p1.value !== p2.value) { ui.fieldError(p2, 'Mật ấn nhắc lại chưa khớp.'); bad = true; } else ui.fieldError(p2, '');
      }
      if (bad) { IA.audio.cue('error'); return; }
      const btn = U.qs('[data-save]', d.box);
      ui.setLoading(btn, true, 'Đang khắc…');
      try {
        await IA.auth.updateProfile({ full_name: name.value.trim(), username: un.value.trim(), avatar_url: av.value.trim() });
        if (p1.value) await IA.auth.updatePassword(cur.value, p1.value);
        ui.toast({ type: 'ok', title: 'Hồ sơ đã cập nhật', text: p1.value ? 'Danh tính và mật ấn đều đã đổi.' : 'Danh tính của ngươi đã được khắc lại.' });
        d.close();
        IA.router.refresh();
      } catch (e) {
        ui.setLoading(btn, false);
        if (e.code === 'username_taken') ui.fieldError(un, e.message);
        if (e.code === 'invalid_credentials') ui.fieldError(cur, 'Mật ấn hiện tại không đúng.');
        ui.toast({ type: 'err', title: 'Không lưu được hồ sơ', text: e.message });
      }
    });
  }

  const alive = (root) => root && root.isConnected && document.body.dataset.mood === 'app';

  async function render(root) {
    const p = IA.auth.profile;
    const events = await IA.auth.getEvents().catch(() => []);
    if (!alive(root)) return;
    const done = (p.lessons || []).length;
    const firstName = (p.full_name || p.username).split(/\s+/).slice(-1)[0];
    const fresh = !p.total_study_time && !done;
    root.innerHTML = `<div class="shell">
      <div class="page-head">
        <div>
          <div class="eyebrow">Động phủ · ${U.esc(D.realmName(p.current_realm))}</div>
          <h1>${fresh ? 'Khai mở động phủ, ' : 'Chào mừng trở lại, '}${U.esc(firstName)}</h1>
          <p>${fresh
        ? 'Tu vi còn trống, tiên lộ bắt đầu từ hôm nay. Chọn một bài giảng rồi bế quan vài phút để khắc đạo cơ đầu tiên.'
        : `Hôm nay là ngày thứ ${U.num((p.learning_streak || 0) + (p.last_study_date === U.dayKey() ? 0 : 1))} trên tiên lộ. Một buổi bế quan ngắn vẫn hơn bỏ trống một ngày.`}</p>
        </div>
        <div class="acts">
          <button class="btn btn-ghost btn-sm" id="editProfile">${U.icon('edit')} Hồ sơ & mật ấn</button>
          ${p.role === 'administrator' ? `<a class="btn btn-outline btn-sm" href="#/admin" data-nav>${U.icon('crown')} Tàng Kinh Các quản trị</a>` : ''}
        </div>
      </div>

      <section class="panel hero-card" style="margin-bottom:16px">
        ${U.sigil(p, 84)}
        <div class="who">
          <h2>${U.esc(p.full_name)} <span class="tag ${p.role === 'administrator' ? 'tag-gold' : 'tag-violet'}">${p.role === 'administrator' ? 'Trưởng lão' : 'Tu sĩ'}</span></h2>
          <div class="uname">@${U.esc(p.username)} · ${U.esc(p.email)}</div>
          <div class="meta">
            <span>${U.icon('calendar')}Nhập môn ${U.date(p.created_at)}</span>
            <span>${U.icon('clock')}Đăng nhập gần nhất ${U.ago(p.last_sign_in_at || p.created_at)}</span>
            <span>${U.icon('shield')}Argon2id · phiên máy chủ</span>
          </div>
        </div>
        <div class="hero-kpis">
          <div class="kpi"><div class="kl">${U.icon('spark')}Tu vi</div><b>${U.num(p.current_exp)}</b><small>${U.esc(D.realmName(p.current_realm))}</small></div>
          <div class="kpi j"><div class="kl">${U.icon('clock')}Bế quan</div><b>${U.num(Math.round((p.total_study_time || 0) / 60))}</b><small>giờ tích luỹ</small></div>
          <div class="kpi m"><div class="kl">${U.icon('flame')}Chuỗi ngày</div><b>${U.num(p.learning_streak || 0)}</b><small>ngày liên tiếp</small></div>
          <div class="kpi v"><div class="kl">${U.icon('book')}Công pháp</div><b>${done}</b><small>trên ${D.LESSONS.length} bộ</small></div>
        </div>
      </section>

      <div class="grid g-main">
        <div class="col" style="gap:16px">
          ${realmPanel(p)}
          ${lessonsPanel(p)}
        </div>
        <div class="col" style="gap:16px">
          ${timerPanel()}
          ${streakPanel(p)}
          ${weeklyPanel(p)}
          ${feedPanel(events)}
        </div>
      </div>
    </div>`;

    const scope = root;
    bindTimer(scope);
    bindCatalog(scope);
    U.qs('#editProfile', scope).addEventListener('click', () => profileDrawer(IA.auth.profile));
    U.qsa('[data-nav]', scope).forEach(a => a.addEventListener('click', IA.router.linkHandler));
  }

  IA.views = IA.views || {};
  IA.views.dashboard = {
    render,
    openProfile() { profileDrawer(IA.auth.profile); },
    dispose() { if (!timer.running) { stopTick(); timer.nodes = null; } }
  };
})();