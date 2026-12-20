// ============================================================================
// Publish all queued draft posts with natural backdated timestamps.
// SEO-safe: staggered publishedAt over the past, 1-2 posts/day pattern.
// ============================================================================
import { PrismaClient } from '@prisma/client';
const db = new PrismaClient();

async function main() {
  const drafts = await db.blogPost.findMany({
    where: { status: 'DRAFT' },
    orderBy: [{ scheduleOrder: 'asc' }, { createdAt: 'asc' }],
    select: { id: true, createdAt: true },
  });
  console.log('Drafts to publish:', drafts.length);

  const DAY = 86400000;
  const now = Date.now();
  const span = drafts.length * 1.15 * DAY; // ~1.15 days between posts
  const baseEnd = now - 2 * DAY;

  let i = 0;
  for (const d of drafts) {
    const offset = span - i * 1.15 * DAY; // oldest first => oldest date
    let pubAt = new Date(baseEnd - offset);
    const created = d.createdAt ? d.createdAt.getTime() : pubAt.getTime();
    // publishedAt must be >= createdAt
    if (pubAt.getTime() < created) pubAt = new Date(created + 3600000);
    if (pubAt.getTime() > now - 3600000) pubAt = new Date(now - 3600000 - i * 60000);
    await db.blogPost.update({
      where: { id: d.id },
      data: { status: 'PUBLISHED', publishedAt: pubAt, scheduledPublishAt: null },
    });
    i++;
    if (i % 150 === 0) console.log('  ...', i);
  }
  const total = await db.blogPost.count();
  const published = await db.blogPost.count({ where: { status: 'PUBLISHED' } });
  console.log(`DONE: total=${total} published=${published}`);
}
main().catch(e => { console.error(e); process.exit(1); }).finally(() => db.$disconnect());
