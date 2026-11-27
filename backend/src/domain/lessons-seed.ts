import { ATTT_COURSE } from './attt-course';
import { OOP_COURSE } from './oop-course';

export interface LessonSeed {
  slug: string;
  han: string;
  title: string;
  category: string;
  minutes: number;
  exp: number;
  tier: number;
  description: string;
  content?: string;
}

export interface CourseSeed {
  title: string;
  description: string;
  status: 'draft' | 'published' | 'archived';
  lessons: readonly LessonSeed[];
}

export const DEFAULT_COURSE = {
  title: 'Nhập Môn Lập Trình Web',
  description: 'Từ phù lục HTML đến hộ thân cương bảo mật: con đường mười bốn bộ công pháp cho tu sĩ mới nhập môn.',
  status: 'published'
} as const;

export const LESSON_SEEDS: readonly LessonSeed[] = [
  { slug: 'l01', han: '符', title: 'Phù lục căn bản — cấu trúc thẻ HTML', category: 'HTML', minutes: 25, exp: 180, tier: 1, description: 'Học cách dựng bộ khung một trang: thẻ, thuộc tính, thứ bậc nội dung.' },
  { slug: 'l02', han: '文', title: 'Văn tự chi đạo — tiêu đề, đoạn, danh sách', category: 'HTML', minutes: 20, exp: 150, tier: 1, description: 'Chữ nghĩa có trật tự thì người đọc mới không lạc trong sương mù.' },
  { slug: 'l03', han: '鏈', title: 'Liên kết trận — thẻ a và đường dẫn', category: 'HTML', minutes: 18, exp: 140, tier: 1, description: 'Nối các động phủ với nhau bằng đường dẫn tuyệt đối và tương đối.' },
  { slug: 'l04', han: '影', title: 'Ảnh tượng thuật — img, alt và tối ưu', category: 'HTML', minutes: 22, exp: 170, tier: 2, description: 'Hình ảnh phải có lời mô tả, nếu không người khiếm thị sẽ lạc lối.' },
  { slug: 'l05', han: '表', title: 'Biểu trận — form, input và label', category: 'HTML', minutes: 30, exp: 230, tier: 2, description: 'Cửa ngõ thu nhận tâm niệm của người dùng. Chính là thứ ngươi vừa đi qua.' },
  { slug: 'l06', han: '色', title: 'Sắc tướng quyết — màu, nền và biến CSS', category: 'CSS', minutes: 28, exp: 220, tier: 2, description: 'Dựng hệ sắc riêng cho môn phái, đừng vay màu của kẻ khác.' },
  { slug: 'l07', han: '佈', title: 'Bố cục trận — Flexbox và Grid', category: 'CSS', minutes: 35, exp: 280, tier: 3, description: 'Xếp đặt điện đường sao cho vững ở mọi khổ màn hình.' },
  { slug: 'l08', han: '動', title: 'Khinh thân thuật — transition và keyframes', category: 'CSS', minutes: 30, exp: 260, tier: 3, description: 'Chuyển động phải có lý do: dẫn mắt, báo trạng thái, thưởng cho hành động.' },
  { slug: 'l09', han: '靈', title: 'Linh thức — biến, hàm và điều kiện JS', category: 'JS', minutes: 40, exp: 320, tier: 4, description: 'Thổi sinh khí vào trang tĩnh: trang bắt đầu biết suy nghĩ.' },
  { slug: 'l10', han: '感', title: 'Cảm ứng thuật — DOM và sự kiện', category: 'JS', minutes: 38, exp: 310, tier: 4, description: 'Trang lắng nghe ngón tay người dùng và đáp lại tức khắc.' },
  { slug: 'l11', han: '儲', title: 'Tàng bảo các — localStorage và trạng thái', category: 'JS', minutes: 32, exp: 290, tier: 5, description: 'Ghi nhớ tâm niệm giữa các lần bế quan, không để công phu trôi mất.' },
  { slug: 'l12', han: '通', title: 'Thông thiên thuật — fetch và bất đồng bộ', category: 'JS', minutes: 45, exp: 380, tier: 5, description: 'Gọi linh tín vượt ngàn dặm tới máy chủ và chờ hồi âm.' },
  { slug: 'l13', han: '盾', title: 'Hộ thân cương — xác thực và bảo mật', category: 'Bảo mật', minutes: 42, exp: 400, tier: 6, description: 'Không bao giờ lưu mật khẩu thô, không bao giờ lộ khoá bí mật ra tiền sảnh.' },
  { slug: 'l14', han: '陣', title: 'Đại trận đồ — xác thực phía máy chủ và phân quyền', category: 'Bảo mật', minutes: 48, exp: 450, tier: 6, description: 'Mỗi tu sĩ chỉ được mở động phủ của chính mình. Máy chủ giữ điều đó.' }
];

export const COURSE_SEEDS: readonly CourseSeed[] = [
  { ...DEFAULT_COURSE, lessons: LESSON_SEEDS },
  ATTT_COURSE,
  OOP_COURSE
];

export { ATTT_COURSE, OOP_COURSE };
