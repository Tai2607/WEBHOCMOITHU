import '../src/config/load-env';
import { PrismaClient } from '@prisma/client';
import { DEFAULT_COURSE, LESSON_SEEDS } from '../src/domain/lessons-seed';

/** Idempotent: safe to run on every deploy. Creates catalog data only — never users. */
export async function seedCatalog(prisma: PrismaClient): Promise<void> {
  let course = await prisma.course.findFirst({ where: { title: DEFAULT_COURSE.title } });
  if (!course) course = await prisma.course.create({ data: { ...DEFAULT_COURSE } });
  for (const [i, l] of LESSON_SEEDS.entries()) {
    const data = {
      title: l.title, han: l.han, category: l.category, minutes: l.minutes, exp: l.exp, tier: l.tier,
      description: l.description, lessonOrder: i + 1
    };
    await prisma.lesson.upsert({
      where: { slug: l.slug },
      update: data,
      create: { ...data, slug: l.slug, courseId: course.id, content: l.description }
    });
  }
}

if (require.main === module) {
  const prisma = new PrismaClient();
  seedCatalog(prisma)
    .then(() => console.log(`Seeded course "${DEFAULT_COURSE.title}" with ${LESSON_SEEDS.length} lessons.`))
    .catch((e) => { console.error('Seed failed:', e instanceof Error ? e.message : e); process.exitCode = 1; })
    .finally(() => prisma.$disconnect());
}
