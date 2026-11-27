import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import request from 'supertest';
import { ORIGIN, as, createCtx, makeAdmin, register, resetDb, type TestCtx } from './helpers';

let ctx: TestCtx;
beforeAll(async () => { ctx = await createCtx(); });
afterAll(async () => { await ctx.close(); });
beforeEach(async () => { await resetDb(ctx.prisma); });

describe('courses', () => {
  it('requires authentication', async () => {
    await request(ctx.app).get('/api/courses').expect(401);
    await request(ctx.app).get('/api/lessons').expect(401);
  });

  it('students list only published courses with lesson counts; drafts are 404', async () => {
    const admin = await makeAdmin(ctx);
    const draft = await as(ctx.app, admin).post('/api/courses').send({ title: 'Bí kíp', status: 'draft' }).expect(201);
    const stu = await register(ctx.app);
    const list = await as(ctx.app, stu).get('/api/courses').expect(200);
    expect(list.body.data).toHaveLength(3);
    expect(list.body.data[0]).toMatchObject({ title: 'Nhập Môn Lập Trình Web', lesson_count: 14 });
    expect(list.body.data[1]).toMatchObject({ title: 'Nhập Môn An Toàn & Bảo Mật Thông Tin', lesson_count: 18 });
    expect(list.body.data[2]).toMatchObject({ title: 'Nguyên Lý Lập Trình Hướng Đối Tượng (CSE224)', lesson_count: 9 });
    await as(ctx.app, stu).get(`/api/courses/${draft.body.data.id}`).expect(404);
    const all = await as(ctx.app, admin).get('/api/courses').expect(200);
    expect(all.body.data).toHaveLength(4);
    await as(ctx.app, admin).get(`/api/courses/${draft.body.data.id}`).expect(200);
  });

  it('GET /:id returns ordered lessons', async () => {
    const stu = await register(ctx.app);
    const id = (await as(ctx.app, stu).get('/api/courses').expect(200)).body.data[0].id;
    const res = await as(ctx.app, stu).get(`/api/courses/${id}`).expect(200);
    const orders = res.body.data.lessons.map((l: any) => l.lesson_order);
    expect(orders).toEqual([...orders].sort((a: number, b: number) => a - b));
    expect(res.body.data.lessons[0].id).toBe('l01');
  });

  it('students cannot write courses or lessons', async () => {
    const stu = await register(ctx.app);
    const course = await ctx.prisma.course.findFirstOrThrow({ where: { title: 'Nhập Môn Lập Trình Web' } });
    const s = as(ctx.app, stu);
    await s.post('/api/courses').send({ title: 'x' }).expect(403);
    await s.put(`/api/courses/${course.id}`).send({ title: 'x' }).expect(403);
    await s.del(`/api/courses/${course.id}`).expect(403);
    await s.post('/api/lessons').send({ courseId: course.id, title: 'x' }).expect(403);
    await s.put('/api/lessons/l01').send({ title: 'x' }).expect(403);
    await s.del('/api/lessons/l01').expect(403);
    expect(await ctx.prisma.course.count()).toBe(3);
    expect(await ctx.prisma.lesson.count()).toBe(41);
  });

  it('admin CRUD on courses with validation', async () => {
    const admin = await makeAdmin(ctx);
    const a = as(ctx.app, admin);
    await a.post('/api/courses').send({ title: '' }).expect(400);
    await a.post('/api/courses').send({ title: 'x', thumbnail: 'http://insecure.example/x.png' }).expect(400);
    await a.post('/api/courses').send({ title: 'x', status: 'bogus' }).expect(400);
    await a.post('/api/courses').send({ title: 'x', extra: 1 }).expect(400);
    await a.post('/api/courses').send({ title: 'x', description: 'd'.repeat(5001) }).expect(400);
    const created = await a.post('/api/courses').send({ title: 'Khóa mới', thumbnail: 'https://example.com/a.png', status: 'published' }).expect(201);
    const id = created.body.data.id;
    const upd = await a.put(`/api/courses/${id}`).send({ status: 'archived', title: 'Đổi tên' }).expect(200);
    expect(upd.body.data).toMatchObject({ title: 'Đổi tên', status: 'archived' });
    await a.put('/api/courses/00000000-0000-4000-8000-000000000000').send({ title: 'x' }).expect(404);
    await a.del(`/api/courses/${id}`).expect(200);
    await a.get(`/api/courses/${id}`).expect(404);
  });

  it('deleting a course cascades its lessons and progress', async () => {
    const admin = await makeAdmin(ctx);
    const stu = await register(ctx.app);
    await as(ctx.app, stu).post('/api/progress').send({ lessonId: 'l01', completionStatus: true }).expect(200);
    const course = await ctx.prisma.course.findFirstOrThrow({ where: { title: 'Nhập Môn Lập Trình Web' } });
    await as(ctx.app, admin).del(`/api/courses/${course.id}`).expect(200);
    expect(await ctx.prisma.lesson.count({ where: { courseId: course.id } })).toBe(0);
    expect(await ctx.prisma.lesson.count()).toBe(27);
    expect(await ctx.prisma.learningProgress.count()).toBe(0);
  });
});

describe('lessons', () => {
  it('lists published lessons in order and fetches by slug or uuid', async () => {
    const stu = await register(ctx.app);
    const list = await as(ctx.app, stu).get('/api/lessons').expect(200);
    expect(list.body.data).toHaveLength(41);
    expect(list.body.data[0]).toEqual(expect.objectContaining({ id: 'l01', lesson_order: 1 }));
    expect(Object.keys(list.body.data[0]).sort()).toEqual(['cat', 'content', 'course_id', 'desc', 'exp', 'han', 'id', 'lesson_order', 'minutes', 'tier', 'title', 'uuid']);
    const bySlug = await as(ctx.app, stu).get('/api/lessons/l02').expect(200);
    const byUuid = await as(ctx.app, stu).get(`/api/lessons/${bySlug.body.data.uuid}`).expect(200);
    expect(byUuid.body.data.id).toBe('l02');
    await as(ctx.app, stu).get('/api/lessons/nope').expect(404);
  });

  it('hides lessons of unpublished courses from students', async () => {
    const admin = await makeAdmin(ctx);
    const stu = await register(ctx.app);
    const course = await as(ctx.app, admin).post('/api/courses').send({ title: 'Ẩn', status: 'draft' }).expect(201);
    const l = await as(ctx.app, admin).post('/api/lessons').send({ courseId: course.body.data.id, title: 'Bí mật' }).expect(201);
    const list = await as(ctx.app, stu).get('/api/lessons').expect(200);
    expect(list.body.data).toHaveLength(41);
    await as(ctx.app, stu).get(`/api/lessons/${l.body.data.id}`).expect(404);
  });

  it('admin creates with generated slug, updates, and deletes', async () => {
    const admin = await makeAdmin(ctx);
    const a = as(ctx.app, admin);
    const course = await ctx.prisma.course.findFirstOrThrow({ where: { title: 'Nhập Môn Lập Trình Web' } });
    const c1 = await a.post('/api/lessons').send({ courseId: course.id, title: 'Mới', content: 'nội dung', exp: 50 }).expect(201);
    expect(c1.body.data).toMatchObject({ id: 'l15', lesson_order: 15, exp: 50, content: 'nội dung' });
    const c2 = await a.post('/api/lessons').send({ courseId: course.id, title: 'Nữa', slug: 'custom-1' }).expect(201);
    expect(c2.body.data.id).toBe('custom-1');
    const dup = await a.post('/api/lessons').send({ courseId: course.id, title: 'Trùng', slug: 'custom-1' });
    expect(dup.status).toBe(409);
    await a.post('/api/lessons').send({ courseId: course.id, title: 'x', slug: 'Bad Slug' }).expect(400);
    await a.post('/api/lessons').send({ courseId: course.id, title: 'x', content: 'a'.repeat(30001) }).expect(400);
    await a.post('/api/lessons').send({ courseId: '00000000-0000-4000-8000-000000000000', title: 'x' }).expect(400);
    const up = await a.put('/api/lessons/l15').send({ title: 'Đã sửa', tier: 3 }).expect(200);
    expect(up.body.data).toMatchObject({ title: 'Đã sửa', tier: 3 });
    await a.del('/api/lessons/l15').expect(200);
    await a.get('/api/lessons/l15').expect(404);
  });

  it('concurrent creates without a slug each get a unique slug', async () => {
    const admin = await makeAdmin(ctx);
    const course = await ctx.prisma.course.findFirstOrThrow();
    const rs = await Promise.all(Array.from({ length: 4 }, (_, i) => as(ctx.app, admin).post('/api/lessons').send({ courseId: course.id, title: `P${i}` })));
    expect(rs.map((r) => r.status)).toEqual([201, 201, 201, 201]);
    expect(new Set(rs.map((r) => r.body.data.id)).size).toBe(4);
  });

  it('deleting a completed lesson does not change user exp', async () => {
    const admin = await makeAdmin(ctx);
    const stu = await register(ctx.app);
    const done = await as(ctx.app, stu).post('/api/progress').send({ lessonId: 'l01', completionStatus: true }).expect(200);
    const exp = done.body.data.profile.current_exp;
    expect(exp).toBeGreaterThan(0);
    await as(ctx.app, admin).del('/api/lessons/l01').expect(200);
    const me = await as(ctx.app, stu).get('/api/users/profile').expect(200);
    expect(me.body.data.current_exp).toBe(exp);
    expect(me.body.data.lessons).not.toContain('l01');
  });

  it('unauthenticated write attempts get 401', async () => {
    await request(ctx.app).post('/api/courses').set('Origin', ORIGIN).send({ title: 'x' }).expect(401);
  });
});
