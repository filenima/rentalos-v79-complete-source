import { PrismaClient } from "@prisma/client";
const db = new PrismaClient();
async function main() {
  const p = await db.blogPost.findFirst({ where: { status: "PUBLISHED", content: { contains: "ویلچر" } }, select: { content: true, title: true } });
  if (!p) return console.log("none");
  const h2s = [...p.content.matchAll(/<h2[^>]*>([^<]+)<\/h2>/g)].map(m => m[1]);
  console.log("TITLE:", p.title);
  console.log("H2 sections:", h2s.join(" | "));
  console.log("has table:", p.content.includes("<table"));
  console.log("tail 300:", p.content.slice(-300).replace(/\n/g, " "));
}
main().finally(() => db.$disconnect());
