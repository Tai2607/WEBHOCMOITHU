export interface Realm {
  id: number;
  slug: string;
  name: string;
  han: string;
  min: number;
  color: string;
  desc: string;
}

export const REALMS: readonly Realm[] = [
  { id: 1, slug: 'luyen-khi', name: 'Luyện Khí', han: '煉氣', min: 0, color: '#60a5fa', desc: 'Dẫn linh khí nhập thể, khai mở kinh mạch. Mỗi dòng chữ hiểu ra là một tia khí đầu tiên.' },
  { id: 2, slug: 'truc-co', name: 'Trúc Cơ', han: '築基', min: 1200, color: '#22d3ee', desc: 'Đặt nền móng đạo cơ. Kiến thức căn bản đã vững, không còn lung lay trước gió.' },
  { id: 3, slug: 'kim-dan', name: 'Kim Đan', han: '金丹', min: 3600, color: '#34f5c5', desc: 'Ngưng tụ kim đan trong đan điền. Sở học đã kết tinh thành hình, có thể tự luyện tiếp.' },
  { id: 4, slug: 'nguyen-anh', name: 'Nguyên Anh', han: '元嬰', min: 8000, color: '#a3e635', desc: 'Nguyên anh xuất khiếu. Ngươi bắt đầu tự đặt câu hỏi và tự tìm lời giải.' },
  { id: 5, slug: 'hoa-than', name: 'Hóa Thần', han: '化神', min: 16000, color: '#f2c14e', desc: 'Thần thức bao phủ một phương. Có thể truyền thụ lại cho người khác.' },
  { id: 6, slug: 'luyen-hu', name: 'Luyện Hư', han: '煉虛', min: 30000, color: '#ff9f1c', desc: 'Luyện hư không thành thực tướng. Từ kiến thức rời rạc dựng nên hệ thống riêng.' },
  { id: 7, slug: 'hop-the', name: 'Hợp Thể', han: '合體', min: 55000, color: '#ff7a6b', desc: 'Thân hợp với đạo. Mọi môn công pháp dung thông, không còn phân biệt.' },
  { id: 8, slug: 'dai-thua', name: 'Đại Thừa', han: '大乘', min: 95000, color: '#ff4fd8', desc: 'Đại thừa pháp lực viên mãn. Đủ sức gánh vác một phương học viện.' },
  { id: 9, slug: 'do-kiep', name: 'Độ Kiếp', han: '渡劫', min: 160000, color: '#b98cff', desc: 'Cửu thiên thần lôi giáng xuống. Vượt qua thì thoát phàm, không qua thì tan thành tro bụi.' },
  { id: 10, slug: 'chan-tien', name: 'Chân Tiên', han: '真仙', min: 260000, color: '#ffe08a', desc: 'Siêu thoát phàm trần, danh khắc Tiên Bảng. Con đường phía trước là vô tận.' }
];

export function realmForExp(exp: number): Realm {
  const e = Math.max(0, Number(exp) || 0);
  let found = REALMS[0];
  for (const r of REALMS) if (e >= r.min) found = r;
  return found;
}

export const realmBySlug = (slug: string): Realm => REALMS.find((r) => r.slug === slug) ?? REALMS[0];
export const realmById = (id: number): Realm => REALMS[Math.min(REALMS.length, Math.max(1, id)) - 1];

export const expForStudy = (minutes: number): number => Math.round(Math.max(0, minutes) * 11);
