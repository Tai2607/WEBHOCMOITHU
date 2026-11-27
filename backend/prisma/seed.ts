import '../src/config/load-env';
import { PrismaClient } from '@prisma/client';
import { COURSE_SEEDS } from '../src/domain/lessons-seed';

/** Idempotent: safe to run on every deploy. Creates/updates catalog courses & lessons — never users. */
export async function seedCatalog(prisma: PrismaClient): Promise<void> {
  for (const spec of COURSE_SEEDS) {
    let course = await prisma.course.findFirst({ where: { title: spec.title } });
    if (!course) {
      course = await prisma.course.create({
        data: { title: spec.title, description: spec.description, status: spec.status }
      });
    } else if (course.description !== spec.description) {
      course = await prisma.course.update({
        where: { id: course.id },
        data: { description: spec.description }
      });
    }

    for (const [i, l] of spec.lessons.entries()) {
      const content = l.content ?? l.description;
      const data = {
        title: l.title,
        han: l.han,
        category: l.category,
        minutes: l.minutes,
        exp: l.exp,
        tier: l.tier,
        description: l.description,
        content,
        lessonOrder: i + 1
      };
      await prisma.lesson.upsert({
        where: { slug: l.slug },
        update: data,
        create: { ...data, slug: l.slug, courseId: course.id }
      });
    }
  }
}

if (require.main === module) {
  const prisma = new PrismaClient();
  seedCatalog(prisma)
    .then(() => {
      const totalLessons = COURSE_SEEDS.reduce((sum, c) => sum + c.lessons.length, 0);
      console.log(`Seeded ${COURSE_SEEDS.length} courses with ${totalLessons} total lessons.`);
    })
    .catch((e) => {
      console.error('Seed failed:', e instanceof Error ? e.message : e);
      process.exitCode = 1;
    })
    .finally(() => prisma.$disconnect());
}
