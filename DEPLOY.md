# Triển khai công khai — Render (backend) + Qoder Sites (frontend)

Trạng thái hiện tại: backend + PostgreSQL đã chạy thật trong mạng nội bộ (DB `postgres.taikon.id.vn` → `10.0.0.14`). **Chưa có URL công khai.** Tài liệu này là các bước còn lại; tiêu chí #22 chỉ được đánh dấu đạt sau khi hoàn thành và kiểm thử lại.

> ⚠️ **Rủi ro đã xác nhận:** PostgreSQL production **không hỗ trợ TLS** và tên miền **chưa có bản ghi DNS công khai** (`postgres.taikon.id.vn` → NXDOMAIN khi hỏi DNS công cộng; máy này phân giải nội bộ về `10.0.0.14`). Render nằm ngoài mạng nội bộ nên **không thể kết nối** cho tới khi bạn mở DB ra Internet an toàn.

## 1. Mở PostgreSQL an toàn (bạn / quản trị mạng thực hiện)

Không đưa cổng 5432 ra Internet trần. Thứ tự bắt buộc:

1. **Chứng chỉ TLS** cho `postgres.taikon.id.vn` (Let's Encrypt hoặc CA nội bộ; đặt tên khớp chính xác để xác thực hostname):
   ```bash
   openssl req -new -x509 -days 365 -nodes \
     -subj "/CN=postgres.taikon.id.vn" \
     -addext "subjectAltName=DNS:postgres.taikon.id.vn" \
     -keyout server.key -out server.crt
   chmod 600 server.key && chown postgres:postgres server.key server.crt
   ```
2. **Bật TLS trong `postgresql.conf`:**
   ```
   ssl = on
   ssl_cert_file = '/etc/postgresql/server.crt'
   ssl_key_file  = '/etc/postgresql/server.key'
   listen_addresses = '*'
   ```
3. **Chỉ cho phép role hạn chế + TLS + IP của Render** trong `pg_hba.conf` (thay `<RENDER_IP_1>`…) — không mở `trust`, không cho `postgres` từ ngoài:
   ```
   hostssl immortal_academy ia_app    <RENDER_IP_1>/32 scram-sha-256
   hostssl immortal_academy ia_owner  <RENDER_IP_1>/32 scram-sha-256   # chỉ nếu chạy migrate từ Render
   host    all               all      0.0.0.0/0        reject
   ```
   Render cấp **Outbound IPs** cho service (Dashboard → Settings). Nếu gói của bạn không có, phương án an toàn hơn là VPN/tunnel hoặc dùng Postgres cloud có TLS — đừng mở `0.0.0.0/0`.
4. **DNS công khai**: thêm `A postgres.taikon.id.vn → <IP công khai>` (IP hiện tại của `taikon.id.vn` là `123.24.160.163` nếu bạn dùng chung) và chuyển tiếp cổng 5432 tới máy chủ DB, giới hạn nguồn theo IP Render ở firewall.
5. **Sao lưu trước khi mở cổng** (`pg_dump`), và bật backup định kỳ.
6. Kiểm tra từ ngoài mạng (máy khác/4G):
   ```bash
   openssl s_client -connect postgres.taikon.id.vn:5432 -starttls postgres -servername postgres.taikon.id.vn
   ```

Sau đó trên Render đặt `DB_SSL=verify-full` + `DB_SSL_CA` = nội dung `ca.crt` (Render Secret File, ví dụ mount tại `/etc/secrets/ca.crt`). Nếu chỉ dùng `DB_SSL=require`, kênh được mã hoá nhưng **không xác thực chứng chỉ** — chỉ chấp nhận tạm thời.

## 2. Đưa mã nguồn lên GitHub (bạn thực hiện)

Bản sao này chưa phải git repo. `.gitignore` đã chặn `.env*`, `.env.remote`, `.env.migrate`, `.admin-credentials.txt`, `node_modules`, `dist`, log.

```bash
cd C:/Users/PC/Documents/Qoder/2026-11-23/4aa0151c
git init
git add .
git status                 # xác nhận KHÔNG có .env* / credentials
git -c user.name="Your Name" -c user.email="you@example.com" commit -m "IMMORTAL ACADEMY: Node/Express/Prisma backend + PostgreSQL integration"
# tạo repo RIÊNG TƯ trên GitHub rồi:
git remote add origin https://github.com/<you>/immortal-academy.git
git push -u origin main
```

Không commit `backend/.env.remote`, `backend/.env.migrate`, `backend/.admin-credentials.txt`.

## 3. Render (backend)

1. New → **Blueprint** → chọn repo vừa push (Render đọc `backend/render.yaml`; nếu repo gốc chứa `backend/`, đặt *Root Directory* = `backend`).
2. Điền các biến `sync: false`:
   | Biến | Giá trị |
   |---|---|
   | `DATABASE_URL` | URL role **ia_app** (lấy từ `backend/.env.remote`) |
   | `DIRECT_URL` | URL role **ia_owner** (lấy từ `backend/.env.migrate`) — chỉ dùng cho migration |
   | `DB_SSL_CA` | nội dung CA (Secret File) khớp `postgres.taikon.id.vn` |
   | `FRONTEND_URL` | `https://<site>.qoder.site` (điền sau bước 4) |
   | `CORS_ORIGINS` | cùng domain frontend |
   | `SMTP_HOST` / `SMTP_PORT` / `SMTP_USER` / `SMTP_PASSWORD` / `SMTP_FROM` | Gmail: `smtp.gmail.com`, `587`, Gmail + App Password 16 ký tự, `Học Viện Bất Tử <gmail>` |
3. `NODE_ENV=production` (đã đặt trong blueprint), `COOKIE_SAMESITE=none` (frontend khác domain), `TRUST_PROXY=1`.
4. Deploy. Nếu gói không hỗ trợ `preDeployCommand`, chạy migration từ máy trong LAN trước khi deploy:
   ```bash
   cd backend && ENV_FILE=.env.migrate npm run db:migrate
   ```
5. Kiểm tra: `https://<api>.onrender.com/api/health` → `{"status":"ok","db":"up"}`.

## 4. Qoder Sites (frontend)

Sau khi có URL API:

```bash
cd frontend
VITE_API_BASE_URL=https://<api>.onrender.com/api npm run build
```

Deploy thư mục `frontend/dist` bằng Qoder Sites (site tĩnh). Quay lại Render cập nhật `FRONTEND_URL` và `CORS_ORIGINS` đúng domain site, rồi redeploy backend.

## 5. Kiểm thử sau triển khai (tôi sẽ chạy)

- `GET /api/health` qua HTTPS, `db: up`.
- Cookie `ia_session` có `Secure` + `SameSite=None`.
- Đăng ký/đăng nhập từ domain frontend (CORS + credentials).
- Đăng nhập thất bại nhiều lần → 429.
- Gửi thư hồi phục thật tới Gmail nhận, mở liên kết HTTPS.
- Quản trị: đổi vai trò, phong ấn, xuất CSV.
- Cập nhật `TEST-REPORT.md` mục #22 bằng bằng chứng thật.

## 6. Việc cần bạn gửi để tôi làm tiếp

1. Xác nhận DB đã có DNS công khai + TLS (và IP Render được phép) → tôi kiểm tra `openssl s_client` rồi đổi `DB_SSL`.
2. URL repo GitHub sau khi push (hoặc tự kết nối Render).
3. **Gmail App Password** 16 ký tự + địa chỉ Gmail làm người gửi.
4. Tên miền Qoder Site (hoặc để tôi tạo site mới).

## Ghi chú vận hành

- Đổi `NODE_ENV=production` thì local HTTP sẽ không đăng nhập được (cookie `Secure`); giữ `development` khi chạy trong LAN.
- `DB_SSL` hiện là `disable` trong `.env.remote` vì máy chủ từ chối TLS; đổi sau khi bật.
- Tài khoản quản trị production nằm ở `backend/.admin-credentials.txt` — đổi mật ẩn ngay sau lần đăng nhập đầu.
