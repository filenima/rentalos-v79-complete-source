// ============================================================
// scripts/add-v73-blogs.ts — درج ۹۰ وبلاگ جدید v73 (هر کدام ۳۰۰۰+ کلمه)
// ============================================================
// - ۱۵ فایل batch در scripts/new-blogs-v73/ (هر کدام ۶ پست)
// - INSERT خالص به‌صورت DRAFT؛ هیچ تغییر روی رکوردهای موجود
// - idempotent: skip روی slug موجود
// - بعد از درج: صف‌بندی کل صف انتشار با بازهٔ ۲ روز (پست‌های جدید در
//   «ابتدای صف» — محتوای تازه زودتر منتشر شود) — قابل مدیریت کامل از پنل ادمین
// - بکاپ خودکار قبل از درج
// اجرا:  bun scripts/add-v73-blogs.ts
// ============================================================

import { Database } from "bun:sqlite";
import fs from "node:fs";
import { BATCH as B01 } from "./new-blogs-v73/batch-01";
import { BATCH as B02 } from "./new-blogs-v73/batch-02";
import { BATCH as B03 } from "./new-blogs-v73/batch-03";
import { BATCH as B04 } from "./new-blogs-v73/batch-04";
import { BATCH as B05 } from "./new-blogs-v73/batch-05";
import { BATCH as B06 } from "./new-blogs-v73/batch-06";
import { BATCH as B07 } from "./new-blogs-v73/batch-07";
import { BATCH as B08 } from "./new-blogs-v73/batch-08";
import { BATCH as B09 } from "./new-blogs-v73/batch-09";
import { BATCH as B10 } from "./new-blogs-v73/batch-10";
import { BATCH as B11 } from "./new-blogs-v73/batch-11";
import { BATCH as B12 } from "./new-blogs-v73/batch-12";
import { BATCH as B13 } from "./new-blogs-v73/batch-13";
import { BATCH as B14 } from "./new-blogs-v73/batch-14";
import { BATCH as B15 } from "./new-blogs-v73/batch-15";

interface NewPostSpec {
  slug: string;
  title: string;
  excerpt: string;
  coverImage: string;
  category: string;
  tags: string[];
  metaTitle: string;
  metaDescription: string;
  focusKeyword: string;
  html: string;
}

const ALL: NewPostSpec[] = [
  ...B01, ...B02, ...B03, ...B04, ...B05, ...B06, ...B07,
  ...B08, ...B09, ...B10, ...B11, ...B12, ...B13, ...B14, ...B15,
];

const DB_PATH = "db/custom.db";
const BACKUP_DIR = "backups";
const INTERVAL_DAYS = 2;
const MARKER = "gen:v73-90blogs";

function countWords(html: string): number {
  return html.replace(/<[^>]+>/g, " ").split(/\s+/).filter(Boolean).length;
}

/** id قطعی از روی slug (الگوی cuid) */
function detId(slug: string): string {
  let h = 2166136261;
  for (let i = 0; i < slug.length; i++) {
    h ^= slug.charCodeAt(i);
    h = Math.imul(h, 16777619) >>> 0;
  }
  const chars = "abcdefghijklmnopqrstuvwxyz0123456789";
  let out = "";
  let a = h >>> 0;
  for (let i = 0; i < 24; i++) {
    a = (Math.imul(a, 48271) + 11) >>> 0;
    out += chars[a % 36];
  }
  return "cm" + out;
}

function readingTime(words: number): number {
  return Math.max(6, Math.min(45, Math.round(words / 190)));
}

/** فردا ساعت ۹ صبح به وقت تهران (UTC 05:30) */
function nextRunAt9amTehran(): Date {
  const now = new Date();
  const tomorrow = new Date(now.getTime() + 24 * 60 * 60 * 1000);
  // ۰۹:۰۰ تهران = ۰۵:۳۰ UTC
  const d = new Date(
    Date.UTC(tomorrow.getUTCFullYear(), tomorrow.getUTCMonth(), tomorrow.getUTCDate(), 5, 30, 0, 0)
  );
  if (d.getTime() <= now.getTime()) d.setTime(d.getTime() + 24 * 60 * 60 * 1000);
  return d;
}

async function main() {
  console.log("=== درج ۹۰ وبلاگ v73 ===");
  console.log("تعداد پست‌های بارگذاری‌شده:", ALL.length);

  // ---- اعتبارسنجی اولیه ----
  const problems: string[] = [];
  const seen = new Set<string>();
  for (const p of ALL) {
    if (seen.has(p.slug)) problems.push(`slug تکراری: ${p.slug}`);
    seen.add(p.slug);
    const words = countWords(p.html);
    if (words < 3000) problems.push(`${p.slug}: فقط ${words} کلمه (حداقل ۳۰۰۰ لازم)`);
    if (p.metaTitle.length > 60) problems.push(`${p.slug}: metaTitle طولانی`);
    if (p.metaDescription.length > 155) problems.push(`${p.slug}: metaDescription طولانی`);
    if (/<h1/i.test(p.html)) problems.push(`${p.slug}: شامل h1`);
  }
  if (problems.length > 0) {
    console.error("مشکلات:\n" + problems.join("\n"));
    process.exit(1);
  }

  const totalWords = ALL.reduce((s, p) => s + countWords(p.html), 0);
  console.log(`مجموع کلمات: ${totalWords.toLocaleString("en-US")} (میانگین ${Math.round(totalWords / ALL.length)} در پست)`);

  // ---- بکاپ ----
  fs.mkdirSync(BACKUP_DIR, { recursive: true });
  const stamp = new Date().toISOString().replace(/[:.]/g, "-").slice(0, 19);
  const backupPath = `${BACKUP_DIR}/custom-before-v73-blogs-${stamp}.db`;
  const db0 = new Database(DB_PATH, { readonly: true });
  await db0.run(`VACUUM INTO ?`, [backupPath]);
  db0.close();
  console.log("بکاپ:", backupPath);

  const db = new Database(DB_PATH);
  db.exec("PRAGMA journal_mode = WAL;");

  // ---- درج (idempotent) ----
  let inserted = 0;
  let skipped = 0;
  const insertedSlugs: string[] = [];
  const now = new Date().toISOString();

  const stmt = db.prepare(`
    INSERT INTO BlogPost (id, slug, title, excerpt, content, coverImage, category, tags, status, publishedAt, readingTime, scheduledPublishAt, scheduleOrder, metaTitle, metaDescription, focusKeyword, createdAt, updatedAt)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'DRAFT', NULL, ?, NULL, NULL, ?, ?, ?, ?, ?)
  `);

  for (const p of ALL) {
    const existing = db.query("SELECT id FROM BlogPost WHERE slug = ?").get(p.slug);
    if (existing) {
      skipped++;
      continue;
    }
    const tags = JSON.stringify([...p.tags, MARKER]);
    stmt.run(
      detId(p.slug),
      p.slug,
      p.title,
      p.excerpt,
      p.html,
      p.coverImage,
      p.category,
      tags,
      readingTime(countWords(p.html)),
      p.metaTitle,
      p.metaDescription,
      p.focusKeyword,
      now,
      now
    );
    inserted++;
    insertedSlugs.push(p.slug);
  }
  console.log(`درج‌شده: ${inserted} | ردشده (تکراری): ${skipped}`);

  // ---- صف‌بندی کل صف انتشار با بازهٔ ۲ روز ----
  // اولویت: ۱) پست‌های جدید v73 (به ترتیب batch) ۲) باقی صف فعلی (بر اساس scheduledPublishAt فعلی)
  const DAY_MS = 24 * 60 * 60 * 1000;
  const newSet = new Set(insertedSlugs);

  const currentQueue = db
    .query(
      `SELECT slug FROM BlogPost WHERE status IN ('DRAFT','SCHEDULED') AND (scheduledPublishAt IS NOT NULL OR slug IN (${insertedSlugs.map(() => "?").join(",")})) ORDER BY (slug LIKE '%') DESC`
    )
    .all(...insertedSlugs) as { slug: string }[];

  // صف جدید: پست‌های v73 اول (ترتیب فایل)، بعد صف فعلی (زمان‌بندی فعلی صعودی)
  const existingQueue = db
    .query(
      `SELECT slug FROM BlogPost WHERE status IN ('DRAFT','SCHEDULED') AND scheduledPublishAt IS NOT NULL ORDER BY scheduledPublishAt ASC`
    )
    .all() as { slug: string }[];

  const orderedSlugs = [
    ...ALL.map((p) => p.slug).filter((s) => newSet.has(s)),
    ...existingQueue.map((r) => r.slug).filter((s) => !newSet.has(s)),
  ];

  const base = nextRunAt9amTehran();
  const upd = db.prepare(`UPDATE BlogPost SET scheduledPublishAt = ?, scheduleOrder = ?, updatedAt = ? WHERE slug = ? AND status IN ('DRAFT','SCHEDULED')`);
  let i = 0;
  for (const slug of orderedSlugs) {
    const slot = new Date(base.getTime() + i * INTERVAL_DAYS * DAY_MS);
    upd.run(slot.toISOString(), i + 1, now, slug);
    i++;
  }
  console.log(`صف‌بندی: ${i} پست با بازهٔ ${INTERVAL_DAYS} روز از ${base.toISOString()}`);

  // ---- تنظیم بازهٔ انتشار در SystemSettings ----
  db.exec(`
    INSERT INTO SystemSettings (id, key, value, createdAt, updatedAt)
    VALUES (lower(hex(randomblob(16))), 'blog_publish_interval_days', '2', datetime('now'), datetime('now'))
    ON CONFLICT(key) DO UPDATE SET value = '2', updatedAt = datetime('now')
  `);

  // ---- گزارش ----
  const stats = db
    .query(
      `SELECT status, COUNT(*) as c FROM BlogPost GROUP BY status`
    )
    .all() as { status: string; c: number }[];
  console.log("آمار نهایی:", JSON.stringify(stats));

  const first3 = db
    .query(
      `SELECT slug, scheduledPublishAt FROM BlogPost WHERE status IN ('DRAFT','SCHEDULED') AND scheduledPublishAt IS NOT NULL ORDER BY scheduledPublishAt ASC LIMIT 3`
    )
    .all();
  console.log("۳ نوبت اول:", JSON.stringify(first3, null, 1));

  db.close();
  console.log("=== پایان — موفق ===");
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
