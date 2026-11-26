/* Tàng Kinh Các quản trị — chỉ trưởng lão mới vào được (kiểm quyền cả ở máy chủ) */
(function () {
  const U = IA.u, D = IA.domain, ui = IA.ui;
  const VIEWS_KEY = IA.config.storageKeys.views;

  /* Chặn trang cũ ghi đè sau khi đã chuyển route */
  const alive = (root) => root && root.isConnected && document.body.dataset.mood === 'admin';
  const PAGE_SIZE = 8;

  const st = {
    users: [], stats: null, loading: false,
    q: '', realm: 'all', role: 'all', status: 'all',
    sort: 'created_at', dir: 'desc', page: 1,
    selected: new Set(), views: U.store.get(VIEWS_KEY, [])
  };

  function sheetsModal() {
    const cfg = IA.exporter.sheetsCfg.get();
    const m = ui.modal({
      title: 'Cầu nối Google Sheets', icon: 'sheet', wide: true,
      sub: 'Tuỳ chọn · chỉ dành cho báo cáo quản trị',
      body: `
        <div class="notice warn" style="margin-bottom:16px">${U.icon('shield')}
          <div><b>Google Sheets không phải cơ sở dữ liệu xác thực</b>
          <div>Cầu nối này chỉ đẩy các bảng tổng hợp (tài khoản, thống kê học, tiến trình tu luyện). Mật khẩu và khoá bí mật không bao giờ nằm trong các bảng này.</div></div></div>
        <div class="field"><label class="field-lbl" for="gsUrl"><span>URL Apps Script Web App</span><span class="hint">kết thúc bằng /exec</span></label>
          <div class="input-wrap"><input class="input" id="gsUrl" value="${U.attr(cfg.url)}" placeholder="https://script.google.com/macros/s/…/exec">${U.icon('external', 'ico')}</div>
          <div class="field-msg" role="alert"></div></div>
        <div class="field"><label class="field-lbl" for="gsSecret"><span>Mã bí mật chia sẻ</span><span class="hint">khớp với SECRET trong Apps Script</span></label>
          <div class="input-wrap"><input class="input" id="gsSecret" value="${U.attr(cfg.secret)}" placeholder="đổi-mã-này">${U.icon('key', 'ico')}</div>
          <div class="field-msg" role="alert"></div></div>
        <div class="sect-t">Mã Apps Script để dán vào Google Sheet</div>
        ${ui.codeBlock(IA.exporter.APPS_SCRIPT, 'appsScript')}`,
      footer: `<button class="btn btn-ghost btn-sm" data-close>Đóng</button>
        ${cfg.url ? `<button class="btn btn-ghost btn-sm" data-clear>Xoá cấu hình</button>` : ''}
        <button class="btn btn-gold btn-sm" data-save>${U.icon('save')} Lưu cấu hình</button>`
    });
    ui.bindCopy(m.box);
    m.on('[data-close]', 'click', () => m.close());
    m.on('[data-clear]', 'click', () => { IA.exporter.sheetsCfg.clear(); m.close(); ui.toast({ type: 'info', title: 'Đã xoá cầu nối Sheets' }); });
    m.on('[data-save]', 'click', () => {
      try {
        IA.exporter.sheetsCfg.set(U.qs('#gsUrl', m.box).value, U.qs('#gsSecret', m.box).value);
        m.close();
        ui.toast({ type: 'ok', title: 'Đã lưu cầu nối', text: 'Bấm “Đẩy sang Sheets” để gửi báo cáo.' });
        IA.router.refresh();
      } catch (e) { ui.fieldError('#gsUrl', e.message); }
    });
  }

  /* ── LỌC & SẮP XẾP ── */
  function filtered() {
    const q = st.q.trim().toLowerCase();
    let list = st.users.filter(u => {
      if (q && !((u.full_name || '') + ' ' + (u.username || '') + ' ' + (u.email || '')).toLowerCase().includes(q)) return false;
      if (st.realm !== 'all' && String(u.current_realm) !== st.realm) return false;
      if (st.role !== 'all' && u.role !== st.role) return false;
      if (st.status !== 'all' && (u.status || 'active') !== st.status) return false;
      return true;
    });
    const dir = st.dir === 'asc' ? 1 : -1;
    const key = st.sort;
    list.sort((a, b) => {
      let x = a[key], y = b[key];
      if (key === 'created_at' || key === 'last_sign_in_at') { x = new Date(x || 0).getTime(); y = new Date(y || 0).getTime(); }
      if (typeof x === 'string' || typeof y === 'string') return String(x || '').localeCompare(String(y || ''), 'vi') * dir;
      return ((Number(x) || 0) - (Number(y) || 0)) * dir;
    });
    return list;
  }

  function kpiRow() {
    const s = st.stats || {};
    return `<div class="grid g-4" style="margin-bottom:16px">
      <div class="kpi"><div class="kl">${U.icon('users')}Tổng tu sĩ</div><b>${U.num(s.total || 0)}</b><small>${s.newThisWeek || 0} người mới trong 7 ngày</small></div>
      <div class="kpi v"><div class="kl">${U.icon('crown')}Trưởng lão</div><b>${U.num(s.admins || 0)}</b><small>${s.suspended || 0} tài khoản bị phong ấn</small></div>
      <div class="kpi j"><div class="kl">${U.icon('clock')}Tổng bế quan</div><b>${U.num(Math.round((s.totalStudyMinutes || 0) / 60))}</b><small>giờ trên toàn học viện</small></div>
      <div class="kpi m"><div class="kl">${U.icon('flame')}Đạo tâm vững</div><b>${U.num(s.activeStreaks || 0)}</b><small>tu sĩ có chuỗi ≥ 3 ngày</small></div>
    </div>`;
  }

  function registrationChart() {
    const days = [];
    for (let i = 13; i >= 0; i--) {
      const key = U.dayKey(new Date(Date.now() - i * 86400000));
      days.push({ key, n: st.users.filter(u => U.dayKey(u.created_at) === key).length });
    }
    const max = Math.max(1, ...days.map(d => d.n));
    const W = 320, H = 110, pad = 8;
    const pts = days.map((d, i) => {
      const x = pad + (i / (days.length - 1)) * (W - pad * 2);
      const y = H - pad - (d.n / max) * (H - pad * 2 - 12);
      return [x, y];
    });
    const line = pts.map((p, i) => (i ? 'L' : 'M') + p[0].toFixed(1) + ' ' + p[1].toFixed(1)).join(' ');
    const area = line + ` L${pts[pts.length - 1][0].toFixed(1)} ${H - pad} L${pts[0][0].toFixed(1)} ${H - pad} Z`;
    const total = days.reduce((s, d) => s + d.n, 0);
    return `<section class="panel">
      <div class="panel-h"><span class="ic a">${U.icon('trend')}</span>
        <div class="grow"><h3>Ghi danh 14 ngày</h3><div class="sub">${total} tu sĩ mới</div></div></div>
      <div class="spark-wrap">
        <svg class="spark-area" viewBox="0 0 ${W} ${H}" preserveAspectRatio="none" role="img" aria-label="Biểu đồ ghi danh 14 ngày, tổng ${total} người">
          <defs><linearGradient id="gArea" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="#34f5c5" stop-opacity=".38"/><stop offset="100%" stop-color="#34f5c5" stop-opacity="0"/></linearGradient></defs>
          <path d="${area}" fill="url(#gArea)"/>
          <path class="ln" d="${line}" stroke="#34f5c5"/>
          ${pts.map((p, i) => `<circle class="pt" cx="${p[0].toFixed(1)}" cy="${p[1].toFixed(1)}" r="${days[i].n ? 3 : 1.8}" fill="${days[i].n ? '#f2c14e' : '#5f5780'}"><title>${days[i].key}: ${days[i].n} người</title></circle>`).join('')}
        </svg>
        <div class="spark-labels">${pts.map((p, i) => days[i].n
          ? `<span style="left:${(p[0] / W * 100).toFixed(2)}%;top:${(p[1] / H * 100).toFixed(2)}%">${days[i].n}</span>` : '').join('')}</div>
      </div>
      <div class="row" style="justify-content:space-between;font-size:10.5px;color:var(--slate);margin-top:6px">
        <span>${U.date(days[0].key)}</span><span>cao nhất ${max}/ngày</span><span>${U.date(days[days.length - 1].key)}</span></div>
    </section>`;
  }

  function realmChart() {
    const counts = D.REALMS.map(r => ({ r, n: st.users.filter(u => Number(u.current_realm) === r.id).length }));
    const max = Math.max(1, ...counts.map(c => c.n));
    return `<section class="panel">
      <div class="panel-h"><span class="ic">${U.icon('mountain')}</span>
        <div class="grow"><h3>Phân bố cảnh giới</h3><div class="sub">Toàn bộ tu sĩ trong Tiên Bảng</div></div></div>
      <div class="col" style="gap:7px">
        ${counts.map(c => `<div class="row" style="gap:10px">
          <span class="han" style="width:26px;color:${c.r.color};font-size:15px">${c.r.han}</span>
          <span style="width:82px;font-size:11.5px;color:var(--mist-dim)">${U.esc(c.r.name)}</span>
          <span class="grow" style="height:9px;border-radius:99px;background:rgba(185,140,255,.1);overflow:hidden">
            <i style="display:block;height:100%;width:${(c.n / max) * 100}%;border-radius:99px;background:linear-gradient(90deg,${c.r.color},${c.r.color}66);box-shadow:0 0 12px -3px ${c.r.color}"></i>
          </span>
          <b class="mono" style="width:26px;text-align:right;font-size:12px;color:${c.n ? c.r.color : 'var(--slate)'}">${c.n}</b>
        </div>`).join('')}
      </div>
    </section>`;
  }

  function exportPanel() {
    const sheetsOn = IA.exporter.sheetsCfg.configured;
    return `<section class="panel">
      <div class="panel-h"><span class="ic j">${U.icon('download')}</span>
        <div class="grow"><h3>Xuất dữ liệu quản trị</h3><div class="sub">Ba bảng: tài khoản · thống kê học · tiến trình tu luyện</div></div></div>
      <div class="col" style="gap:9px">
        <div class="row wrap" style="gap:8px">
          <button class="btn btn-gold btn-sm" id="expXlsx">${U.icon('sheet')} Xuất Excel (.xlsx)</button>
          <button class="btn btn-ghost btn-sm" data-csv="users">${U.icon('download')} CSV tài khoản</button>
          <button class="btn btn-ghost btn-sm" data-csv="learning">${U.icon('download')} CSV học tập</button>
          <button class="btn btn-ghost btn-sm" data-csv="cultivation">${U.icon('download')} CSV tu luyện</button>
        </div>
        <div class="divider" style="margin:6px 0"></div>
        <div class="integ">
          <span class="ii">${U.icon('sheet')}</span>
          <div class="grow">
            <b>Google Sheets <span class="status-dot" style="color:${sheetsOn ? 'var(--jade)' : 'var(--slate)'};margin-left:6px"><i></i>${sheetsOn ? 'đã cấu hình' : 'chưa cấu hình'}</span></b>
            <p>Đẩy báo cáo sang một Google Sheet qua Apps Script Web App. Không dùng Sheets làm nơi đăng nhập, không gửi mật khẩu.</p>
            <div class="ia">
              <button class="btn btn-outline btn-sm" id="gsConfig">${U.icon('settings')} Cấu hình cầu nối</button>
              <button class="btn ${sheetsOn ? 'btn-qi' : 'btn-ghost'} btn-sm" id="gsPush" ${sheetsOn ? '' : 'disabled'}>${U.icon('external')} Đẩy sang Sheets</button>
            </div>
          </div>
        </div>
        <div class="integ">
          <span class="ii" style="background:rgba(185,140,255,.13);color:var(--violet-bright);box-shadow:inset 0 0 0 1px rgba(185,140,255,.3)">${U.icon('database')}</span>
          <div class="grow">
            <b>Nguồn xác thực: máy chủ Node.js · PostgreSQL</b>
            <p>Mật khẩu được băm Argon2id trên máy chủ. Mọi thao tác quản trị đều được máy chủ kiểm tra lại vai trò trên từng yêu cầu, không dựa vào giao diện.</p>
            <div class="ia"><button class="btn btn-outline btn-sm" id="sbConfig">${U.icon('database')} Kiểm tra máy chủ</button></div>
          </div>
        </div>
      </div>
    </section>`;
  }

  function toolbar() {
    return `<div class="toolbar">
      <div class="search-wrap">${U.icon('search')}<input class="input" id="adminSearch" type="search" placeholder="Tìm theo danh tính, đạo hiệu, thư tín…" value="${U.attr(st.q)}" aria-label="Tìm tu sĩ"></div>
      <select class="input" id="fRealm" aria-label="Lọc theo cảnh giới">
        <option value="all">Mọi cảnh giới</option>
        ${D.REALMS.map(r => `<option value="${r.id}"${st.realm === String(r.id) ? ' selected' : ''}>${U.esc(r.name)}</option>`).join('')}
      </select>
      <select class="input" id="fRole" aria-label="Lọc theo vai trò">
        <option value="all">Mọi vai trò</option>
        <option value="student"${st.role === 'student' ? ' selected' : ''}>Tu sĩ</option>
        <option value="administrator"${st.role === 'administrator' ? ' selected' : ''}>Trưởng lão</option>
      </select>
      <select class="input" id="fStatus" aria-label="Lọc theo trạng thái">
        <option value="all">Mọi trạng thái</option>
        <option value="active"${st.status === 'active' ? ' selected' : ''}>Đang hoạt động</option>
        <option value="suspended"${st.status === 'suspended' ? ' selected' : ''}>Bị phong ấn</option>
      </select>
      <button class="btn btn-ghost btn-sm" id="saveView">${U.icon('save')} Lưu khung lọc</button>
      <button class="btn btn-ghost btn-sm" id="reloadBtn">${U.icon('refresh')} Tải lại</button>
    </div>
    <div class="views-row" id="viewsRow"></div>`;
  }

  function renderViews(scope) {
    const row = U.qs('#viewsRow', scope);
    if (!row) return;
    const presets = [{ name: 'Tất cả', f: { q: '', realm: 'all', role: 'all', status: 'all', sort: 'created_at', dir: 'desc' }, fixed: true },
    { name: 'Trưởng lão', f: { q: '', realm: 'all', role: 'administrator', status: 'all', sort: 'created_at', dir: 'asc' }, fixed: true },
    { name: 'Bị phong ấn', f: { q: '', realm: 'all', role: 'all', status: 'suspended', sort: 'created_at', dir: 'desc' }, fixed: true },
    { name: 'Tu vi cao nhất', f: { q: '', realm: 'all', role: 'all', status: 'all', sort: 'current_exp', dir: 'desc' }, fixed: true }];
    const all = presets.concat(st.views);
    row.innerHTML = `<span class="vl">Khung nhìn</span>` + all.map((v, i) => {
      const active = JSON.stringify(v.f) === JSON.stringify(currentFilter());
      return `<button class="view-chip${active ? ' on' : ''}" type="button" data-view="${i}">${U.esc(v.name)}${v.fixed ? '' : `<span class="del" data-del="${i - presets.length}" title="Xoá khung nhìn">×</span>`}</button>`;
    }).join('');
    U.qsa('[data-view]', row).forEach(b => b.addEventListener('click', (e) => {
      if (e.target.dataset.del != null) return;
      Object.assign(st, all[Number(b.dataset.view)].f);
      st.page = 1; st.selected.clear();
      IA.router.refresh();
    }));
    U.qsa('[data-del]', row).forEach(b => b.addEventListener('click', (e) => {
      e.stopPropagation();
      const i = Number(b.dataset.del);
      const removed = st.views.splice(i, 1)[0];
      U.store.set(VIEWS_KEY, st.views);
      renderViews(scope);
      ui.toast({ type: 'info', title: 'Đã xoá khung nhìn', text: removed ? removed.name : '', undo: () => { st.views.splice(i, 0, removed); U.store.set(VIEWS_KEY, st.views); renderViews(scope); } });
    }));
  }

  function currentFilter() { return { q: st.q, realm: st.realm, role: st.role, status: st.status, sort: st.sort, dir: st.dir }; }

  const COLS = [
    { k: 'full_name', t: 'Tu sĩ' },
    { k: 'email', t: 'Thư tín' },
    { k: 'current_realm', t: 'Cảnh giới' },
    { k: 'current_exp', t: 'Tu vi' },
    { k: 'total_study_time', t: 'Bế quan' },
    { k: 'learning_streak', t: 'Chuỗi' },
    { k: 'role', t: 'Vai trò' },
    { k: 'created_at', t: 'Ghi danh' }
  ];

  function tableHTML(list) {
    const pages = Math.max(1, Math.ceil(list.length / PAGE_SIZE));
    st.page = U.clamp(st.page, 1, pages);
    const slice = list.slice((st.page - 1) * PAGE_SIZE, st.page * PAGE_SIZE);
    const allSel = slice.length > 0 && slice.every(u => st.selected.has(u.user_id));

    if (!list.length) {
      return `<div class="empty">${U.icon('search')}<b>Không tìm thấy tu sĩ nào</b><p>Thử xoá bớt điều kiện lọc hoặc đổi từ khoá.</p></div>`;
    }

    const rows = slice.map(u => {
      const realm = D.realmById(u.current_realm);
      const pr = D.progress(u.current_exp);
      const sel = st.selected.has(u.user_id);
      return `<tr data-id="${U.attr(u.user_id)}" class="${sel ? 'sel' : ''}${u.status === 'suspended' ? ' gone' : ''}">
        <td><label class="check" style="gap:0"><input type="checkbox" data-pick="${U.attr(u.user_id)}"${sel ? ' checked' : ''} aria-label="Chọn ${U.attr(u.full_name)}"><span class="box">${U.icon('check')}</span></label></td>
        <td><div class="tcell-user">${U.sigil(u, 32)}<div style="min-width:0"><div class="nm ellipsis">${U.esc(u.full_name)}</div><div class="un">@${U.esc(u.username)}</div></div></div></td>
        <td><span class="ellipsis" style="max-width:210px;display:block;color:var(--mist)">${U.esc(u.email)}</span>
          ${u.status === 'suspended' ? '<span class="tag tag-danger" style="margin-top:4px">Phong ấn</span>' : ''}</td>
        <td><span class="tag" style="color:${realm.color};background:${realm.color}1f;box-shadow:inset 0 0 0 1px ${realm.color}55">${U.esc(realm.name)}</span></td>
        <td><span class="mono">${U.num(u.current_exp)}</span><span class="mini-bar"><i style="width:${pr.pct.toFixed(0)}%"></i></span></td>
        <td class="mono">${((u.total_study_time || 0) / 60).toFixed(1)}h</td>
        <td class="mono"><span class="streak-cell${(u.learning_streak || 0) >= 3 ? ' hot' : ''}">${u.learning_streak || 0}${(u.learning_streak || 0) >= 3 ? U.icon('flame') : ''}</span></td>
        <td>${u.role === 'administrator' ? '<span class="tag tag-gold">Trưởng lão</span>' : '<span class="tag tag-mute">Tu sĩ</span>'}</td>
        <td class="mono" style="font-size:11.5px;color:var(--mist-dim)">${U.date(u.created_at)}</td>
        <td><div class="tacts">
          <button type="button" data-act="view" title="Xem hồ sơ">${U.icon('eye')}</button>
          <button type="button" data-act="role" title="${u.role === 'administrator' ? 'Hạ xuống tu sĩ' : 'Phong trưởng lão'}">${U.icon('crown')}</button>
          <button type="button" data-act="status" title="${u.status === 'suspended' ? 'Giải phong ấn' : 'Phong ấn tài khoản'}">${U.icon(u.status === 'suspended' ? 'check' : 'ban')}</button>
          <button type="button" class="d" data-act="del" title="Xoá khỏi Tiên Bảng">${U.icon('trash')}</button>
        </div></td>
      </tr>`;
    }).join('');

    return `<div class="table-scroll"><table class="tbl">
      <thead><tr>
        <th class="nosort" style="width:42px"><label class="check" style="gap:0"><input type="checkbox" id="pickAll"${allSel ? ' checked' : ''} aria-label="Chọn tất cả trong trang"><span class="box">${U.icon('check')}</span></label></th>
        ${COLS.map(c => `<th data-sort="${c.k}" class="${st.sort === c.k ? 'sorted' : ''}">${c.t}<span class="ar">${st.sort === c.k ? (st.dir === 'asc' ? '▲' : '▼') : '▾'}</span></th>`).join('')}
        <th class="nosort" style="text-align:right">Thao tác</th>
      </tr></thead>
      <tbody>${rows}</tbody>
    </table></div>
    <div class="tbl-foot">
      <span>Hiển thị ${(st.page - 1) * PAGE_SIZE + 1}–${Math.min(list.length, st.page * PAGE_SIZE)} trên ${U.num(list.length)} tu sĩ</span>
      <div class="pager">
        <button type="button" data-page="prev"${st.page === 1 ? ' disabled' : ''}>${U.icon('chevL')}</button>
        ${Array.from({ length: pages }, (_, i) => i + 1).filter(n => n === 1 || n === pages || Math.abs(n - st.page) <= 1)
        .map((n, i, arr) => (i && n - arr[i - 1] > 1 ? '<span style="color:var(--slate)">…</span>' : '') + `<button type="button" data-page="${n}" class="${n === st.page ? 'on' : ''}">${n}</button>`).join('')}
        <button type="button" data-page="next"${st.page === pages ? ' disabled' : ''}>${U.icon('chevR')}</button>
      </div>
    </div>`;
  }

  function bulkBar() {
    if (!st.selected.size) return '';
    return `<div class="bulkbar">
      ${U.icon('check')}<b>Đã chọn ${st.selected.size} tu sĩ</b>
      <div class="sp">
        <button class="btn btn-ghost btn-sm" data-bulk="suspend">${U.icon('ban')} Phong ấn</button>
        <button class="btn btn-ghost btn-sm" data-bulk="activate">${U.icon('check')} Giải phong</button>
        <button class="btn btn-outline btn-sm" data-bulk="export">${U.icon('download')} Xuất đã chọn</button>
        <button class="btn btn-danger btn-sm" data-bulk="delete">${U.icon('trash')} Xoá</button>
        <button class="btn btn-ghost btn-sm" data-bulk="clear">Bỏ chọn</button>
      </div>
    </div>`;
  }

  function userDrawer(u) {
    const pr = D.progress(u.current_exp);
    const realm = D.realmById(u.current_realm);
    const log = u.study_log || {};
    const days = Object.keys(log).sort().slice(-10).reverse();
    const d = ui.drawer({
      title: 'Hồ sơ tu sĩ', sub: u.email,
      body: `
        <div class="ud-head">${U.sigil(u, 56)}
          <div class="grow"><div class="nm">${U.esc(u.full_name)}</div><div class="un">@${U.esc(u.username)}</div></div>
          ${u.role === 'administrator' ? '<span class="tag tag-gold">Trưởng lão</span>' : '<span class="tag tag-mute">Tu sĩ</span>'}</div>
        <div class="grid g-2" style="gap:10px">
          <div class="kpi"><div class="kl">${U.icon('spark')}Tu vi</div><b>${U.num(u.current_exp)}</b><small>${U.esc(realm.name)}</small></div>
          <div class="kpi j"><div class="kl">${U.icon('clock')}Bế quan</div><b>${U.num(Math.round((u.total_study_time || 0) / 60))}</b><small>giờ</small></div>
        </div>
        <div class="sect-t">Tiến trình</div>
        <div class="xp-track"><div class="xp-fill" style="width:${pr.pct.toFixed(1)}%"></div></div>
        <div class="xp-legend"><span>${pr.pct.toFixed(1)}% cảnh giới</span><span>${pr.nxt ? 'còn ' + U.num(pr.remain) + ' tới ' + U.esc(pr.nxt.name) : 'viên mãn'}</span></div>
        <div class="sect-t">Thông tin tài khoản</div>
        <dl class="kv">
          <dt>Mã tu sĩ</dt><dd class="mono" style="font-size:10.5px">${U.esc(u.user_id)}</dd>
          <dt>Thư tín</dt><dd>${U.esc(u.email)}</dd>
          <dt>Ghi danh</dt><dd>${U.dateTime(u.created_at)}</dd>
          <dt>Đăng nhập cuối</dt><dd>${u.last_sign_in_at ? U.dateTime(u.last_sign_in_at) : '—'}</dd>
          <dt>Chuỗi ngày</dt><dd>${u.learning_streak || 0} ngày</dd>
          <dt>Công pháp</dt><dd>${(u.lessons || []).length}/${D.LESSONS.length} bộ</dd>
          <dt>Trạng thái</dt><dd>${u.status === 'suspended' ? '<span class="tag tag-danger">Phong ấn</span>' : '<span class="tag tag-jade">Hoạt động</span>'}</dd>
        </dl>
        <div class="sect-t">Bế quan gần đây</div>
        ${days.length ? `<dl class="kv">${days.map(k => `<dt>${U.date(k)}</dt><dd>${log[k]} phút</dd>`).join('')}</dl>` : '<p class="muted" style="font-size:12.5px">Chưa có buổi bế quan nào được ghi nhận.</p>'}
        <div class="notice info" style="margin-top:20px">${U.icon('shield')}<div><b>Mật ấn không hiển thị ở bất kỳ đâu</b><div>Kể cả trưởng lão cũng không đọc được mật khẩu. Máy chủ chỉ lưu bản băm Argon2id kèm muối ngẫu nhiên.</div></div></div>`,
      footer: `<button class="btn btn-ghost btn-sm" data-close>Đóng</button>
        <button class="btn btn-outline btn-sm grow" data-role>${U.icon('crown')} ${u.role === 'administrator' ? 'Hạ xuống tu sĩ' : 'Phong trưởng lão'}</button>`
    });
    d.on('[data-close]', 'click', () => d.close());
    d.on('[data-role]', 'click', async () => { d.close(); await changeRole(u); });
  }

  async function changeRole(u) {
    const next = u.role === 'administrator' ? 'student' : 'administrator';
    const ok = await ui.confirm({
      title: next === 'administrator' ? 'Phong làm trưởng lão?' : 'Hạ xuống tu sĩ?',
      text: next === 'administrator'
        ? u.full_name + ' sẽ xem được toàn bộ Tiên Bảng và quản lý tài khoản. Quyền này được kiểm tra trong Postgres, không chỉ ở giao diện.'
        : u.full_name + ' sẽ mất quyền quản trị ngay lập tức.',
      okLabel: next === 'administrator' ? 'Phong trưởng lão' : 'Hạ xuống tu sĩ',
      danger: next !== 'administrator'
    });
    if (!ok) return;
    const prev = u.role;
    u.role = next; renderTable();
    try {
      await IA.auth.admin.setRole(u.user_id, next);
      ui.toast({
        type: 'ok', title: 'Đã đổi vai trò', text: u.full_name + ' → ' + (next === 'administrator' ? 'trưởng lão' : 'tu sĩ'),
        timeout: 7000,
        undo: async () => {
          try {
            await IA.auth.admin.setRole(u.user_id, prev);
            ui.toast({ type: 'info', title: 'Đã hoàn tác', text: u.full_name + ' trở lại vai trò cũ.' });
          } catch (err) { ui.toast({ type: 'err', title: 'Không hoàn tác được', text: err.message }); }
          await reload(true);
        }
      });
      await reload(true);
    } catch (e) {
      u.role = prev; renderTable();
      ui.toast({ type: 'err', title: 'Máy chủ từ chối', text: e.message, timeout: 7000 });
    }
  }

  async function setStatus(ids, status) {
    const before = st.users.filter(u => ids.includes(u.user_id)).map(u => ({ id: u.user_id, s: u.status }));
    st.users.forEach(u => { if (ids.includes(u.user_id)) u.status = status; });
    renderTable();
    try {
      await IA.auth.admin.setStatus(ids, status);
      ui.toast({
        type: status === 'suspended' ? 'warn' : 'ok',
        title: status === 'suspended' ? 'Đã phong ấn ' + ids.length + ' tài khoản' : 'Đã giải phong ' + ids.length + ' tài khoản',
        undo: async () => {
          for (const b of before) { try { await IA.auth.admin.setStatus([b.id], b.s || 'active'); } catch (e) { } }
          await reload(true);
        }
      });
      await reload(true);
    } catch (e) {
      before.forEach(b => { const u = st.users.find(x => x.user_id === b.id); if (u) u.status = b.s; });
      renderTable();
      ui.toast({ type: 'err', title: 'Máy chủ từ chối', text: e.message });
    }
  }

  async function removeUsers(ids) {
    const ok = await ui.confirm({
      title: 'Xoá ' + ids.length + ' tu sĩ khỏi Tiên Bảng?',
      text: 'Hồ sơ sẽ bị thu hồi và mọi phiên đăng nhập của họ bị đóng. Ngươi có thể hoàn tác ngay trong thông báo hiện ra.',
      okLabel: 'Xoá khỏi Tiên Bảng', danger: true
    });
    if (!ok) return;
    try {
      const removed = await IA.auth.admin.remove(ids);
      st.users = st.users.filter(u => !removed.includes(u.user_id));
      ids.forEach(i => st.selected.delete(i));
      renderTable();
      ui.toast({
        type: 'warn', title: 'Đã xoá ' + removed.length + ' tu sĩ', text: 'Bản ghi được đánh dấu thu hồi, có thể khôi phục.', timeout: 9000,
        undo: async () => {
          try { await IA.auth.admin.restore(removed); await reload(true); ui.toast({ type: 'ok', title: 'Đã khôi phục từ hư vô' }); }
          catch (e) { ui.toast({ type: 'err', title: 'Không khôi phục được', text: e.message }); }
        }
      });
      await reload(true);
    } catch (e) { ui.toast({ type: 'err', title: 'Máy chủ từ chối', text: e.message }); }
  }

  function renderTable() {
    const host = U.qs('#adminTableHost');
    if (!host) return;
    const list = filtered();
    host.innerHTML = bulkBar() + tableHTML(list);
    bindTable(host, list);
    const count = U.qs('#resultCount');
    if (count) count.textContent = U.num(list.length) + ' kết quả';
  }

  function bindTable(host, list) {
    U.qsa('[data-sort]', host).forEach(th => th.addEventListener('click', () => {
      const k = th.dataset.sort;
      if (st.sort === k) st.dir = st.dir === 'asc' ? 'desc' : 'asc';
      else { st.sort = k; st.dir = 'asc'; }
      IA.audio.cue('tick'); renderTable();
    }));
    U.qsa('[data-pick]', host).forEach(cb => cb.addEventListener('change', () => {
      const id = cb.dataset.pick;
      cb.checked ? st.selected.add(id) : st.selected.delete(id);
      renderTable();
    }));
    const all = U.qs('#pickAll', host);
    if (all) all.addEventListener('change', () => {
      const slice = list.slice((st.page - 1) * PAGE_SIZE, st.page * PAGE_SIZE);
      slice.forEach(u => all.checked ? st.selected.add(u.user_id) : st.selected.delete(u.user_id));
      renderTable();
    });
    U.qsa('[data-page]', host).forEach(b => b.addEventListener('click', () => {
      const v = b.dataset.page;
      const pages = Math.max(1, Math.ceil(list.length / PAGE_SIZE));
      st.page = v === 'prev' ? Math.max(1, st.page - 1) : v === 'next' ? Math.min(pages, st.page + 1) : Number(v);
      renderTable();
      host.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
    }));
    U.qsa('[data-act]', host).forEach(b => b.addEventListener('click', () => {
      const id = b.closest('tr').dataset.id;
      const u = st.users.find(x => x.user_id === id);
      if (!u) return;
      const act = b.dataset.act;
      if (act === 'view') userDrawer(u);
      else if (act === 'role') changeRole(u);
      else if (act === 'status') setStatus([id], u.status === 'suspended' ? 'active' : 'suspended');
      else if (act === 'del') removeUsers([id]);
    }));
    U.qsa('[data-bulk]', host).forEach(b => b.addEventListener('click', () => {
      const ids = Array.from(st.selected);
      const act = b.dataset.bulk;
      if (act === 'clear') { st.selected.clear(); renderTable(); return; }
      if (act === 'suspend') return setStatus(ids, 'suspended');
      if (act === 'activate') return setStatus(ids, 'active');
      if (act === 'delete') return removeUsers(ids);
      if (act === 'export') {
        const picked = st.users.filter(u => st.selected.has(u.user_id));
        IA.exporter.downloadXlsx(IA.exporter.datasets(picked), 'immortal-academy-lua-chon');
        ui.toast({ type: 'ok', title: 'Đã xuất ' + picked.length + ' tu sĩ', text: 'Tệp .xlsx gồm ba bảng dữ liệu.' });
      }
    }));
  }

  async function reload(quiet) {
    try {
      const [users, stats] = await Promise.all([IA.auth.admin.list(), IA.auth.admin.stats()]);
      st.users = users; st.stats = stats;
      if (!quiet) ui.toast({ type: 'ok', title: 'Tiên Bảng đã cập nhật', text: users.length + ' hồ sơ được tải về.' });
      if (alive(document.querySelector('#view')) && U.qs('#adminTableHost')) {
        const kpi = U.qs('#kpiHost'); if (kpi) kpi.innerHTML = kpiRow();
        const ch = U.qs('#chartsHost'); if (ch) ch.innerHTML = registrationChart() + realmChart();
        renderTable();
      }
    } catch (e) {
      ui.toast({ type: 'err', title: 'Không tải được Tiên Bảng', text: e.message, timeout: 7000 });
      throw e;
    }
  }

  async function render(root) {
    if (!IA.auth.isAdmin) {
      root.innerHTML = `<div class="shell"><div class="glass locked">
        <div class="lk">${U.icon('lock')}</div>
        <h2>Khu vực cấm của Tàng Kinh Các</h2>
        <p>Chỉ trưởng lão quản trị mới được mở Tiên Bảng. Quyền này được máy chủ kiểm tra trên từng yêu cầu — ẩn nút ở giao diện là chưa đủ.</p>
        <a class="btn btn-gold" href="#/dashboard" data-nav>${U.icon('arrowLeft')} Về động phủ</a>
      </div></div>`;
      U.qsa('[data-nav]', root).forEach(a => a.addEventListener('click', IA.router.linkHandler));
      return;
    }

    root.innerHTML = `<div class="shell">
      <div class="page-head">
        <div><div class="eyebrow">Tàng Kinh Các · quản trị</div>
          <h1>Tiên Bảng học viện</h1>
          <p>Quản lý tài khoản, theo dõi tiến trình tu luyện và xuất báo cáo. Mọi thao tác ghi đều đi qua hàm phân quyền của máy chủ.</p></div>
        <div class="acts">
          <a class="btn btn-ghost btn-sm" href="#/dashboard" data-nav>${U.icon('arrowLeft')} Động phủ</a>
          <button class="btn btn-outline btn-sm" id="quickXlsx">${U.icon('sheet')} Xuất toàn bộ</button>
        </div>
      </div>
      <div id="kpiHost">${kpiRow()}</div>
      <section class="panel accent" style="margin-bottom:16px">
        <div class="panel-h"><span class="ic v">${U.icon('users')}</span>
          <div class="grow"><h3>Danh sách tu sĩ</h3><div class="sub" id="resultCount">đang tải…</div></div>
          <span class="tag tag-jade">Phân quyền phía máy chủ</span></div>
        ${toolbar()}
        <p class="swipe-hint">${U.icon('arrowRight')} Kéo ngang để xem đủ cột và nút thao tác</p>
        <div id="adminTableHost"><div class="empty">${U.icon('refresh')}<b>Đang mở Tiên Bảng…</b><p>Truy vấn hồ sơ từ máy chủ.</p></div></div>
      </section>
      <div class="grid g-2" id="chartsHost" style="margin-bottom:16px">${registrationChart()}${realmChart()}</div>
      ${exportPanel()}
    </div>`;

    const scope = root;
    U.qsa('[data-nav]', scope).forEach(a => a.addEventListener('click', IA.router.linkHandler));
    renderViews(scope);

    const search = U.qs('#adminSearch', scope);
    search.addEventListener('input', U.debounce(() => { st.q = search.value; st.page = 1; renderTable(); }, 220));
    ['fRealm', 'fRole', 'fStatus'].forEach(id => U.qs('#' + id, scope).addEventListener('change', (e) => {
      st[id === 'fRealm' ? 'realm' : id === 'fRole' ? 'role' : 'status'] = e.target.value;
      st.page = 1; renderTable(); IA.audio.cue('tick');
    }));
    U.qs('#reloadBtn', scope).addEventListener('click', () => reload(false));
    U.qs('#saveView', scope).addEventListener('click', () => {
      const m = ui.modal({
        title: 'Lưu khung lọc hiện tại', icon: 'save',
        body: `<div class="field"><label class="field-lbl" for="vName"><span>Tên khung nhìn</span></label>
          <div class="input-wrap"><input class="input" id="vName" data-autofocus placeholder="Ví dụ: Kim Đan đang hoạt động">${U.icon('star', 'ico')}</div>
          <div class="field-msg" role="alert"></div></div>
          <p class="muted" style="font-size:12.5px">Khung nhìn ghi lại từ khoá, bộ lọc và cách sắp xếp hiện tại.</p>`,
        footer: `<button class="btn btn-ghost btn-sm" data-cancel>Hủy</button><button class="btn btn-gold btn-sm" data-ok>Lưu</button>`
      });
      m.on('[data-cancel]', 'click', () => m.close());
      m.on('[data-ok]', 'click', () => {
        const inp = U.qs('#vName', m.box);
        const name = inp.value.trim();
        if (!name) { ui.fieldError(inp, 'Hãy đặt tên cho khung nhìn.'); return; }
        st.views.push({ name, f: currentFilter() });
        U.store.set(VIEWS_KEY, st.views);
        m.close(); renderViews(scope);
        ui.toast({ type: 'ok', title: 'Đã lưu khung nhìn', text: name });
      });
    });

    U.qs('#quickXlsx', scope).addEventListener('click', () => {
      IA.exporter.downloadXlsx(IA.exporter.datasets(st.users), 'immortal-academy');
      IA.audio.cue('complete');
      ui.toast({ type: 'ok', title: 'Đã xuất Excel', text: st.users.length + ' hồ sơ · 3 bảng dữ liệu.' });
    });
    U.qsa('[data-csv]', scope).forEach(b => b.addEventListener('click', () => {
      const ds = IA.exporter.datasets(st.users).find(s => s.key === b.dataset.csv);
      IA.exporter.downloadCsv(ds, 'immortal-academy');
      IA.audio.cue('complete');
      ui.toast({ type: 'ok', title: 'Đã xuất CSV', text: ds.name + ' · ' + (ds.rows.length - 1) + ' dòng.' });
    }));
    U.qs('#expXlsx', scope).addEventListener('click', () => U.qs('#quickXlsx', scope).click());
    U.qs('#gsConfig', scope).addEventListener('click', sheetsModal);
    U.qs('#sbConfig', scope).addEventListener('click', () => U.qs('#modeChip').click());
    const push = U.qs('#gsPush', scope);
    if (push) push.addEventListener('click', async () => {
      ui.setLoading(push, true, 'Đang đẩy…');
      try {
        await IA.exporter.pushToSheets(IA.exporter.datasets(st.users));
        ui.toast({ type: 'ok', title: 'Đã đẩy sang Google Sheets', text: 'Ba bảng báo cáo đã được ghi đè trong Sheet của ngươi.' });
      } catch (e) {
        ui.toast({ type: 'err', title: 'Không đẩy được', text: e.message, timeout: 8000 });
      } finally { ui.setLoading(push, false); }
    });

    await reload(true);
    renderTable();
  }

  IA.views = IA.views || {};
  IA.views.admin = { render, sheetsModal };
})();