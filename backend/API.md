# IMMORTAL ACADEMY REST API contract

Base path: `/api`. JSON only. All dates are ISO-8601 strings (UTC) except day keys (`YYYY-MM-DD`, computed in `APP_TIMEZONE`, default `Asia/Ho_Chi_Minh`).

## Envelope

Success: `{ "ok": true, "data": <payload> }`
Error:   `{ "ok": false, "error": { "code": "snake_case_code", "message": "Vietnamese, user-facing", "fields"?: { "<field>": "message" } } }`

Status codes: 200/201 success, 400 validation (`validation_error`), 401 `unauthenticated`, 403 `forbidden` / `csrf_failed` / `suspended`, 404 `not_found`, 409 conflicts (`email_taken`, `username_taken`), 413 body too large, 429 `rate_limited`, 500 `internal_error` (never leak stack traces, SQL, credentials).

Error `message` strings are Vietnamese in the xianxia register of the app (see "Messages" below).

## Authentication model

- Opaque 32-byte random session token in an **HttpOnly** cookie `ia_session` (`Secure` in production, `SameSite` from env `COOKIE_SAMESITE`, default `lax`; cross-site deployments set `none` + HTTPS). Only a SHA-256 hash is stored in `user_sessions.token_hash`.
- `remember=true` -> persistent cookie + 30-day sliding expiry. `remember=false` -> session cookie + 12-hour expiry. Sliding: extend `expires_at` on use (at most once per 5 minutes), with an absolute cap of 90 days from creation.
- CSRF: every state-changing request (POST/PUT/PATCH/DELETE) on an authenticated session must send header `X-CSRF-Token`. Token = HMAC-SHA256(`CSRF_SECRET`, session id), hex. It is returned in the JSON of login/register/me as `csrfToken`. Also reject state-changing requests whose `Origin` header is present and not in `CORS_ORIGINS`. Unauthenticated endpoints (login, register, forgot/reset) skip the CSRF header but still enforce the Origin check and rate limits.
- Passwords: Argon2id (`argon2` package). Never return hashes/tokens.
- Suspended or deleted users cannot log in and their sessions are rejected.
- Login failure message is identical for unknown user / wrong password (`invalid_credentials`). Use a dummy-hash verify for unknown users to equalise timing.

## DTOs

```ts
type Role = 'student' | 'administrator';
type Status = 'active' | 'suspended' | 'deleted';

interface ProfileDTO {            // legacy field names are kept on purpose: the frontend already uses them
  user_id: string;               // uuid
  email: string;
  username: string;
  full_name: string;
  avatar_url: string;            // '' when none
  biography: string;             // '' when none
  role: Role;
  status: Status;
  email_verified: boolean;
  current_realm: number;         // 1..10, derived from current_exp (see Realms)
  current_exp: number;
  total_study_time: number;      // minutes
  learning_streak: number;
  last_study_date: string | null;// day key
  lessons: string[];             // slugs of completed lessons, e.g. "l01"
  study_log: Record<string, number>; // day key -> minutes, last 90 days
  created_at: string;
  last_sign_in_at: string | null;
}
interface SessionPayload { user: { id: string; email: string }; profile: ProfileDTO; csrfToken: string; expiresAt: string }
```

## Endpoints

### Auth (`/api/auth`)
| Method | Path | Body / query | Result |
|---|---|---|---|
| POST | `/register` | `{ fullName, username, email, password, confirmPassword, acceptTerms: true, remember? }` | 201 `SessionPayload` (logs the user in). Creates user + profile + cultivation_progress in ONE transaction, role forced to `student`. Any `role` key in the body is rejected/ignored. |
| POST | `/login` | `{ identifier, password, remember? }` (identifier = email or username, case-insensitive) | `SessionPayload` |
| POST | `/logout` | - | `{}`; deletes the session row, clears cookie. Idempotent. |
| GET | `/me` | - | `SessionPayload` or 401 |
| GET | `/username-available?username=` | - | `{ valid: boolean, available: boolean }` |
| POST | `/forgot-password` | `{ email }` | ALWAYS 200 `{ message }` regardless of whether the email exists. Sends mail via SMTP with link `${FRONTEND_URL}/#/reset?token=<token>`. Token: 32 random bytes hex, only SHA-256 stored, 30-minute expiry, one-time. Invalidate older unused tokens for that user. |
| POST | `/reset-token/verify` | `{ token }` | `{ valid: boolean }` (does not consume) |
| POST | `/reset-password` | `{ token, password, confirmPassword }` | `{}`. Consumes token atomically, re-hashes password, deletes ALL sessions of that user. Errors: `invalid_token`, `expired_token`, `weak_password`. |
| POST | `/change-password` | auth + `{ currentPassword, newPassword }` | `{}`; error `invalid_credentials` when current wrong; invalidates all OTHER sessions. |

Password rule (server authoritative, mirrors frontend `domain.js passwordScore().valid`): length >= 8 AND at least 2 of {lower+upper mix, digit, symbol} satisfied, concretely: `len>=8` and `score>=2` where score counts: len>=6, len>=8, has lower&upper, has digit, has symbol, (len>=12 && score>=4 -> 5); and subtract 2 (min 1) when it has a 4+ repeated char or starts with 1234/abcd/password/matkhau/qwerty. Also max length 128. Implement it as a pure function with unit tests.

Username: `^[a-z0-9_]{3,20}$` after lowercasing. Email: valid format, lowercased, max 254. Full name: 2-80 chars trimmed.

### Users (`/api/users`, auth)
| Method | Path | Body | Result |
|---|---|---|---|
| GET | `/profile` | - | `ProfileDTO` |
| PUT | `/profile` | any of `{ full_name, username, avatar_url, biography }` (snake_case, same as frontend). `avatar_url` must be empty or `https://`. NEVER accepts role/status/email. | `ProfileDTO` |
| GET | `/progress` | - | `{ current_realm, current_exp, total_study_time, learning_streak, last_study_date, lessons, study_log }` |
| GET | `/events` | - | `{ id, type, text, at }[]` newest first, max 24 (from `activity_log`). `type` in join, login, realm, study, lesson, profile, security, admin. |

### Courses (`/api/courses`)
| Method | Path | Auth | Result |
|---|---|---|---|
| GET | `/` | any authenticated | `Course[]` (`status = 'published'` only for students; admins see all) each with `lessons` count |
| GET | `/:id` | authenticated | `Course` + `lessons: LessonSummary[]` ordered by `lesson_order` |
| POST | `/` | admin | create `{ title, description?, thumbnail?, status? }` |
| PUT | `/:id` | admin | partial update |
| DELETE | `/:id` | admin | delete (cascade lessons) |

### Lessons (`/api/lessons`)
| Method | Path | Auth | Result |
|---|---|---|---|
| GET | `/` | authenticated | all published lessons `Lesson[]` (this is what the dashboard uses for the catalog) |
| GET | `/:id` | authenticated | one lesson (`:id` = uuid OR slug like `l01`) |
| POST | `/` | admin | `{ courseId, title, content?, lessonOrder?, slug?, han?, category?, minutes?, exp?, tier?, description? }` |
| PUT | `/:id` | admin | partial |
| DELETE | `/:id` | admin | |

```ts
interface Lesson { id: string /* slug, e.g. "l01" - this is the id the frontend uses */; uuid: string; course_id: string;
  title: string; content: string; lesson_order: number; han: string; cat: string; minutes: number; exp: number; tier: number; desc: string }
```
The frontend's hard-coded `LESSONS` in `domain.js` (14 entries l01..l14, fields han/title/cat/minutes/exp/tier/desc) is the seed data - copy it exactly into the seed script (one default course "Nhập Môn Lập Trình Web"). Frontend will keep working with its local copy but should switch to the API list; keep field names above.

### Learning progress (`/api/progress`, auth)
| Method | Path | Body | Result |
|---|---|---|---|
| GET | `/` | - | `{ id, lesson_id /*slug*/, completion_status, progress_percentage, completed_at }[]` for the caller |
| POST | `/` | `{ lessonId /*slug or uuid*/, completionStatus?: boolean, progressPercentage?: 0..100 }` | upsert (unique user_id+lesson_id). Transaction with `SELECT ... FOR UPDATE` on the user's `cultivation_progress` row. When `completionStatus` flips false->true: `current_exp += lesson.exp`, set `completed_at`, `progress_percentage=100`, activity "Lĩnh ngộ <title> · +<exp> tu vi". When flips true->false: `current_exp = max(0, current_exp - lesson.exp)`, activity "Thu hồi công pháp <title>". Recompute realm from exp. Result: `{ profile: ProfileDTO, completed: boolean, breakthrough: Realm | null, progress: <row> }` |
| PUT | `/:id` | `{ completionStatus?, progressPercentage? }` (id = learning_progress uuid, must belong to caller) | same result shape |
| POST | `/study` | `{ minutes: 1..720 }` | Record a meditation/study session in a transaction (row lock): `exp += round(minutes*11)`, `total_study_time += minutes`, streak via the same rules as frontend `applyStreak` (no last day -> 1; same day -> max(1,streak); gap 1 -> +1; else 1) using `APP_TIMEZONE` day keys, upsert `study_log(user_id, day, minutes)`, realm recompute, activity "Bế quan <h:mm> · +<exp> tu vi" and, on realm increase, "Đột phá! Đạt cảnh giới <name>". Result: `{ profile: ProfileDTO, gained: number, breakthrough: Realm | null }` |

`Realm` = `{ id, name, han, min, color, desc }` (same as frontend `REALMS`; copy exactly into `backend/src/domain/realms.ts`; `cultivation_progress.current_realm` stores the realm **slug** string, e.g. `luyen-khi`, `truc-co`, `kim-dan`, `nguyen-anh`, `hoa-than`, `luyen-hu`, `hop-the`, `dai-thua`, `do-kiep`, `chan-tien`; the DTO exposes the numeric id).

### Admin (`/api/admin`, auth + role `administrator` enforced server-side on EVERY route)
| Method | Path | Body / query | Result |
|---|---|---|---|
| GET | `/dashboard` | - | `{ stats, recentUsers: ProfileDTO[5], courses: { total, published }, progress: { completions, avgCompletionPct } }` |
| GET | `/statistics` | - | `{ total, admins, suspended, newThisWeek, totalStudyMinutes, totalExp, activeStreaks }` (exact keys; same meaning as the old frontend `adminStats`: excludes deleted users; newThisWeek = created within 7 days; activeStreaks = streak >= 3) plus `activeUsers` (logged in last 30 days), `students`, `byRealm: { [realmId]: count }`, `lessonCompletions: { [slug]: count }` |
| GET | `/users` | `?q=&role=&status=&page=&pageSize=&sort=` | `ProfileDTO[]` of non-deleted users. To keep the frontend simple and compatible it must also work with NO params returning ALL non-deleted users (frontend filters/searches client-side); when `page` is provided return `{ items, total, page, pageSize }`. `q` searches full_name/username/email case-insensitively (parameterised, no string-built SQL). |
| PUT | `/users/:id/role` | `{ role: 'student' | 'administrator' }` | `ProfileDTO`. Guards: cannot demote self, cannot demote the last active administrator, unknown role -> 400. Activity event for target. |
| PUT | `/users/status` | `{ ids: uuid[], status: 'active' | 'suspended' }` | `ProfileDTO[]` changed. Skips self; skips last active admin when suspending; suspending deletes that user's sessions. |
| POST | `/users/delete` | `{ ids: uuid[] }` | `string[]` of ids removed. SOFT delete (status='deleted', deleted_at), skips self and last admin, deletes sessions. |
| POST | `/users/restore` | `{ ids: uuid[] }` | `ProfileDTO[]` restored to `active`. |
| GET | `/reports` | `?type=users|progress|courses&format=csv|json` | `csv`: `text/csv; charset=utf-8` with UTF-8 BOM and `Content-Disposition: attachment`; cells starting with `= + - @ \t \r` MUST be prefixed with `'` (CSV/Excel formula-injection defence). json: `{ ok:true, data: rows[] }`. |

### Public (no auth)
- `GET /api/public/stats` -> `{ disciples, studyMinutes, lessons }`
- `GET /api/health` -> `{ status: 'ok', db: 'up'|'down', uptime, time }` (503 when db down). Never includes credentials.

## Roles / permissions
`backend/src/config/roles.ts`: `ROLES = ['student','administrator']` and a permission map (e.g. `course:write`, `user:manage`, `report:export`, ...) so future roles are added in one place. Middleware `requireAuth`, `requireRole(...)`/`requireAdmin`. Admin bootstrap ONLY via CLI: `npm run admin:create -- --email x --username y --name "Z"` (password prompted or from `ADMIN_PASSWORD` env, never an argv) and `npm run admin:promote -- --email x`. No HTTP path can create an admin.

## Messages (Vietnamese, keep this register)
- invalid_credentials: "Thư tín / đạo hiệu hoặc mật ấn không đúng."
- email_taken: "Thư tín này đã có người ghi danh."
- username_taken: "Đạo hiệu này đã có người dùng."
- weak_password: "Mật ấn quá yếu: cần tối thiểu 8 ký tự, kết hợp chữ hoa, chữ thường và số hoặc ký hiệu."
- suspended: "Tài khoản này đã bị phong ấn. Hãy liên hệ trưởng lão."
- unauthenticated: "Phiên đã hết hạn. Vui lòng đăng nhập lại."
- forbidden: "Chỉ trưởng lão quản trị mới được dùng chức năng này." (admin routes) / "Ngươi không có quyền thực hiện thao tác này."
- rate_limited: "Quá nhiều lần thử. Hãy đợi một lát rồi tiếp tục."
- invalid_token: "Liên kết hồi phục không hợp lệ hoặc đã được dùng." ; expired_token: "Liên kết hồi phục đã hết hạn. Hãy xin thư mới."
- last_admin: "Học viện phải còn ít nhất một trưởng lão quản trị."; self_demote: "Không thể tự tước quyền của chính mình."
- validation_error: field messages in Vietnamese (e.g. "Thư tín chưa đúng dạng ten@mien.com").
