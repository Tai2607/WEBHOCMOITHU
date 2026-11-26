# Báo cáo kiểm thử — IMMORTAL ACADEMY

Ngày: 2026-11-23 · Môi trường: Windows 10 (10.0.22000), Node v26.13.0, PostgreSQL 16 (Docker), Chromium (Qoder in-app browser).

## Kết quả tổng hợp

| Hạng mục | Kết quả |
|---|---|
| Backend tự động (`npx vitest run`) | **122 / 122 đạt** (7 tệp) trên PostgreSQL thật, role `ia_app` hạn chế |
| Typecheck (`tsc --noEmit`) | đạt |
| Kiểm thử HTTP thật (`scripts/e2e-http.mjs`) | **27 / 27 đạt** (lượt chạy đầu với giới hạn nới rộng) |
| Kiểm thử giao diện bằng trình duyệt | các luồng chính đạt (ghi ở dưới) |
| Build production backend | `tsc` đạt; khởi động `node dist/server.js` phục vụ đúng |
| Build production frontend | `VITE_API_BASE_URL=… npm run build` đạt; thiếu biến thì từ chối build |

## Đối chiếu 22 tiêu chí nghiệm thu

| # | Tiêu chí | Kết quả | Bằng chứng |
|---|---|---|---|
| 1 | Đăng ký tài khoản mới | ĐẠT | test `registration`; ghi danh qua UI thật → chuyển tới dashboard |
| 2 | Từ chối email trùng | ĐẠT | test gồm biến thể khác hoa/thường; HTTP e2e 409 |
| 3 | Từ chối đạo hiệu trùng | ĐẠT | test + e2e 409 (không phân biệt hoa/thường) |
| 4 | Từ chối email sai định dạng | ĐẠT | test `validation_error` |
| 5 | Từ chối mật ẩn yếu | ĐẠT | test + chính sách khớp frontend |
| 6 | Từ chối xác nhận mật ẩn lệch | ĐẠT | test + UI |
| 7 | Từ chối khi chưa đồng ý học quy | ĐẠT | test + UI hiện "Cần chấp thuận học quy…" |
| 8 | Băm mật ẩn đúng | ĐẠT | DB lưu `$argon2id$v=19$…`; kiểm tra không lộ hash trong phản hồi |
| 9 | Lưu user + profile trong PostgreSQL | ĐẠT | test transaction; truy vấn SQL xác nhận 1 user + 1 profile + cultivation |
| 10 | Gán vai trò Student mặc định | ĐẠT | test + UI |
| 11 | Đăng nhập bằng email | ĐẠT | test, e2e, UI (khôi phục phiên sau đăng nhập) |
| 12 | Đăng nhập bằng đạo hiệu | ĐẠT | test, e2e, UI |
| 13 | Từ chối thông tin sai | ĐẠT | lỗi đồng nhất cho sai mật ẩn và user không tồn tại (chống dò tài khoản) |
| 14 | Khôi phục phiên sau khi tải lại | ĐẠT | tải lại trang qua trình duyệt: vẫn đăng nhập, tu vi/bài học còn nguyên |
| 15 | Đăng xuất | ĐẠT | UI + test: phiên bị xoá phía máy chủ, tải lại bị đẩy về login |
| 16 | Chặn API bảo vệ khi chưa đăng nhập | ĐẠT | test liệt kê mọi route; e2e 401 |
| 17 | Chặn student vào API quản trị | ĐẠT | test vòng qua mọi route `/api/admin/*` → 403; thử qua UI `#/admin` bị đưa về login |
| 18 | Chặn student tự đổi vai trò | ĐẠT | Zod strict từ chối `role`; admin API 403; UI không có đường |
| 19 | Lưu tiến trình học | ĐẠT | test (idempotent, thu hồi, khóa dòng khi chạy song song); UI đánh dấu l01 → +180 tu vi trong DB |
| 20 | Dữ liệu còn nguyên sau khi khởi động lại | ĐẠT | khởi động lại backend: user/session/tu vi/bài học vẫn còn; test "fresh app" |
| 21 | Kết nối frontend ↔ backend | ĐẠT | trình duyệt: thống kê, đăng nhập, dashboard, admin, hồi phục mật ẩn đều qua REST API |
| 22 | Truy cập công khai qua HTTPS | **CHƯA KIỂM THỬ** | DB production đã kết nối thật, nhưng backend/frontend chưa được triển khai ra Internet nên chưa có URL HTTPS công khai |

Các kiểm tra bổ sung ngoài danh sách: CSRF (thiếu/sai header → 403), Origin lạ → 403, CORS chỉ trả origin trong danh sách, rate limit 429, body > 32 KB → 413, JSON hỏng → 400, SQL injection trong tìm kiếm không ảnh hưởng DB, CSV chống công thức Excel, token reset dùng một lần và hết hạn, chỉ một trong hai lượt reset đồng thời thắng, khóa tài khoản bị phong ấn, tranh chấp hai quản trị cùng bị giáng chức không để lại 0 admin, khởi động với DB sai mật ẩn thoát mã 1 và không lộ bí mật.

### Kiểm thử giao diện (trình duyệt thật)

- Trang đăng nhập/ghi danh hiển thị đúng nhận diện cũ; chip "Máy chủ · PostgreSQL"; không còn nút Google hay tài khoản demo.
- Ghi danh: kiểm tra điều khoản phía client, lỗi máy chủ hiển thị theo trường, thành công vào dashboard.
- Dashboard: cảnh giới, tu vi, nhật ký, 14 bài giảng lấy từ API; đánh dấu bài → tu vi cập nhật; tải lại → khôi phục phiên.
- Đăng xuất → về login kèm thông báo; truy cập `#/admin` khi chưa đăng nhập → login.
- Trưởng lão: mở Tàng Kinh Các, bảng 4 tài khoản thật, đổi vai trò (có nhật ký kiểm toán), phong ấn/giải phong ấn (DB xác nhận), xuất XLSX thật 15 KB.
- Hồi phục mật ẩn: liên kết trong thư mở thẳng bước 3, token bị xoá khỏi URL, mật ẩn cũ bị từ chối, mật ẩn mới đăng nhập được, token đã dùng.
- Đổi mật ẩn trong hồ sơ: yêu cầu mật ẩn hiện tại, mật ẩn cũ bị từ chối sau khi đổi.
- Máy chủ tắt: chip "Máy chủ ngoại tuyến", đẩy về login, không giả lập đăng nhập; bật lại và bấm chip → báo "Máy chủ và cơ sở dữ liệu đều ổn".

## Lượt chạy trên PostgreSQL production (postgres.taikon.id.vn)

Ngày 2026-11-23, sau khi nhận thông tin đăng nhập:

- Kết nối PostgreSQL 17.12; **SSL bị từ chối** bởi máy chủ (không hỗ trợ TLS).
- Tạo database riêng `immortal_academy` (không sửa `taikon`), role app hạn chế `ia_app`, chạy migration + seed.
- `GET /api/health` → `{status:"ok",db:"up"}`.
- `scripts/e2e-http.mjs` trên DB thật: **21/21 đạt**.
- Ghi danh qua giao diện (`mac_vu_remote`) → xem bài l01 + 25 phút bế quan → SQL xác nhận exp 455, streak 1, 1 bài, hash Argon2id.
- Restart backend: đăng nhập lại vẫn còn 455 tu vi / 25 phút / l01; rate limit production `10;w=900` hoạt động.
- Toàn bộ **122/122** test chạy lại trên `postgres.taikon.id.vn` (database test tạm, đã xoá sau khi chạy).
- Quản trị production `huyen_thien` đăng nhập được; `/api/admin/statistics` trả total 3, admins 1.
- Sau đó chuyển quyền sở hữu DB sang role **ia_owner** (không superuser) và chạy lại **122/122** test trên DB production với role này; `database test` đã xoá sau khi chạy.
- Ảnh Docker production build thành công, container chạy uid 10001 (non-root), kết nối DB thật, `/api/health` ok.

## Cấu hình còn thiếu (cần cung cấp để hoàn tất #22)

1. ~~PostgreSQL production~~ — **đã xong**: database `immortal_academy`, role `ia_app`. Còn lại: **bật TLS** cho PostgreSQL (hiện không hỗ trợ SSL) nếu backend chạy ngoài LAN.
2. **SMTP**: `SMTP_HOST/PORT/USER/PASSWORD/FROM` để gửi thư hồi phục thật (hiện dev ghi liên kết ra console).
3. **Hosting + domain**: chọn nơi đặt backend (Render/Railway/VPS) và frontend tĩnh, cấu hình `CORS_ORIGINS`, `FRONTEND_URL`, `CSRF_SECRET`, HTTPS, `TRUST_PROXY`, `COOKIE_SAMESITE` (nếu khác domain).
4. **Khôi phục backup** và chính sách sao lưu do nhà cung cấp DB đặt.

## Hạn chế đã biết (không tuyên bố hoàn thành)

- Chưa triển khai công khai; tiêu chí 22 chưa có bằng chứng.
- **DNS công khai của DB không tồn tại**: `postgres.taikon.id.vn` trả NXDOMAIN khi hỏi resolver công cộng (1.1.1.1) trong khi máy nội bộ phân giải `10.0.0.14`. Render không thể kết nối cho tới khi có bản ghi công khai + NAT/firewall.
- PostgreSQL production không hỗ trợ SSL: dữ liệu/đăng nhập đi không mã hoá trong LAN; cần bật TLS hoặc tunnel trước khi đặt backend ngoài LAN.
- `NODE_ENV` trong `.env.remote` hiện là `development` (cookie chưa `Secure`, HSTS chưa bật cứng); phải đổi thành `production` khi triển khai HTTPS.
- Frontend giữ nguyên HTML/CSS/JS (quyết định đã thống nhất) thay vì React/Vite/TypeScript; vẫn có bước build tĩnh và biến `VITE_API_BASE_URL`.
- Xác thực email: cột `email_verified` tồn tại, đăng ký mặc định `false`, nhưng đăng nhập không bị chặn — chưa có luồng gửi/xác nhận email.
- Rate limit lưu trong bộ nhớ: đúng cho một instance; chạy nhiều instance cần store dùng chung (Redis).
- Nội dung bài giảng là mô tả seed; API quản trị bài học đã có nhưng chưa có trình soạn nội dung phong phú.
- Google OAuth đã bị loại bỏ cùng Supabase (không còn nhà cung cấp OAuth).
- Ảnh đại diện chỉ nhận URL `https://`, chưa có upload tệp.
