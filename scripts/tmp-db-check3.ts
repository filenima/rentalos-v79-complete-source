import { PrismaClient } from '@prisma/client';
import { appendFileSync } from 'fs';

const label = process.env.DB_LABEL || 'db';
const db = new PrismaClient();
(async () => {
  try {
    const total = await db.blogPost.count();
    appendFileSync('/tmp/dbresults.txt', `${label} => ${total} posts\n`);
  } catch (e: any) {
    appendFileSync('/tmp/dbresults.txt', `${label} => ERROR: ${String(e?.message || e).slice(0, 100)}\n`);
  }
  await db.$disconnect();
  process.exit(0);
})();
