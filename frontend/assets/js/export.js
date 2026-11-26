/* Xuất dữ liệu quản trị: CSV, XLSX thật (tự dựng gói ZIP, không cần thư viện ngoài),
   và Google Sheets qua Apps Script Web App (tuỳ chọn, không phải cơ sở dữ liệu xác thực). */
(function () {
  const U = IA.u, D = IA.domain;
  const SHEETS_KEY = 'ia.sheets.webhook.v1';

  const CRC_TABLE = (() => {
    const t = new Uint32Array(256);
    for (let n = 0; n < 256; n++) {
      let c = n;
      for (let k = 0; k < 8; k++) c = (c & 1) ? (0xedb88320 ^ (c >>> 1)) : (c >>> 1);
      t[n] = c >>> 0;
    }
    return t;
  })();

  function crc32(bytes) {
    let c = 0xffffffff;
    for (let i = 0; i < bytes.length; i++) c = CRC_TABLE[(c ^ bytes[i]) & 0xff] ^ (c >>> 8);
    return (c ^ 0xffffffff) >>> 0;
  }

  function zip(files) {
    const enc = new TextEncoder();
    const parts = [], central = [];
    let offset = 0;
    const d = new Date();
    const dosDate = (((d.getFullYear() - 1980) << 9) | ((d.getMonth() + 1) << 5) | d.getDate()) & 0xffff;
    const dosTime = ((d.getHours() << 11) | (d.getMinutes() << 5) | (d.getSeconds() >> 1)) & 0xffff;

    files.forEach(f => {
      const name = enc.encode(f.name);
      const data = typeof f.data === 'string' ? enc.encode(f.data) : f.data;
      const crc = crc32(data);
      const local = new Uint8Array(30 + name.length);
      const dv = new DataView(local.buffer);
      dv.setUint32(0, 0x04034b50, true); dv.setUint16(4, 20, true); dv.setUint16(6, 0x0800, true);
      dv.setUint16(8, 0, true); dv.setUint16(10, dosTime, true); dv.setUint16(12, dosDate, true);
      dv.setUint32(14, crc, true); dv.setUint32(18, data.length, true); dv.setUint32(22, data.length, true);
      dv.setUint16(26, name.length, true); dv.setUint16(28, 0, true);
      local.set(name, 30);
      parts.push(local, data);

      const cen = new Uint8Array(46 + name.length);
      const cv = new DataView(cen.buffer);
      cv.setUint32(0, 0x02014b50, true); cv.setUint16(4, 20, true); cv.setUint16(6, 20, true);
      cv.setUint16(8, 0x0800, true); cv.setUint16(10, 0, true); cv.setUint16(12, dosTime, true);
      cv.setUint16(14, dosDate, true); cv.setUint32(16, crc, true);
      cv.setUint32(20, data.length, true); cv.setUint32(24, data.length, true);
      cv.setUint16(28, name.length, true); cv.setUint32(42, offset, true);
      cen.set(name, 46);
      central.push(cen);
      offset += local.length + data.length;
    });

    const centralSize = central.reduce((s, c) => s + c.length, 0);
    const end = new Uint8Array(22);
    const ev = new DataView(end.buffer);
    ev.setUint32(0, 0x06054b50, true);
    ev.setUint16(8, files.length, true); ev.setUint16(10, files.length, true);
    ev.setUint32(12, centralSize, true); ev.setUint32(16, offset, true);
    return new Blob(parts.concat(central, [end]), { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
  }

  const xmlEsc = (s) => String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;')
    .replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&apos;')
    .replace(/[\x00-\x08\x0b\x0c\x0e-\x1f]/g, '');

  function colName(i) {
    let s = '';
    i += 1;
    while (i > 0) { const m = (i - 1) % 26; s = String.fromCharCode(65 + m) + s; i = Math.floor((i - 1) / 26); }
    return s;
  }

  function sheetXml(rows) {
    const body = rows.map((row, r) => {
      const cells = row.map((v, c) => {
        const ref = colName(c) + (r + 1);
        const style = r === 0 ? ' s="1"' : '';
        if (typeof v === 'number' && isFinite(v)) return `<c r="${ref}"${style}><v>${v}</v></c>`;
        if (v == null || v === '') return `<c r="${ref}"${style}/>`;
        return `<c r="${ref}"${style} t="inlineStr"><is><t xml:space="preserve">${xmlEsc(v)}</t></is></c>`;
      }).join('');
      return `<row r="${r + 1}">${cells}</row>`;
    }).join('');
    const width = rows[0] ? rows[0].length : 1;
    let cols = '<cols>';
    for (let i = 0; i < width; i++) {
      let max = 10;
      for (let r = 0; r < Math.min(rows.length, 200); r++) {
        const v = rows[r][i];
        max = Math.max(max, String(v == null ? '' : v).length);
      }
      cols += `<col min="${i + 1}" max="${i + 1}" width="${Math.min(52, max + 3)}" customWidth="1"/>`;
    }
    cols += '</cols>';
    return `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><sheetViews><sheetView workbookViewId="0"><pane ySplit="1" topLeftCell="A2" activePane="bottomLeft" state="frozen"/></sheetView></sheetViews>${cols}<sheetData>${body}</sheetData></worksheet>`;
  }

  const STYLES = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><styleSheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><fonts count="2"><font><sz val="11"/><name val="Calibri"/></font><font><b/><sz val="11"/><color rgb="FF20140A"/><name val="Calibri"/></font></fonts><fills count="3"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill><fill><patternFill patternType="solid"><fgColor rgb="FFF2C14E"/><bgColor indexed="64"/></patternFill></fill></fills><borders count="1"><border><left/><right/><top/><bottom/><diagonal/></border></borders><cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs><cellXfs count="2"><xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0"/><xf numFmtId="0" fontId="1" fillId="2" borderId="0" xfId="0" applyFont="1" applyFill="1"/></cellXfs><cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles></styleSheet>';

  function xlsx(sheets) {
    const clean = sheets.map((s, i) => ({
      name: String(s.name || ('Sheet' + (i + 1))).replace(/[\\\/\?\*\[\]:]/g, '-').slice(0, 31),
      rows: s.rows
    }));
    const files = [];
    let overrides = '';
    let sheetTags = '';
    let rels = '';
    clean.forEach((s, i) => {
      const n = i + 1;
      files.push({ name: `xl/worksheets/sheet${n}.xml`, data: sheetXml(s.rows) });
      overrides += `<Override PartName="/xl/worksheets/sheet${n}.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>`;
      sheetTags += `<sheet name="${xmlEsc(s.name)}" sheetId="${n}" r:id="rId${n}"/>`;
      rels += `<Relationship Id="rId${n}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet${n}.xml"/>`;
    });
    const styleRid = 'rId' + (clean.length + 1);
    rels += `<Relationship Id="${styleRid}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/>`;
    files.unshift(
      { name: '[Content_Types].xml', data: `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/>${overrides}</Types>` },
      { name: '_rels/.rels', data: '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/></Relationships>' },
      { name: 'xl/workbook.xml', data: `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><sheets>${sheetTags}</sheets></workbook>` },
      { name: 'xl/_rels/workbook.xml.rels', data: `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">${rels}</Relationships>` },
      { name: 'xl/styles.xml', data: STYLES }
    );
    return zip(files);
  }

  function csv(rows) {
    const line = (row) => row.map(v => {
      const s = v == null ? '' : String(v);
      return /[",\n\r;]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s;
    }).join(',');
    return new Blob(['﻿' + rows.map(line).join('\r\n')], { type: 'text/csv;charset=utf-8' });
  }

  /* ── BỘ DỮ LIỆU ── */
  function datasets(profiles) {
    const list = profiles || [];
    const users = [['user_id', 'full_name', 'username', 'email', 'role', 'status', 'created_at', 'last_sign_in_at', 'avatar_url']];
    const learning = [['user_id', 'username', 'full_name', 'total_study_minutes', 'total_study_hours', 'learning_streak', 'last_study_date', 'lessons_completed', 'active_days_28']];
    const cultivation = [['user_id', 'username', 'realm_id', 'realm_name', 'realm_han', 'current_exp', 'next_realm', 'exp_to_next', 'realm_progress_pct']];

    list.forEach(p => {
      users.push([p.user_id, p.full_name, p.username, p.email, p.role, p.status || 'active', p.created_at, p.last_sign_in_at || '', p.avatar_url || '']);
      const log = p.study_log || {};
      const cutoff = Date.now() - 28 * 86400000;
      const activeDays = Object.keys(log).filter(k => new Date(k).getTime() >= cutoff && log[k] > 0).length;
      const mins = Number(p.total_study_time) || 0;
      learning.push([p.user_id, p.username, p.full_name, mins, +(mins / 60).toFixed(2), Number(p.learning_streak) || 0,
        p.last_study_date || '', (p.lessons || []).length, activeDays]);
      const pr = D.progress(Number(p.current_exp) || 0);
      cultivation.push([p.user_id, p.username, Number(p.current_realm) || 1, D.realmName(p.current_realm), D.realmById(p.current_realm).han,
        Number(p.current_exp) || 0, pr.nxt ? pr.nxt.name : '—', pr.remain, +pr.pct.toFixed(1)]);
    });

    return [
      { name: 'Tài khoản tu sĩ', key: 'users', rows: users },
      { name: 'Thống kê học tập', key: 'learning', rows: learning },
      { name: 'Tiến trình tu luyện', key: 'cultivation', rows: cultivation }
    ];
  }

  const APPS_SCRIPT = `/** IMMORTAL ACADEMY · cầu nối Google Sheets (chỉ dùng cho báo cáo quản trị)
 *  1. Tạo một Google Sheet trống → Tiện ích mở rộng → Apps Script.
 *  2. Dán toàn bộ tệp này, đổi SECRET bên dưới cho khớp với ô "Mã bí mật" trong trang quản trị.
 *  3. Triển khai → Ứng dụng web → Thực thi: Tôi · Ai có quyền truy cập: Mọi người.
 *  4. Chép URL /exec vào trang quản trị của học viện.
 *  Mật khẩu KHÔNG BAO GIỜ đi qua cầu nối này. */
var SECRET = 'doi-ma-nay';

function doPost(e) {
  try {
    var body = JSON.parse(e.postData.contents);
    if (body.secret !== SECRET) throw new Error('Sai mã bí mật');
    var ss = SpreadsheetApp.getActiveSpreadsheet();
    (body.sheets || []).forEach(function (s) {
      var sh = ss.getSheetByName(s.name) || ss.insertSheet(s.name);
      sh.clearContents();
      if (s.rows && s.rows.length) {
        sh.getRange(1, 1, s.rows.length, s.rows[0].length).setValues(s.rows);
        sh.getRange(1, 1, 1, s.rows[0].length).setFontWeight('bold').setBackground('#f2c14e');
        sh.setFrozenRows(1);
      }
    });
    return ContentService.createTextOutput(JSON.stringify({ ok: true, at: new Date().toISOString() }))
      .setMimeType(ContentService.MimeType.JSON);
  } catch (err) {
    return ContentService.createTextOutput(JSON.stringify({ ok: false, error: String(err) }))
      .setMimeType(ContentService.MimeType.JSON);
  }
}`;

  const sheetsCfg = {
    get() { return U.store.get(SHEETS_KEY, { url: '', secret: '' }) || { url: '', secret: '' }; },
    set(url, secret) {
      const u = String(url || '').trim();
      if (u && !/^https:\/\/script\.google\.com\/.+\/exec$/i.test(u)) throw new Error('URL phải là địa chỉ /exec của Apps Script Web App.');
      U.store.set(SHEETS_KEY, { url: u, secret: String(secret || '').trim() });
      return sheetsCfg.get();
    },
    clear() { U.store.del(SHEETS_KEY); },
    get configured() { return !!sheetsCfg.get().url; }
  };

  async function pushToSheets(sheets) {
    const cfg = sheetsCfg.get();
    if (!cfg.url) throw new Error('Chưa cấu hình cầu nối Google Sheets.');
    const payload = { secret: cfg.secret, sheets: sheets.map(s => ({ name: s.name, rows: s.rows })), source: 'immortal-academy', at: new Date().toISOString() };
    const res = await fetch(cfg.url, {
      method: 'POST',
      headers: { 'Content-Type': 'text/plain;charset=utf-8' },
      body: JSON.stringify(payload),
      redirect: 'follow'
    });
    const text = await res.text();
    let json = null;
    try { json = JSON.parse(text); } catch (e) { /* Apps Script trả HTML khi chưa triển khai đúng */ }
    if (!res.ok) throw new Error('Máy chủ Google trả về mã ' + res.status);
    if (json && json.ok === false) throw new Error(json.error || 'Apps Script từ chối dữ liệu.');
    if (!json) throw new Error('Phản hồi không phải JSON — hãy kiểm tra lại quyền triển khai "Mọi người".');
    return json;
  }

  IA.exporter = {
    datasets, csv, xlsx, zip, sheetsCfg, pushToSheets, APPS_SCRIPT,
    stamp() {
      const d = new Date();
      return `${d.getFullYear()}${String(d.getMonth() + 1).padStart(2, '0')}${String(d.getDate()).padStart(2, '0')}-${String(d.getHours()).padStart(2, '0')}${String(d.getMinutes()).padStart(2, '0')}`;
    },
    downloadCsv(sheet, base) { U.download(`${base || 'immortal-academy'}-${sheet.key}-${IA.exporter.stamp()}.csv`, csv(sheet.rows)); },
    downloadXlsx(sheets, base) { U.download(`${base || 'immortal-academy'}-${IA.exporter.stamp()}.xlsx`, xlsx(sheets)); }
  };
})();