import { NextRequest } from "next/server";
import { createHash } from "crypto";
import { execFile } from "child_process";
import {
  copyFile,
  mkdir,
  mkdtemp,
  readdir,
  readFile,
  rename,
  rm,
  stat,
  writeFile,
} from "fs/promises";
import { createReadStream } from "fs";
import { pipeline } from "stream/promises";
import os from "os";
import path from "path";

/* ============================================================
 * lib/source-zip.ts — موتور بستهٔ سورس (v74 / DL-1)
 * ============================================================
 * وظایف این ماژول (منبع واحد برای هر سه مسیر API):
 *  ۱) تولید «یک‌بار»ٔ زیپ سورس و کش روی دیسک:
 *       download/rental-source-latest.zip  (اسم پایدار — DL-1)
 *     هرگز در هر درخواست دوباره تولید نمی‌شود (لپ‌تاپ ضعیف کرش نکند).
 *  ۲) مانیفست: download/.source-manifest.json
 *       { fileName, size, sha256, chunkSize(2MB), chunkCount, generatedAt, source }
 *  ۳) بازتولید هوشمند: اگر فایل‌های سورس (کد) از زمان تولید عوض شده
 *     باشند → بازتولید «پس‌زمینه» (fire-and-forget)؛ تا آماده شود نسخهٔ
 *     قدیمی سرو می‌شود. ?refresh=1 (ادمین) → بازتولید اجباری و هم‌زمان.
 *     توجه: db/custom.db عمداً از بررسی «تغییر سورس» خارج است — دیتابیس
 *     زنده همیشه در حال تغییر است و در غیر این صورت حلقهٔ بی‌پایان بازتولید
 *     می‌ساخت؛ تازگی دیتابیس فقط با refresh=1 یا تغییر کد تازه می‌شود.
 *  ۴) محتوای زیپ دقیقاً مطابق بسته‌بندی رسمی (scripts/package-source-v73.sh):
 *     شامل db/custom.db (کپی امن، بدون wal/shm) و کل سورس؛ بدون
 *     node_modules/.next/.git/download/upload/backups/لاگ‌ها/باینری‌های حجیم.
 *  ۵) seed فوری: اگر latest نبود، از جدیدترین rentalos-v*-complete-source.zip
 *     موجود کپی می‌شود (سریع و بدون هزینهٔ zip) و بلافاصله بازتولید پس‌زمینه
 *     فعال می‌شود.
 * ============================================================ */

export const CHUNK_SIZE = 2 * 1024 * 1024; // ۲MB
export const LATEST_ZIP_NAME = "rental-source-latest.zip";
const MANIFEST_NAME = ".source-manifest.json";
const SHA_CACHE_NAME = ".source-sha256"; // سازگار با اسکریپت‌های بسته‌بندی مالک
const SIGNATURE_TTL_MS = 30_000; // اسکن امضا حداکثر هر ۳۰ ثانیه یک‌بار

export interface SourceSignature {
  maxMtimeMs: number;
  fileCount: number;
  totalBytes: number;
}

export interface SourceManifest {
  fileName: string;
  size: number;
  sha256: string;
  chunkSize: number;
  chunkCount: number;
  generatedAt: string; // ISO
  /** امضای سورس لحظهٔ تولید — برای تشخیص تغییرات بعدی */
  source: SourceSignature | null;
}

export function dlDir(): string {
  return path.join(process.cwd(), "download");
}
export function latestZipPath(): string {
  return path.join(dlDir(), LATEST_ZIP_NAME);
}
function manifestPath(): string {
  return path.join(dlDir(), MANIFEST_NAME);
}
function shaCachePath(): string {
  return path.join(dlDir(), SHA_CACHE_NAME);
}
function expiredMarkerPath(): string {
  return path.join(dlDir(), ".source-expired");
}

async function fileExists(p: string): Promise<boolean> {
  try {
    const st = await stat(p);
    return st.isFile();
  } catch {
    return false;
  }
}

/* ------------------------------------------------------------
 * قواعد استثنا — منبع واحد برای «اسکن امضا» و «zip -x»
 * (منطبق با scripts/package-source-V73 + الزامات DL-1:
 *  بدون node_modules/.next/.git/wal/shm/backups/باینری حجیم؛ فقط db/custom.db)
 * ------------------------------------------------------------ */
const EXCLUDE_TOP_DIRS = new Set([
  "node_modules",
  ".next",
  ".turbo",
  ".git",
  "download",
  "upload",
  "backups",
  "tool-results",
  "agent-ctx",
  "examples",
  "offline-app",
  "scripts-tmp",
  "skills",
  "tests",
  "db", // db/custom.db جداگانه (staging) اضافه می‌شود
  ".tmp-work",
  ".zscripts",
]);

const EXCLUDE_ROOT_FILES = new Set([
  ".DS_Store",
  ".source-dev-key",
  ".source-sha256",
  ".source-expired",
  ".source-manifest.json",
  "mint.mjs",
  "mint2.mjs",
  "mint-sa.mjs.ts",
]);

const EXCLUDE_SUFFIXES = [".log", ".pid", ".zip", ".webm", ".mp4"];

/** آیا مسیر نسبی باید از زیپ/امضا حذف شود؟ */
export function isExcludedRel(rel: string): boolean {
  if (!rel || rel === ".") return true;
  const parts = rel.split("/");
  const top = parts[0] ?? "";
  if (EXCLUDE_TOP_DIRS.has(top)) return true;
  if (top.startsWith("dist-")) return true;
  if (parts.length === 1 && EXCLUDE_ROOT_FILES.has(rel)) return true;
  if (parts[parts.length - 1] === ".DS_Store") return true;
  if (EXCLUDE_SUFFIXES.some((s) => rel.endsWith(s))) return true;
  if (
    rel.startsWith("public/source/") ||
    rel.startsWith("public/uploads/") ||
    rel.startsWith("private-uploads/") ||
    rel.startsWith("scripts/tmp/")
  ) {
    return true;
  }
  // mini-services: فقط وابستگی‌های خودش
  if (top === "mini-services" && parts.length >= 2) {
    if (parts[1] === "node_modules") return true;
    if (parts.length === 2 && parts[1] === "bun.lock") return true;
  }
  if (top === "docs" && parts[1]?.startsWith("agent")) return true;
  if (top === "scripts" && parts[1]) {
    if (
      parts[1].startsWith("_agent-task-") ||
      parts[1] === "_count-cities.ts" ||
      parts[1] === "_list-cities.ts" ||
      parts[1] === "_list-slugs.ts" ||
      parts[1] === "validate-batches.js"
    ) {
      return true;
    }
  }
  if (
    top === "tsconfig.json" ||
    top === "tsconfig.t3a-check.json" ||
    /^tsconfig\.(w1a-|v4check|task8-|rental-scope)/.test(top)
  ) {
    // tsconfig.json اصلی داخل زیپ می‌ماند؛ فقط نسخه‌های موقت اسکریپت‌ها حذف می‌شوند
    if (/^tsconfig\.(w1a-|v4check|task8-|rental-scope)/.test(top)) return true;
  }
  return false;
}

/** الگوهای zip -x — معادل isExcludedRel (ستارهٔ zip با «/» هم تطبیق می‌یابد) */
const ZIP_EXCLUDES: string[] = [
  "node_modules/*",
  ".next/*",
  ".turbo/*",
  ".git/*",
  "download/*",
  "upload/*",
  "public/source/*",
  "public/uploads/*",
  "private-uploads/*",
  "backups/*",
  "tool-results/*",
  "agent-ctx/*",
  "examples/*",
  "offline-app/*",
  "scripts-tmp/*",
  "skills/*",
  "tests/*",
  "db/*",
  "db/corrupt-backup-*",
  ".tmp-work/*",
  ".zscripts/*",
  "dist/*",
  "dist-*/*",
  "*.log",
  "*.pid",
  "*.zip",
  "*.webm",
  "*.mp4",
  ".DS_Store",
  "*/.DS_Store",
  ".source-dev-key",
  ".source-sha256",
  ".source-expired",
  ".source-manifest.json",
  "mint.mjs",
  "mint2.mjs",
  "mint-sa.mjs.ts",
  "mini-services/*/node_modules/*",
  "mini-services/*/bun.lock",
  "scripts/tmp/*",
  "docs/agent*",
  "scripts/_agent-task-*.md",
  "scripts/_count-cities.ts",
  "scripts/_list-cities.ts",
  "scripts/_list-slugs.ts",
  "scripts/validate-batches.js",
  "supervisor.log.*",
  "tsconfig.w1a-*.json",
  "tsconfig.v4check.json",
  "tsconfig.task8-*.json",
  "tsconfig.rental-scope.json",
];

/* ------------------------------------------------------------
 * امضای سورس — جدیدترین mtime + تعداد + حجم فایل‌های «داخل زیپ»
 * (db/ و download/ و لاگ‌ها خارج‌اند؛ کش ۳۰ ثانیه‌ای برای سبکی)
 * ------------------------------------------------------------ */
let sigCache: { at: number; sig: SourceSignature } | null = null;

export async function computeSourceSignature(): Promise<SourceSignature> {
  if (sigCache && Date.now() - sigCache.at < SIGNATURE_TTL_MS) return sigCache.sig;
  const root = process.cwd();
  let maxMtimeMs = 0;
  let fileCount = 0;
  let totalBytes = 0;
  const walk = async (dirRel: string): Promise<void> => {
    const entries = await readdir(dirRel ? path.join(root, dirRel) : root, {
      withFileTypes: true,
    }).catch(() => []);
    for (const e of entries) {
      const rel = dirRel ? `${dirRel}/${e.name}` : e.name;
      if (isExcludedRel(rel)) continue;
      if (e.isDirectory()) {
        await walk(rel);
      } else if (e.isFile()) {
        fileCount += 1;
        const st = await stat(path.join(root, rel)).catch(() => null);
        if (st) {
          totalBytes += st.size;
          if (st.mtimeMs > maxMtimeMs) maxMtimeMs = st.mtimeMs;
        }
      }
    }
  };
  await walk("");
  const sig: SourceSignature = {
    maxMtimeMs: Math.floor(maxMtimeMs),
    fileCount,
    totalBytes,
  };
  sigCache = { at: Date.now(), sig };
  return sig;
}

/* ------------------------------------------------------------
 * ابزارهای عمومی
 * ------------------------------------------------------------ */
export async function sha256File(file: string): Promise<string> {
  const hash = createHash("sha256");
  await pipeline(createReadStream(file), hash);
  return hash.digest("hex");
}

function run(
  cmd: string,
  args: string[],
  opts: { cwd: string }
): Promise<void> {
  return new Promise((resolve, reject) => {
    execFile(
      cmd,
      args,
      { cwd: opts.cwd, timeout: 240_000, maxBuffer: 4 * 1024 * 1024 },
      (err, stdout, stderr) => {
        if (err) {
          reject(new Error(`${cmd} failed: ${String(stderr || stdout || err.message)}`));
        } else {
          resolve();
        }
      }
    );
  });
}

async function persistManifest(m: SourceManifest): Promise<void> {
  await writeFile(manifestPath(), JSON.stringify(m, null, 2), "utf8").catch(() => {});
  // کش سازگار با sourceSha256 قدیمی و اسکریپت‌های بسته‌بندی مالک
  try {
    const st = await stat(latestZipPath());
    await writeFile(
      shaCachePath(),
      JSON.stringify({
        file: LATEST_ZIP_NAME,
        size: st.size,
        mtimeMs: Math.floor(st.mtimeMs),
        sha256: m.sha256,
      }),
      "utf8"
    );
  } catch {
    /* اختیاری */
  }
}

export async function readManifest(): Promise<SourceManifest | null> {
  try {
    const raw = JSON.parse((await readFile(manifestPath(), "utf8")).trim()) as SourceManifest;
    if (
      raw &&
      raw.fileName === LATEST_ZIP_NAME &&
      Number.isFinite(raw.size) &&
      raw.size > 0 &&
      /^[a-f0-9]{64}$/.test(raw.sha256 || "")
    ) {
      return raw;
    }
    return null;
  } catch {
    return null;
  }
}

/** ساخت مانیفست از روی فایل موجود روی دیسک (بدون بازتولید زیپ) */
async function manifestFromCurrentZip(st: { size: number; mtimeMs: number }): Promise<SourceManifest> {
  const sha256 = await sha256File(latestZipPath());
  const m: SourceManifest = {
    fileName: LATEST_ZIP_NAME,
    size: st.size,
    sha256,
    chunkSize: CHUNK_SIZE,
    chunkCount: Math.ceil(st.size / CHUNK_SIZE),
    generatedAt: new Date(st.mtimeMs).toISOString(),
    source: null, // ناشناخته → بازتولید پس‌زمینه در صورت نیاز فعال می‌شود
  };
  await persistManifest(m);
  return m;
}

/** seed فوری از جدیدترین بستهٔ نسخه‌دار مالک (کپی سریع — بدون هزینهٔ zip) */
async function seedFromVersionedZip(): Promise<boolean> {
  const names = await readdir(dlDir()).catch(() => [] as string[]);
  let best: { name: string; v: number } | null = null;
  for (const n of names) {
    const m = n.match(/^rentalos-v(\d+)-complete-source\.zip$/);
    if (m) {
      const v = Number(m[1] ?? 0);
      if (!best || v > best.v) best = { name: n, v };
    }
  }
  if (!best) return false;
  try {
    await copyFile(path.join(dlDir(), best.name), latestZipPath());
    return true;
  } catch {
    return false;
  }
}

/* ------------------------------------------------------------
 * بازتولید زیپ — zip CLI (بدون وابستگی جدید)، دیتابیس از staging
 * ------------------------------------------------------------ */
let regenInFlight: Promise<SourceManifest | null> | null = null;
export function isRegenerating(): boolean {
  return regenInFlight !== null;
}

export function regenerateSourceZip(): Promise<SourceManifest | null> {
  if (regenInFlight) return regenInFlight;
  regenInFlight = (async () => {
    const root = process.cwd();
    const stage = await mkdtemp(path.join(os.tmpdir(), "rental-db-"));
    const tmpZip = path.join(os.tmpdir(), `rental-source-${Date.now()}.zip`);
    try {
      await mkdir(dlDir(), { recursive: true });

      // ۱) دیتابیس: کپی امن (بدون wal/shm) — همان رویهٔ v73 بدون sqlite3 CLI
      const dbMain = path.join(root, "db", "custom.db");
      const dbStaged = path.join(stage, "db", "custom.db");
      if (await fileExists(dbMain)) {
        await mkdir(path.join(stage, "db"), { recursive: true });
        await copyFile(dbMain, dbStaged);
      }

      // ۲) زیپ کامل سورس (db/* کنار گذاشته شد — مرحلهٔ بعد اضافه می‌شود)
      await run("zip", ["-r", "-q", tmpZip, ".", "-x", ...ZIP_EXCLUDES], { cwd: root });

      // ۳) افزودن db/custom.db با «نام درست» از staging
      if (await fileExists(dbStaged)) {
        await run("zip", ["-q", tmpZip, "db/custom.db"], { cwd: stage });
      }

      // ۴) جابه‌جایی اتمی به download/rental-source-latest.zip
      const tmpFinal = path.join(dlDir(), `.tmp-${LATEST_ZIP_NAME}`);
      await copyFile(tmpZip, tmpFinal);
      await rename(tmpFinal, latestZipPath());

      // ۵) مانیفست + کش SHA (بعد از تولید؛ download/ و db/ در امضا نیستند)
      const st = await stat(latestZipPath());
      const sha256 = await sha256File(latestZipPath());
      const sig = await computeSourceSignature();
      const m: SourceManifest = {
        fileName: LATEST_ZIP_NAME,
        size: st.size,
        sha256,
        chunkSize: CHUNK_SIZE,
        chunkCount: Math.ceil(st.size / CHUNK_SIZE),
        generatedAt: new Date().toISOString(),
        source: sig,
      };
      await persistManifest(m);
      console.log(
        `[source-zip] regenerated: ${LATEST_ZIP_NAME} (${st.size} bytes, ${m.chunkCount} chunks, sha ${sha256.slice(0, 12)}…)`
      );
      return m;
    } catch (e) {
      console.error("[source-zip] regenerate failed:", e);
      return null;
    } finally {
      regenInFlight = null;
      await rm(stage, { recursive: true, force: true }).catch(() => {});
      await rm(tmpZip, { force: true }).catch(() => {});
    }
  })();
  return regenInFlight;
}

export interface EnsureResult {
  manifest: SourceManifest | null;
  /** true = سورس عوض شده و بازتولید پس‌زمینه در جریان است (نسخهٔ فعلی سرو می‌شود) */
  refreshing: boolean;
}

/**
 * تضمین وجود زیپ + مانیفست. سبک است (بدون zip در مسیر عادی):
 *  • مسیر عادی: خواندن مانیفست → در صورت کهنگی، بازتولید پس‌زمینه.
 *  • force (refresh=1 ادمین): بازتولید هم‌زمان و کامل.
 *  • فایل نبود: seed فوری از بستهٔ نسخه‌دار، سپس بازتولید پس‌زمینه.
 */
export async function ensureSourceZip(opts: { force?: boolean } = {}): Promise<EnsureResult> {
  if (opts.force) {
    const m = await regenerateSourceZip();
    return { manifest: m ?? (await readManifest()), refreshing: false };
  }

  const zipSt = await stat(latestZipPath()).catch(() => null);

  if (!zipSt) {
    const seeded = await seedFromVersionedZip();
    if (seeded) {
      const st = await stat(latestZipPath());
      const m = await manifestFromCurrentZip({ size: st.size, mtimeMs: st.mtimeMs });
      if (!regenInFlight) void regenerateSourceZip(); // seed قدیمی است → تازه‌سازی پس‌زمینه
      return { manifest: m, refreshing: true };
    }
    // هیچ seed در دسترس نیست → اولین تولید (فقط همین یک درخواست صبر می‌کند)
    const m = await regenerateSourceZip();
    return { manifest: m, refreshing: false };
  }

  let manifest = await readManifest();
  if (!manifest || manifest.size !== zipSt.size) {
    // فایل هست ولی مانیفست ناسازگار/غایب (مثلاً جایگزینی دستی) → از روی خود فایل
    manifest = await manifestFromCurrentZip({ size: zipSt.size, mtimeMs: zipSt.mtimeMs });
  }

  // بازتولید پس‌زمینه فقط اگر سورسِ «کد» بعد از تولید عوض شده باشد
  const sig = await computeSourceSignature();
  const stale =
    !manifest.source ||
    manifest.source.fileCount !== sig.fileCount ||
    sig.maxMtimeMs > Date.parse(manifest.generatedAt) + 2000; // تلورانس ۲ ثانیه

  if (stale && !regenInFlight) {
    void regenerateSourceZip();
    return { manifest, refreshing: true };
  }
  return { manifest, refreshing: regenInFlight !== null };
}

/* ------------------------------------------------------------
 * حل فایل سرو‌شونده — latest مقدم، سپس بسته‌های قدیمی مالک
 * ------------------------------------------------------------ */
export async function resolveSourceZip(): Promise<{ file: string; versionLabel: string } | null> {
  if (await fileExists(latestZipPath())) {
    return { file: latestZipPath(), versionLabel: LATEST_ZIP_NAME };
  }
  const dir = dlDir();
  let dirOk = false;
  try {
    const st = await stat(dir);
    dirOk = st.isDirectory();
  } catch {
    dirOk = false;
  }
  if (!dirOk) return null;

  for (const finalName of ["rentalos-source-final.zip", "hoshhesab-source-final.zip"]) {
    const p = path.join(dir, finalName);
    if (await fileExists(p)) return { file: p, versionLabel: finalName };
  }

  const names = await readdir(dir).catch(() => [] as string[]);
  const patterns: Array<{ re: RegExp; brandScore: number }> = [
    { re: /^rentalos-v(\d+)-complete-source\.zip$/, brandScore: 1000 },
    { re: /^hooshhesab-v(\d+)-complete-source\.zip$/, brandScore: 0 },
  ];
  let best: { file: string; label: string; v: number; brandScore: number } | null = null;
  for (const n of names) {
    for (const p of patterns) {
      const m = n.match(p.re);
      if (m) {
        const v = Number(m[1] ?? 0);
        if (!best || p.brandScore + v > best.brandScore + best.v) {
          best = { file: path.join(dir, n), label: n, v, brandScore: p.brandScore };
        }
      }
    }
  }
  return best ? { file: best.file, versionLabel: best.label } : null;
}

/* ------------------------------------------------------------
 * انقضا + احراز دسترسی — مشترک بین route/chunk/manifest
 * (سوپرادمین یا کلید مالک؛ production بدون env = fail-closed)
 * ------------------------------------------------------------ */
export async function isSourceExpired(): Promise<boolean> {
  if (process.env.SOURCE_DOWNLOAD_EXPIRED === "1") return true;
  try {
    await readFile(expiredMarkerPath());
    return true;
  } catch {
    return false;
  }
}

export async function isSourceAuthorized(req: NextRequest): Promise<boolean> {
  const authHeader = req.headers.get("authorization");
  if (authHeader?.startsWith("Bearer ")) {
    const { verifyToken } = await import("@/lib/platform-auth");
    const payload = verifyToken(authHeader.substring(7));
    if (payload?.type === "superadmin") return true;
  }
  const key = req.nextUrl.searchParams.get("key");
  const { effectiveOwnerKey } = await import("@/lib/source-download");
  const expected = await effectiveOwnerKey();
  return Boolean(expected && key && key === expected);
}
