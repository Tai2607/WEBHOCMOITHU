/* Cảnh giới · công pháp · cổ ngữ */
(function () {
  const REALMS = [
    { id: 1, name: 'Luyện Khí', han: '煉氣', min: 0, color: '#60a5fa', desc: 'Dẫn linh khí nhập thể, khai mở kinh mạch. Mỗi dòng chữ hiểu ra là một tia khí đầu tiên.' },
    { id: 2, name: 'Trúc Cơ', han: '築基', min: 1200, color: '#22d3ee', desc: 'Đặt nền móng đạo cơ. Kiến thức căn bản đã vững, không còn lung lay trước gió.' },
    { id: 3, name: 'Kim Đan', han: '金丹', min: 3600, color: '#34f5c5', desc: 'Ngưng tụ kim đan trong đan điền. Sở học đã kết tinh thành hình, có thể tự luyện tiếp.' },
    { id: 4, name: 'Nguyên Anh', han: '元嬰', min: 8000, color: '#a3e635', desc: 'Nguyên anh xuất khiếu. Ngươi bắt đầu tự đặt câu hỏi và tự tìm lời giải.' },
    { id: 5, name: 'Hóa Thần', han: '化神', min: 16000, color: '#f2c14e', desc: 'Thần thức bao phủ một phương. Có thể truyền thụ lại cho người khác.' },
    { id: 6, name: 'Luyện Hư', han: '煉虛', min: 30000, color: '#ff9f1c', desc: 'Luyện hư không thành thực tướng. Từ kiến thức rời rạc dựng nên hệ thống riêng.' },
    { id: 7, name: 'Hợp Thể', han: '合體', min: 55000, color: '#ff7a6b', desc: 'Thân hợp với đạo. Mọi môn công pháp dung thông, không còn phân biệt.' },
    { id: 8, name: 'Đại Thừa', han: '大乘', min: 95000, color: '#ff4fd8', desc: 'Đại thừa pháp lực viên mãn. Đủ sức gánh vác một phương học viện.' },
    { id: 9, name: 'Độ Kiếp', han: '渡劫', min: 160000, color: '#b98cff', desc: 'Cửu thiên thần lôi giáng xuống. Vượt qua thì thoát phàm, không qua thì tan thành tro bụi.' },
    { id: 10, name: 'Chân Tiên', han: '真仙', min: 260000, color: '#ffe08a', desc: 'Siêu thoát phàm trần, danh khắc Tiên Bảng. Con đường phía trước là vô tận.' }
  ];

  const COURSES = [
    { id: 'default-web', title: 'Nhập Môn Lập Trình Web', description: 'Từ phù lục HTML đến hộ thân cương bảo mật: con đường mười bốn bộ công pháp cho tu sĩ mới nhập môn.', status: 'published', lesson_count: 14 }
  ];

  const LESSONS = [
    { id: 'l01', course_id: 'default-web', han: '符', title: 'Phù lục căn bản — cấu trúc thẻ HTML', cat: 'HTML', minutes: 25, exp: 180, tier: 1, desc: 'Học cách dựng bộ khung một trang: thẻ, thuộc tính, thứ bậc nội dung.' },
    { id: 'l02', course_id: 'default-web', han: '文', title: 'Văn tự chi đạo — tiêu đề, đoạn, danh sách', cat: 'HTML', minutes: 20, exp: 150, tier: 1, desc: 'Chữ nghĩa có trật tự thì người đọc mới không lạc trong sương mù.' },
    { id: 'l03', course_id: 'default-web', han: '鏈', title: 'Liên kết trận — thẻ a và đường dẫn', cat: 'HTML', minutes: 18, exp: 140, tier: 1, desc: 'Nối các động phủ với nhau bằng đường dẫn tuyệt đối và tương đối.' },
    { id: 'l04', course_id: 'default-web', han: '影', title: 'Ảnh tượng thuật — img, alt và tối ưu', cat: 'HTML', minutes: 22, exp: 170, tier: 2, desc: 'Hình ảnh phải có lời mô tả, nếu không người khiếm thị sẽ lạc lối.' },
    { id: 'l05', course_id: 'default-web', han: '表', title: 'Biểu trận — form, input và label', cat: 'HTML', minutes: 30, exp: 230, tier: 2, desc: 'Cửa ngõ thu nhận tâm niệm của người dùng. Chính là thứ ngươi vừa đi qua.' },
    { id: 'l06', course_id: 'default-web', han: '色', title: 'Sắc tướng quyết — màu, nền và biến CSS', cat: 'CSS', minutes: 28, exp: 220, tier: 2, desc: 'Dựng hệ sắc riêng cho môn phái, đừng vay màu của kẻ khác.' },
    { id: 'l07', course_id: 'default-web', han: '佈', title: 'Bố cục trận — Flexbox và Grid', cat: 'CSS', minutes: 35, exp: 280, tier: 3, desc: 'Xếp đặt điện đường sao cho vững ở mọi khổ màn hình.' },
    { id: 'l08', course_id: 'default-web', han: '動', title: 'Khinh thân thuật — transition và keyframes', cat: 'CSS', minutes: 30, exp: 260, tier: 3, desc: 'Chuyển động phải có lý do: dẫn mắt, báo trạng thái, thưởng cho hành động.' },
    { id: 'l09', course_id: 'default-web', han: '靈', title: 'Linh thức — biến, hàm và điều kiện JS', cat: 'JS', minutes: 40, exp: 320, tier: 4, desc: 'Thổi sinh khí vào trang tĩnh: trang bắt đầu biết suy nghĩ.' },
    { id: 'l10', course_id: 'default-web', han: '感', title: 'Cảm ứng thuật — DOM và sự kiện', cat: 'JS', minutes: 38, exp: 310, tier: 4, desc: 'Trang lắng nghe ngón tay người dùng và đáp lại tức khắc.' },
    { id: 'l11', course_id: 'default-web', han: '儲', title: 'Tàng bảo các — localStorage và trạng thái', cat: 'JS', minutes: 32, exp: 290, tier: 5, desc: 'Ghi nhớ tâm niệm giữa các lần bế quan, không để công phu trôi mất.' },
    { id: 'l12', course_id: 'default-web', han: '通', title: 'Thông thiên thuật — fetch và bất đồng bộ', cat: 'JS', minutes: 45, exp: 380, tier: 5, desc: 'Gọi linh tín vượt ngàn dặm tới máy chủ và chờ hồi âm.' },
    { id: 'l13', course_id: 'default-web', han: '盾', title: 'Hộ thân cương — xác thực và bảo mật', cat: 'Bảo mật', minutes: 42, exp: 400, tier: 6, desc: 'Không bao giờ lưu mật khẩu thô, không bao giờ lộ khoá bí mật ra tiền sảnh.' },
    { id: 'l14', course_id: 'default-web', han: '陣', title: 'Đại trận đồ — xác thực phía máy chủ và phân quyền', cat: 'Bảo mật', minutes: 48, exp: 450, tier: 6, desc: 'Mỗi tu sĩ chỉ được mở động phủ của chính mình. Máy chủ giữ điều đó.' }
  ];

  const QUOTES = [
    { t: 'Thiên hành kiện, quân tử dĩ tự cường bất tức.', c: 'Chu Dịch · Tượng truyện' },
    { t: 'Đạo khả đạo, phi thường đạo. Học khả học, phi thường học.', c: 'Đạo Đức Kinh · chương một' },
    { t: 'Bất tích khuê bộ, vô dĩ chí thiên lý.', c: 'Tuân Tử · Khuyến học' },
    { t: 'Ngọc bất trác, bất thành khí. Nhân bất học, bất tri nghĩa.', c: 'Lễ Ký · Học Ký' },
    { t: 'Tri chi giả bất như hảo chi giả, hảo chi giả bất như lạc chi giả.', c: 'Luận Ngữ · Ung Dã' },
    { t: 'Thiên lý chi hành, thủy vu túc hạ.', c: 'Đạo Đức Kinh · chương sáu mươi tư' }
  ];

  const CAT_COLOR = {
    HTML: '#ff7a6b',
    CSS: '#60a5fa',
    JS: '#f2c14e',
    'Bảo mật': '#34f5c5',
    'Chương 1 · Tổng quan': '#60a5fa',
    'Chương 2 · Mật mã đối xứng': '#f2c14e',
    'Chương 3 · Khoá công khai & Hash': '#b98cff',
    'Chương 4 · An ninh mạng': '#34f5c5',
    'Chương 5 · An ninh hệ thống': '#ff7a6b'
  };
  const CAT_PALETTE = ['#60a5fa', '#34f5c5', '#f2c14e', '#b98cff', '#ff7a6b', '#22d3ee', '#ff4fd8', '#a3e635'];

  const D = {
    REALMS, COURSES, LESSONS, QUOTES, CAT_COLOR,
    MAX_REALM: REALMS.length,

    catColor(cat) {
      if (!cat) return '#b98cff';
      if (CAT_COLOR[cat]) return CAT_COLOR[cat];
      const h = (IA.u && IA.u.hashStr) ? IA.u.hashStr(String(cat)) : cat.length;
      return CAT_PALETTE[h % CAT_PALETTE.length];
    },

    realmIndex(exp) {
      const e = Math.max(0, Number(exp) || 0);
      let i = 0;
      for (let k = 0; k < REALMS.length; k++) if (e >= REALMS[k].min) i = k;
      return i;
    },
    realmById(id) { return REALMS[clampIdx(Number(id) || 1)]; },
    realmName(id) { return D.realmById(id).name; },
    realmForExp(exp) { return REALMS[D.realmIndex(exp)]; },
    nextRealm(id) { const i = clampIdx(Number(id) || 1); return i + 1 < REALMS.length ? REALMS[i + 1] : null; },

    progress(exp) {
      const i = D.realmIndex(exp);
      const cur = REALMS[i], nxt = REALMS[i + 1];
      if (!nxt) return { index: i, cur, nxt: null, pct: 100, into: exp - cur.min, span: 0, remain: 0 };
      const span = nxt.min - cur.min;
      const into = Math.max(0, exp - cur.min);
      return { index: i, cur, nxt, pct: Math.min(100, (into / span) * 100), into, span, remain: Math.max(0, nxt.min - exp) };
    },

    expForStudy(minutes) { return Math.round(Math.max(0, minutes) * 11); },

    passwordScore(pw) {
      const s = String(pw || '');
      const checks = {
        len: s.length >= 8,
        case: /[a-z]/.test(s) && /[A-Z]/.test(s),
        num: /\d/.test(s),
        sym: /[^A-Za-z0-9]/.test(s),
        long: s.length >= 12
      };
      let score = 0;
      if (s.length >= 6) score++;
      if (checks.len) score++;
      if (checks.case) score++;
      if (checks.num) score++;
      if (checks.sym) score++;
      if (checks.long && score >= 4) score = 5;
      if (/(.)\1{3,}/.test(s) || /^(1234|abcd|password|matkhau|qwerty)/i.test(s)) score = Math.max(1, score - 2);
      const levels = [
        { n: 'Phàm thể', c: '#ff5470' },
        { n: 'Luyện khí', c: '#ff9f1c' },
        { n: 'Trúc cơ', c: '#f2c14e' },
        { n: 'Kim đan', c: '#a3e635' },
        { n: 'Nguyên anh', c: '#34f5c5' },
        { n: 'Hoá thần', c: '#ffe08a' }
      ];
      return { score, checks, level: levels[Math.min(5, score)], valid: checks.len && checks.case && checks.num && !(/(.)\1{3,}/.test(s) || /^(1234|abcd|password|matkhau|qwerty)/i.test(s)) };
    },

    /* chuỗi ngày học: cập nhật theo phiên bế quan */
    applyStreak(profile, minutes, dayKeys) {
      const today = IA.u.dayKey();
      const last = profile.last_study_date || null;
      let streak = Number(profile.learning_streak) || 0;
      if (!last) streak = 1;
      else {
        const gap = IA.u.daysBetween(last, today);
        if (gap === 0) streak = Math.max(1, streak);
        else if (gap === 1) streak = streak + 1;
        else streak = 1;
      }
      return { streak, today, minutes };
    }
  };

  function clampIdx(id) { return Math.min(REALMS.length - 1, Math.max(0, id - 1)); }

  IA.domain = D;
})();