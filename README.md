# IMMORTAL ACADEMY — Học Viện Bất Tử

Nền tảng học lập trình web theo chủ đề tu tiên. **React-less** tiền sảnh tĩnh (HTML/CSS/JS giữ nguyên thiết kế gốc) → **Node.js REST API** → **Prisma** → **PostgreSQL**. Không còn Supabase ở bất kỳ tầng nào.

```
frontend/  trình duyệt (HTML/CSS/JS, không truy cập DB)
   │  fetch + cookie HttpOnly + X-CSRF-Token
   ▼
backend/   Express 5 + TypeScript + Zod + Argon2id + Prisma
   │  SQL (pool) với role hạn chế ia_app
   ▼
PostgreSQL (postgres.taikon.id.vn hoặc DB dev Docker)
```

## Yêu cầu

- Node.js ≥ 20 (đã kiểm thử với Node 26 trên Windows)
- PostgreSQL 14+ (dev có thể dùng Docker)
- Tài khoản SMTP cho thư hồi phục mật ấn (tuỳ chọn khi dev)

## Cài đặt và chạy (local)

### 1. Cơ sở dữ liệu dev (Docker)

```bash
docker compose up -d          # PostgreSQL 16 tại localhost:5433, db immortal_academy
```

### 2. Backend

```bash
cd backend
npm install
cp .env.example .env          # điền giá trị; .env KHÔNG bao giờ commit
npm run db:migrate            # prisma migrate deploy (dùng DIRECT_URL / role owner)
npm run db:app-user           # tạo role hạn chế ia_app (cần APP_DB_PASSWORD)
npm run db:seed               # nạp khoá học + 14 bài giảng (idempotent)
npm run dev                   # http://localhost:4000  (health: /api/health)
```

Phát triển schema: `npm run db:migrate:dev -- --name <tên>`.

### 3. Frontend

```bash
cd frontend
npm install                   # không có dependency runtime
cp .env.example .env          # VITE_API_BASE_URL=http://localhost:4000/api
npm run dev                   # http://localhost:5173
```

Production build:

```bash
VITE_API_BASE_URL=https://api.your-domain.example/api npm run build   # -> frontend/dist
npm run preview                                                     # phục vụ dist
```

### 4. Tài khoản quản trị

Không có đường HTTP nào tạo được quản trị viên. Dùng CLI:

```bash
cd backend
npm run admin:create -- --email admin@example.com --username huyen_thien --name "Huyền Thiên"
# mật khẩu hỏi ẩn (interactive) hoặc đặt ADMIN_PASSWORD trong môi trường; KHÔNG truyền qua argv
npm run admin:promote -- --email existing@example.com
```

## Biến môi trường

| Tệp | Biến | Ghi chú |
|---|---|---|
| `backend/.env` | `DATABASE_URL` hoặc `DB_HOST/DB_PORT/DB_NAME/DB_USER/DB_PASSWORD` | URL được dựng với `encodeURIComponent` → mật khẩu chứa ký tự đặc biệt vẫn đúng |
| | `DIRECT_URL` / `MIGRATE_DATABASE_URL` | chỉ dùng cho migration (role owner) |
| | `DB_SSL` = `disable\|require\|verify-full`, `DB_SSL_CA` | bật SSL theo nhà cung cấp |
| | `CSRF_SECRET` | ≥ 32 ký tự, bắt buộc ở production |
| | `CORS_ORIGINS`, `FRONTEND_URL` | origin thật của frontend (không dùng `*`) |
| | `COOKIE_SAMESITE` | `lax` mặc định; `none` chỉ khi khác domain + HTTPS |
| | `SMTP_*` | thư hồi phục mật ấn; dev không có SMTP sẽ in liên kết ra console |
| | `TRUST_PROXY` | đặt `1` sau Render/Railway/nginx |
| `frontend/.env` | `VITE_API_BASE_URL` | chỉ URL công khai; không có bí mật nào ở frontend |

Mẫu đầy đủ: [`backend/.env.example`](file:///C:/Users/PC/Documents/Qoder/2026-11-23/4aa0151c/backend/.env.example), [`frontend/.env.example`](file:///C:/Users/PC/Documents/Qoder/2026-11-23/4aa0151c/frontend/.env.example).

### Trạng thái kết nối production hiện tại

Đã chạy thật trên `postgres.taikon.id.vn` (PostgreSQL 17.12):

- Database: **`immortal_academy`** (database `taikon` sẵn có KHÔNG bị đụng tới).
- Ứng dụng dùng role hạn chế **`ia_app`** (không superuser, không CREATE/TRUNCATE, chỉ SELECT/INSERT/UPDATE/DELETE + USAGE schema).
- Migration chạy bằng `postgres` qua `DIRECT_URL`; đã áp 1 migration và seed 14 bài giảng.
- Thông tin kết nối + mật ẩn app nằm trong `backend/.env.remote` (đã gitignore). Tài khoản quản trị production trong `backend/.admin-credentials.txt` — **hãy đổi mật ẩn ngay sau lần đăng nhập đầu**.
- **Máy chủ PostgreSQL này KHÔNG hỗ trợ SSL** (`server does not support SSL connections`), nên `DB_SSL=disable`. Mật ẩu và dữ liệu đi qua kết nối LAN (host phân giải về 10.0.0.14) không mã hoá. Nếu backend đặt ngoài LAN: bật TLS ở PostgreSQL (hoặc dùng tunnel/SSH) rồi đổi sang `DB_SSL=require`; đồng thời giới hạn firewall chỉ cho IP backend.

Chạy với tệp env production (chỉ chứa credential role hạn chế):

```bash
cd backend
ENV_FILE=.env.remote npm run dev          # hoặc: ENV_FILE=.env.remote npm start
ENV_FILE=.env.migrate npm run db:migrate  # migration dùng superuser, tệp riêng (đã gitignore)
```

`.env.migrate` chỉ nạp cho lệnh migration/provisioning; tiến trình chạy ứng dụng không đọc tệp này.

### Kết nối một PostgreSQL production khác (postgres.taikon.id.vn hoặc khác)

1. Tạo database và role **owner** riêng cho migration.
2. Chạy `npm run db:app-user` với quyền owner → tạo `ia_app` (chỉ CONNECT/USAGE + SELECT/INSERT/UPDATE/DELETE; không CREATE, không superuser).
3. Đặt `DATABASE_URL` = role `ia_app`, `DIRECT_URL` = role owner, `DB_SSL=require` (hoặc `verify-full` + `DB_SSL_CA`).
4. `npm run db:migrate && npm run db:seed`, sau đó kiểm tra `GET /api/health` trả `db: up`.
5. Trên server hosting: mở cổng 5432 chỉ cho IP backend, bật backup phía nhà cung cấp.

Backend **không** fallback sang bộ nhớ khi thiếu DB: nếu không kết nối được, tiến trình ghi lỗi (đã lược mật khẩu) và thoát mã 1.

## Kiểm thử

```bash
cd backend
npm run typecheck
npm test          # 122 test, PostgreSQL thật (db immortal_academy_test)
```

Test tự tạo database test, chạy migration bằng role owner, rồi chạy ứng dụng bằng role `ia_app`.

## API

Hợp đồng đầy đủ: [`backend/API.md`](file:///C:/Users/PC/Documents/Qoder/2026-11-23/4aa0151c/backend/API.md). Tóm tắt:

- `POST /api/auth/register|login|logout`, `GET /api/auth/me`, quên/đổi mật ấn
- `GET/PUT /api/users/profile`, `/api/users/progress`, `/api/users/events`
- `GET/POST/PUT/DELETE /api/courses`, `/api/lessons`
- `POST /api/progress`, `/api/progress/study`, `PUT /api/progress/:id`
- `GET /api/admin/{dashboard,statistics,users,reports}`, đổi vai trò / phong ấn / xoá / khôi phục
- `GET /api/health`, `GET /api/public/stats`

Phản hồi: `{ ok: true, data }` hoặc `{ ok: false, error: { code, message, fields? } }`.

## Triển khai

- **Backend**: `backend/Dockerfile` (non-root) hoặc `backend/render.yaml` (health check `/api/health`). Chạy `prisma migrate deploy` như bước release (pre-deploy của Render), không tự chạy trong lúc boot.
- **Frontend**: `npm run build` → phục vụ thư mục `frontend/dist` bằng hosting tĩnh (Nginx/Netlify/Cloudflare Pages). Đặt `VITE_API_BASE_URL` khi build.
- Bắt buộc HTTPS ở production (cookie `Secure`, HSTS đã bật qua helmet).
- Nếu frontend và backend khác domain: `CORS_ORIGINS=<frontend>`, `COOKIE_SAMESITE=none`, HTTPS cả hai.

## Cấu trúc

```
frontend/            index.html, assets/{css,js}, scripts/ (serve, build), .env.example
backend/
  prisma/            schema.prisma, migrations/, seed.ts, sql/create-app-user.sql
  src/config         env (Zod), database-url, roles
  src/domain         realms, lessons seed
  src/services       auth, session, profile, progress, course, lesson, admin, mailer
  src/routes         auth, users, courses, lessons, progress, admin, public
  src/middleware     security (auth/CSRF/rate-limit/validation), error
  tests/             vitest + supertest trên PostgreSQL thật
  Dockerfile, render.yaml, .env.example, API.md
docker-compose.yml   PostgreSQL dev
```

## Bảo mật (đã kiểm chứng bằng test)

Argon2id; cookie HttpOnly/Secure/SameSite; phiên lưu hash SHA-256, sliding + trần tuyệt đối 90 ngày; CSRF header + kiểm tra Origin; CORS allow-list có `credentials`; helmet; giới hạn body 32 KB; rate limit đăng nhập/đăng ký/quên mật ấn; Zod strict (từ chối `role`/`status` do client gửi); xác thực & phân quyền ở mọi route phía máy chủ; chống SQL injection (Prisma/parameter hóa); CSV chống công thức Excel; không lộ mật khẩu/hash/token/cấu hình DB trong log hay phản hồi; token reset hash một lần, hết hạn 30 phút; khóa tài khoản bị phong ấn.
