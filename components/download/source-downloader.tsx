"use client";

import * as React from "react";
import {
  Download,
  RefreshCw,
  ShieldCheck,
  CheckCircle2,
  AlertTriangle,
  Ban,
  RotateCcw,
  HardDriveDownload,
  Wifi,
  Zap,
  KeyRound,
  Loader2,
  Link2,
  FileStack,
  Copy,
  Pause,
  Play,
  XCircle,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { cn } from "@/lib/utils";

/* ============================================================
 * SourceDownloader — دانلودر تکه‌تکهٔ سورس رنتال (v74 / DL-1)
 * ============================================================
 *  • مانیفست: GET /api/download-source/manifest
 *    (size, sha256, chunkCount, generatedAt)
 *  • دانلود تکه‌به‌تکه: GET /api/download-source/chunk?index=N (۲MB)
 *    با حداکثر ۳ تلاش مجدد در هر تکه (backoff تصاعدی ۱/۲/۴ ثانیه)
 *    + fallback خودکار به Range روی مسیر اصلی اگر مسیر تکه نبود
 *  • ماندگاری کامل در IndexedDB (تکه‌ها + پیشرفت + مانیفست) →
 *    رفرش مرورگر/قطعی اینترنت = ادامهٔ «دقیقاً از همان‌جا»:
 *    مانیفست تازه گرفته می‌شود، sha256 جلسهٔ قبل با آن مقایسه می‌شود،
 *    تکه‌های سالم نگه داشته می‌شوند و فقط بقیه گرفته می‌شود.
 *  • اسمبل سمت کلاینت (Blob از تکه‌ها) + صحت‌سنجی حجم و SHA-256
 *    جریانی (پیاده‌سازی سازگار با crypto.subtle) — فقط بعد از تطابق،
 *    ذخیرهٔ zip شروع می‌شود؛ در عدم تطابق: پاک‌سازی + شروع از نو.
 *  • سرعت (MB/s) + زمان باقی‌مانده (ETA) + درصد + تلاش‌های مجدد
 *  • دکمه‌ها: توقف/ادامه، انصراف (پاک‌سازی کامل)
 * ============================================================ */

interface Manifest {
  available: boolean;
  expired?: boolean;
  fileName?: string;
  size?: number;
  sha256?: string;
  chunkSize?: number;
  chunkCount?: number;
  generatedAt?: string;
  /** سرویس در حال ساخت نسخهٔ تازه است؛ همین نسخه معتبر است */
  refreshing?: boolean;
  error?: string;
  devMode?: boolean;
}

const DB_NAME = "rentalos_source_dl";
const STORE = "chunks";
const META_KEY = "meta";
const PROGRESS_KEY = "progress";
// DL-1: تلاش‌های مجدد خودکار در هر تکه — با backoff بلند (۲ تا ۴۵ ثانیه)
// پنجرهٔ ~۱۰۰ ثانیه‌ای می‌سازد تا ری‌استارت‌های سرور/قطعی‌های کوتاه اینترنت
// خودکار جذب شوند و «failed to download» وسط کار دیگر رخ ندهد.
const MAX_RETRIES_PER_CHUNK = 6;
const BACKOFFS_MS = [2000, 4000, 8000, 15000, 30000, 45000];
// پس از اتمام تلاش‌های یک تکه: تا ۶ «راندِ ادامهٔ خودکار» (هر کدام ۲۰ ثانیه
// صبر + تلاش دوباره) — جمعاً پوشش ~۱۲ دقیقه قطعی بدون دخالت کاربر.
const MAX_AUTO_RESUME_ROUNDS = 6;
const AUTO_RESUME_WAIT_S = 20;
const DEFAULT_CHUNK = 2 * 1024 * 1024;

const FA_DIGITS = ["۰", "۱", "۲", "۳", "۴", "۵", "۶", "۷", "۸", "۹"];
const fa = (n: number | string) => String(n).replace(/\d/g, (d) => FA_DIGITS[Number(d)]);
const fmtSize = (b: number) => {
  if (b >= 1024 * 1024 * 1024) return `${fa((b / 1024 / 1024 / 1024).toFixed(2))} گیگابایت`;
  if (b >= 1024 * 1024) return `${fa((b / 1024 / 1024).toFixed(1))} مگابایت`;
  return `${fa(Math.round(b / 1024))} کیلوبایت`;
};
const fmtSpeed = (bytesPerSec: number) => {
  if (bytesPerSec >= 1024 * 1024) return `${fa((bytesPerSec / 1024 / 1024).toFixed(2))} مگابایت/ثانیه`;
  if (bytesPerSec >= 1024) return `${fa(Math.round(bytesPerSec / 1024))} کیلوبایت/ثانیه`;
  return `${fa(Math.round(bytesPerSec))} بایت/ثانیه`;
};
const fmtEta = (sec: number) => {
  if (!Number.isFinite(sec) || sec <= 0) return "—";
  if (sec < 60) return `${fa(Math.round(sec))} ثانیه`;
  if (sec < 3600) return `${fa(Math.floor(sec / 60))} دقیقه و ${fa(Math.round(sec % 60))} ثانیه`;
  return `${fa(Math.floor(sec / 3600))} ساعت و ${fa(Math.floor((sec % 3600) / 60))} دقیقه`;
};
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

/* ---------- IndexedDB ---------- */
function openDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, 1);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(STORE)) db.createObjectStore(STORE);
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

function idbGet<T>(db: IDBDatabase, key: string): Promise<T | undefined> {
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE, "readonly");
    const req = tx.objectStore(STORE).get(key);
    req.onsuccess = () => resolve(req.result as T | undefined);
    req.onerror = () => reject(req.error);
  });
}

function idbPut(db: IDBDatabase, key: string, value: unknown): Promise<void> {
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE, "readwrite");
    tx.objectStore(STORE).put(value, key);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
}

function idbDelete(db: IDBDatabase, key: string): Promise<void> {
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE, "readwrite");
    tx.objectStore(STORE).delete(key);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
}

function idbClear(db: IDBDatabase): Promise<void> {
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE, "readwrite");
    tx.objectStore(STORE).clear();
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
}

/* ---------- SHA-256 جریانی (سازگار با crypto.subtle) ----------
 * تکه‌به‌تکه از IndexedDB خوانده و هش می‌شود؛ هیچ کپی کل-فایلی در RAM
 * ساخته نمی‌شود (حداکثر ~۲MB حافظه) → کرش تب روی لپ‌تاپ ضعیف ممکن نیست. */
class Sha256Stream {
  private h = new Uint32Array([
    0x6a09e667, 0xbb67ae85, 0x3c6ef372, 0xa54ff53a, 0x510e527f, 0x9b05688c, 0x1f83d9ab, 0x5be0cd19,
  ]);
  private k = new Uint32Array([
    0x428a2f98, 0x71374491, 0xb5c0fbcf, 0xe9b5dba5, 0x3956c25b, 0x59f111f1, 0x923f82a4, 0xab1c5ed5,
    0xd807aa98, 0x12835b01, 0x243185be, 0x550c7dc3, 0x72be5d74, 0x80deb1fe, 0x9bdc06a7, 0xc19bf174,
    0xe49b69c1, 0xefbe4786, 0x0fc19dc6, 0x240ca1cc, 0x2de92c6f, 0x4a7484aa, 0x5cb0a9dc, 0x76f988da,
    0x983e5152, 0xa831c66d, 0xb00327c8, 0xbf597fc7, 0xc6e00bf3, 0xd5a79147, 0x06ca6351, 0x14292967,
    0x27b70a85, 0x2e1b2138, 0x4d2c6dfc, 0x53380d13, 0x650a7354, 0x766a0abb, 0x81c2c92e, 0x92722c85,
    0xa2bfe8a1, 0xa81a664b, 0xc24b8b70, 0xc76c51a3, 0xd192e819, 0xd6990624, 0xf40e3585, 0x106aa070,
    0x19a4c116, 0x1e376c08, 0x2748774c, 0x34b0bcb5, 0x391c0cb3, 0x4ed8aa4a, 0x5b9cca4f, 0x682e6ff3,
    0x748f82ee, 0x78a5636f, 0x84c87814, 0x8cc70208, 0x90befffa, 0xa4506ceb, 0xbef9a3f7, 0xc67178f2,
  ]);
  private buf = new Uint8Array(64);
  private bufLen = 0;
  private lenHi = 0;
  private lenLo = 0;

  update(data: Uint8Array): void {
    this.lenLo = (this.lenLo + data.length) >>> 0;
    if (this.lenLo < data.length) this.lenHi = (this.lenHi + 1) >>> 0;
    let i = 0;
    if (this.bufLen > 0) {
      const need = 64 - this.bufLen;
      const take = Math.min(need, data.length);
      this.buf.set(data.subarray(0, take), this.bufLen);
      this.bufLen += take;
      i = take;
      if (this.bufLen === 64) {
        this.compress(this.buf, 0);
        this.bufLen = 0;
      }
    }
    for (; i + 64 <= data.length; i += 64) this.compress(data, i);
    if (i < data.length) {
      this.buf.set(data.subarray(i), 0);
      this.bufLen = data.length - i;
    }
  }

  private compress(b: Uint8Array, off: number): void {
    const w = new Uint32Array(64);
    for (let i = 0; i < 16; i++) w[i] = (b[off + i * 4] << 24) | (b[off + i * 4 + 1] << 16) | (b[off + i * 4 + 2] << 8) | b[off + i * 4 + 3];
    for (let i = 16; i < 64; i++) {
      const s0 = this.rotr(w[i - 15], 7) ^ this.rotr(w[i - 15], 18) ^ (w[i - 15] >>> 3);
      const s1 = this.rotr(w[i - 2], 17) ^ this.rotr(w[i - 2], 19) ^ (w[i - 2] >>> 10);
      w[i] = (w[i - 16] + s0 + w[i - 7] + s1) >>> 0;
    }
    let [a, bb, c, d, e, f, g, h] = this.h;
    for (let i = 0; i < 64; i++) {
      const S1 = this.rotr(e, 6) ^ this.rotr(e, 11) ^ this.rotr(e, 25);
      const ch = (e & f) ^ (~e & g);
      const t1 = (h + S1 + ch + this.k[i] + w[i]) >>> 0;
      const S0 = this.rotr(a, 2) ^ this.rotr(a, 13) ^ this.rotr(a, 22);
      const maj = (a & bb) ^ (a & c) ^ (bb & c);
      const t2 = (S0 + maj) >>> 0;
      h = g; g = f; f = e; e = (d + t1) >>> 0;
      d = c; c = bb; bb = a; a = (t1 + t2) >>> 0;
    }
    this.h[0] = (this.h[0] + a) >>> 0; this.h[1] = (this.h[1] + bb) >>> 0;
    this.h[2] = (this.h[2] + c) >>> 0; this.h[3] = (this.h[3] + d) >>> 0;
    this.h[4] = (this.h[4] + e) >>> 0; this.h[5] = (this.h[5] + f) >>> 0;
    this.h[6] = (this.h[6] + g) >>> 0; this.h[7] = (this.h[7] + h) >>> 0;
  }

  private rotr(x: number, n: number): number {
    return ((x >>> n) | (x << (32 - n))) >>> 0;
  }

  digest(): string {
    const bitLenLo = (this.lenLo << 3) >>> 0;
    const bitLenHi = ((this.lenLo >>> 29) | (this.lenHi << 3)) >>> 0;
    this.update(new Uint8Array([0x80]));
    while (this.bufLen !== 56) this.update(new Uint8Array([0]));
    const tail = new Uint8Array(8);
    new DataView(tail.buffer).setUint32(0, bitLenHi);
    new DataView(tail.buffer).setUint32(4, bitLenLo);
    this.update(tail);
    const out = new Uint8Array(32);
    const dv = new DataView(out.buffer);
    for (let i = 0; i < 8; i++) dv.setUint32(i * 4, this.h[i]);
    return Array.from(out).map((b) => b.toString(16).padStart(2, "0")).join("");
  }
}

/* ---------- خطاهای موتور دانلود ---------- */
class ExpiredError extends Error {}
class NeedKeyError extends Error {}
class NoChunkEndpointError extends Error {}
class BadLengthError extends Error {}

type Phase =
  | "meta"
  | "idle"
  | "downloading"
  | "waitingResume" // قطعی — ادامهٔ خودکار با شمارش معکوس
  | "paused" // توقف پس از خطا/دستور — پیشرفت حفظ است
  | "assembling"
  | "hashing"
  | "done"
  | "error"
  | "expired"
  | "needKey";

const OWNER_KEY_STORAGE = "rentalos_dl_owner_key";

export function SourceDownloader() {
  const [meta, setMeta] = React.useState<Manifest | null>(null);
  const [phase, setPhase] = React.useState<Phase>("meta");
  const [received, setReceived] = React.useState(0);
  const [retries, setRetries] = React.useState(0);
  const [activeChunk, setActiveChunk] = React.useState(0);
  const [speed, setSpeed] = React.useState(0);
  const [eta, setEta] = React.useState(0);
  const [message, setMessage] = React.useState<string>("");
  const [hashOk, setHashOk] = React.useState<boolean | null>(null);
  const [resumable, setResumable] = React.useState(0); // بایت‌های ذخیره‌شدهٔ جلسهٔ قبل
  const [ownerKey, setOwnerKey] = React.useState<string>("");
  const [expireMsg, setExpireMsg] = React.useState("");
  const [isAdmin, setIsAdmin] = React.useState(false);
  const [expireOpen, setExpireOpen] = React.useState(false);
  const [partsOpen, setPartsOpen] = React.useState(false);
  const [copied, setCopied] = React.useState(false);
  const [copiedSha, setCopiedSha] = React.useState(false);
  const [resumeCountdown, setResumeCountdown] = React.useState(0);
  const cancelRef = React.useRef(false);
  const speedSamplesRef = React.useRef<Array<{ t: number; bytes: number }>>([]);
  const modeRef = React.useRef<"chunk" | "range">("chunk");
  const mismatchRestartedRef = React.useRef(false);
  // FIX(DL-stability): شمارندهٔ راندهای «ادامهٔ خودکار» پس از قطعی کامل —
  // با هر تکهٔ موفق ریست می‌شود تا هر قطعی جدید بودجهٔ تازه داشته باشد
  const autoResumeRoundRef = React.useRef(0);

  // کلید دسترسی مالک: ?key= در URL یا ذخیره‌شدهٔ قبلی
  React.useEffect(() => {
    let initial = "";
    try {
      const fromUrl = new URLSearchParams(window.location.search).get("key") || "";
      initial = fromUrl || localStorage.getItem(OWNER_KEY_STORAGE) || "";
    } catch {
      /* private mode */
    }
    setOwnerKey(initial);
  }, []);

  const updateOwnerKey = React.useCallback((v: string) => {
    setOwnerKey(v);
    try {
      if (v) localStorage.setItem(OWNER_KEY_STORAGE, v);
      else localStorage.removeItem(OWNER_KEY_STORAGE);
    } catch {
      /* ignore */
    }
  }, []);

  React.useEffect(() => {
    try {
      setIsAdmin(Boolean(localStorage.getItem("hoshhesab_admin_token")));
    } catch {
      /* حالت خصوصی مرورگر */
    }
  }, []);

  const authHeaders = React.useMemo<HeadersInit>(() => {
    const h: Record<string, string> = {};
    try {
      const token =
        localStorage.getItem("hoshhesab_admin_token") || localStorage.getItem("hoshhesab_user_token");
      if (token) h["Authorization"] = `Bearer ${token}`;
    } catch {
      /* ignore */
    }
    return h;
  }, []);

  const apiUrl = React.useCallback(
    (keyOverride?: string) => {
      const base = "/api/download-source";
      const k = keyOverride ?? ownerKey;
      if (k) return `${base}?key=${encodeURIComponent(k)}`;
      return base;
    },
    [ownerKey]
  );

  /* ---------- مانیفست (با fallback به meta قدیمی) ---------- */
  const loadMeta = React.useCallback(async () => {
    setPhase("meta");
    try {
      let data: Manifest | null = null;
      try {
        const res = await fetch("/api/download-source/manifest", { cache: "no-store" });
        if (res.ok) data = (await res.json()) as Manifest;
      } catch {
        /* مسیر مانیفست نبود → meta قدیمی */
      }
      if (!data || !data.available) {
        const res2 = await fetch("/api/download-source?meta=1", { cache: "no-store" });
        data = (await res2.json()) as Manifest;
      }
      setMeta(data);
      if (data.expired) setPhase("expired");
      else if (data.available) {
        setPhase("idle");
        // بازیابی پیشرفت جلسهٔ قبل (بدون خواندن حجم تکه‌ها)
        try {
          const db = await openDb();
          const saved = await idbGet<{ sha256: string }>(db, META_KEY);
          const prog = await idbGet<{ sha256: string; received: number }>(db, PROGRESS_KEY);
          if (saved?.sha256 && saved.sha256 === data.sha256 && prog?.received && prog.sha256 === data.sha256) {
            setResumable(Math.min(prog.received, data.size || prog.received));
          } else {
            setResumable(0);
          }
        } catch {
          /* ignore */
        }
      } else {
        setPhase("error");
        setMessage(data.error || "بستهٔ سورس یافت نشد");
      }
    } catch {
      setPhase("error");
      setMessage("خطا در دریافت اطلاعات بسته");
    }
  }, []);

  React.useEffect(() => {
    void loadMeta();
  }, [loadMeta]);

  /* ---------- دریافت یک تکه (مسیر تکه → fallback به Range) ---------- */
  const fetchChunk = React.useCallback(
    async (index: number, expectedLen: number, start: number, end: number): Promise<ArrayBuffer> => {
      const qs = ownerKey ? `key=${encodeURIComponent(ownerKey)}&` : "";
      const url =
        modeRef.current === "chunk"
          ? `/api/download-source/chunk?${qs}index=${index}`
          : `/api/download-source${qs ? `?${qs.slice(0, -1)}` : ""}`;
      const headers: Record<string, string> = { ...(authHeaders as Record<string, string>) };
      if (modeRef.current === "range") headers["Range"] = `bytes=${start}-${end}`;
      const res = await fetch(url, { headers, cache: "no-store" });
      if (res.status === 200 || res.status === 206) {
        const buf = await res.arrayBuffer();
        // تکهٔ سالم دقیقاً باید به اندازهٔ موردانتظار باشد — تکهٔ ناقص/کاملِ
        // اشتباه هرگز ذخیره نمی‌شود (ضدخرابی)
        if (buf.byteLength !== expectedLen) throw new BadLengthError();
        return buf;
      }
      if (res.status === 410) throw new ExpiredError();
      if (res.status === 403) throw new NeedKeyError();
      if (res.status === 404 && modeRef.current === "chunk") throw new NoChunkEndpointError();
      throw new Error(`HTTP ${res.status}`);
    },
    [authHeaders, ownerKey]
  );

  /* ---------- موتور دانلود تکه‌تکه + ادامهٔ دقیق ---------- */
  // FIX(lint): ارجاع بازگشتی — ref نسخهٔ فعلی را نگه می‌دارد تا بازسازی خودکار
  // بعد از خطای چک‌سام بدون ارجاع قبل از اعلان ممکن باشد.
  const startDownloadRef = React.useRef<(() => Promise<void>) | null>(null);
  const startDownload = React.useCallback(async () => {
    if (!meta?.size || !meta.sha256) return;
    cancelRef.current = false;
    autoResumeRoundRef.current = 0;
    setResumeCountdown(0);
    setPhase("downloading");
    setMessage("");
    setHashOk(null);
    setRetries(0);
    speedSamplesRef.current = [];

    const db = await openDb().catch(() => null);
    if (!db) {
      setPhase("error");
      setMessage("مرورگر شما IndexedDB را پشتیبانی نمی‌کند");
      return;
    }

    const CHUNK = meta.chunkSize || DEFAULT_CHUNK;
    const total = meta.size;
    const chunkCount = meta.chunkCount || Math.ceil(total / CHUNK);
    const expectedLen = (i: number) => Math.min(CHUNK, total - i * CHUNK);

    // ادامهٔ دقیق: مانیفست فعلی با جلسهٔ قبل مقایسه می‌شود — اگر سرور
    // بستهٔ جدیدی دارد (sha متفاوت)، تکه‌های قدیمی دور ریخته می‌شوند.
    const saved = await idbGet<{ fileName: string; sha256: string; size: number }>(db, META_KEY);
    if (!saved || saved.sha256 !== meta.sha256) {
      await idbClear(db);
      await idbPut(db, META_KEY, { fileName: meta.fileName, sha256: meta.sha256, size: total });
      setResumable(0);
    }

    let done = 0;
    for (let i = 0; i < chunkCount; i++) {
      if (cancelRef.current) return;

      // از قبل داریم؟ (ادامه پس از رفرش/قطعی)
      const existing = await idbGet<ArrayBuffer>(db, `chunk:${i}`);
      if (existing && existing.byteLength === expectedLen(i)) {
        done += existing.byteLength;
        setReceived(done);
        continue;
      }
      if (existing) await idbDelete(db, `chunk:${i}`).catch(() => {}); // تکهٔ خراب قبلی → حذف

      const start = i * CHUNK;
      const end = Math.min(start + CHUNK, total) - 1;
      let attempt = 0;
      let buf: ArrayBuffer | null = null;

      while (attempt < MAX_RETRIES_PER_CHUNK && !buf && !cancelRef.current) {
        try {
          setActiveChunk(i + 1);
          buf = await fetchChunk(i, expectedLen(i), start, end);
        } catch (err) {
          if (err instanceof ExpiredError) {
            setPhase("expired");
            return;
          }
          if (err instanceof NeedKeyError) {
            setPhase("needKey");
            setMessage(
              "برای دانلود سورس، کلید دسترسی مالک لازم است (یا از پنل وارد شوید). کلید را در فیلد زیر وارد کنید و دوباره بزنید."
            );
            return;
          }
          if (err instanceof NoChunkEndpointError) {
            // مسیر تکه در دسترس نیست (نسخهٔ قدیمی سرور) → حالت سازگار
            modeRef.current = "range";
            setMessage("حالت سازگار فعال شد — دانلود با Range روی مسیر اصلی ادامه می‌یابد");
            continue; // تلاش شمرده نمی‌شود
          }
          attempt += 1;
          setRetries(attempt);
          setMessage(
            `قطعی ارتباط — تلاش مجدد تکهٔ ${fa(i + 1)} از ${fa(chunkCount)} (${fa(attempt)} از ${fa(
              MAX_RETRIES_PER_CHUNK
            )})… پیشرفت حفظ شده است`
          );
          // backoff تصاعدی بلند: ۲s، ۴s، ۸s، ۱۵s، ۳۰s، ۴۵s — ری‌استارت سرور
          // (۳۰ تا ۶۰ ثانیه) هم جذب می‌شود؛ فقط قطعی‌های طولانی به pause می‌رسند
          await sleep(BACKOFFS_MS[Math.min(attempt - 1, BACKOFFS_MS.length - 1)]);
        }
      }

      if (!buf) {
        if (cancelRef.current) return;
        // FIX(DL-stability — «failed to download file» وسط کار):
        // ۶ تلاش ناموفق ≠ خطای نهایی — تا MAX_AUTO_RESUME_ROUNDS بار،
        // ۲۰ ثانیه صبر و «خودکار» از همان تکه ادامه می‌دهیم (شمارش معکوس
        // قابل مشاهده). این ری‌استارت‌های سرورِ محیط پیش‌نمایش و قطعی‌های
        // اینترنت را بدون هیچ کلیکی رد می‌کند؛ پیشرفت هیچ‌وقت از بین نمی‌رود.
        if (autoResumeRoundRef.current < MAX_AUTO_RESUME_ROUNDS) {
          autoResumeRoundRef.current += 1;
          const round = autoResumeRoundRef.current;
          setPhase("waitingResume");
          for (let s = AUTO_RESUME_WAIT_S; s > 0; s--) {
            if (cancelRef.current) return;
            setResumeCountdown(s);
            setMessage(
              `اتصال قطع است — ادامهٔ خودکار تلاش ${fa(round)} از ${fa(MAX_AUTO_RESUME_ROUNDS)} تا ${fa(
                s
              )} ثانیه دیگر… (پیشرفت ${fmtSize(done)} حفظ شده است)`
            );
            await sleep(1000);
            // اگر اینترنت برگشت، صبر را کوتاه کن
            if (s > 3 && typeof navigator !== "undefined" && navigator.onLine === false) {
              // آفلاین واقعی — همان صبر ادامه دارد
            } else if (
              s > 2 &&
              typeof navigator !== "undefined" &&
              navigator.onLine === true &&
              s > AUTO_RESUME_WAIT_S - 2
            ) {
              // همین اوایل وصل است — دو ثانیه‌ای بخواب و برو سراغ تلاش
              await sleep(1500);
              break;
            }
          }
          setPhase("downloading");
          i -= 1; // همین تکه دوباره (حلقهٔ for خودش i++ می‌کند)
          continue;
        }
        // توقفِ «قابل ادامه» — فقط بعد از exhausted شدن همهٔ راندهای خودکار
        setPhase("paused");
        setMessage(
          `تکهٔ ${fa(i + 1)} پس از ${fa(MAX_RETRIES_PER_CHUNK)} تلاش و ${fa(
            MAX_AUTO_RESUME_ROUNDS
          )} ادامهٔ خودکار دریافت نشد — اتصال اینترنت را بررسی کنید و «ادامهٔ دانلود» را بزنید؛ پیشرفت (${fmtSize(
            done
          )}) حفظ شده است`
        );
        return;
      }

      // تکهٔ موفق → بودجهٔ ادامهٔ خودکار ریست می‌شود (قطعی بعدی پوشش تازه دارد)
      autoResumeRoundRef.current = 0;
      setPhase("downloading");

      await idbPut(db, `chunk:${i}`, buf);
      done += buf.byteLength;
      setReceived(done);
      setResumable(0);
      await idbPut(db, PROGRESS_KEY, { sha256: meta.sha256, received: done, updatedAt: Date.now() });

      // سرعت (پنجرهٔ ۵ ثانیه) + ETA
      const now = performance.now();
      speedSamplesRef.current.push({ t: now, bytes: buf.byteLength });
      speedSamplesRef.current = speedSamplesRef.current.filter((s) => now - s.t <= 5000);
      const windowBytes = speedSamplesRef.current.reduce((a, s) => a + s.bytes, 0);
      const windowSpan = Math.max(
        250,
        now - (speedSamplesRef.current[0]?.t ?? now)
      );
      const bps = (windowBytes / windowSpan) * 1000;
      setSpeed(bps);
      setEta(bps > 1 ? (total - done) / bps : 0);
    }

    if (cancelRef.current) return;

    // اسمبل + هش «جریانی»: هر تکه از IndexedDB خوانده می‌شود، هم‌زمان
    // هش و به Blob کوچک تبدیل می‌شود (مرورگر می‌تواند روی دیسک بریزد)
    setPhase("hashing");
    const hasher = new Sha256Stream();
    const parts: BlobPart[] = [];
    let assembled = 0;
    for (let i = 0; i < chunkCount; i++) {
      if (cancelRef.current) return;
      const buf = await idbGet<ArrayBuffer>(db, `chunk:${i}`);
      if (!buf || buf.byteLength !== expectedLen(i)) {
        setPhase("error");
        setMessage(`تکهٔ ${fa(i + 1)} در حافظهٔ مرورگر یافت نشد/ناقص است — دوباره تلاش کنید`);
        return;
      }
      const view = new Uint8Array(buf);
      hasher.update(view);
      parts.push(new Blob([view], { type: "application/zip" }));
      assembled += buf.byteLength;
      setReceived(Math.min(total, Math.round(((i + 1) / chunkCount) * total)));
    }

    const hex = hasher.digest();

    // صحت‌سنجی نهایی: حجم + SHA-256 — فقط بعد از تطابقِ هر دو، ذخیره
    if (assembled !== total || hex !== meta.sha256) {
      setHashOk(false);
      await idbClear(db).catch(() => {});
      setReceived(0);
      setResumable(0);
      const warn = `چک‌سام مطابقت نداشت (پیش‌بینی ${meta.sha256.slice(0, 12)}…، دریافت‌شده ${hex.slice(
        0,
        12
      )}…) — بستهٔ خراب حذف شد و دانلود از نو شروع می‌شود`;
      setMessage(warn);
      if (!mismatchRestartedRef.current) {
        mismatchRestartedRef.current = true; // فقط یک بازسازی خودکار در هر جلسه
        await sleep(1800);
        // FIX(lint): ارجاع بازگشتی از طریق ref — startDownload قبل از اعلان خودش
        // در دسترس نیست؛ ref همیشه نسخهٔ فعلی callback را نگه می‌دارد.
        void startDownloadRef.current?.();
        return;
      }
      setPhase("error");
      setMessage(`${warn} — اگر دوباره تکرار شد، از «دانلود مستقیم» پایین استفاده کنید`);
      return;
    }

    setHashOk(true);
    setPhase("assembling");
    const blob = new Blob(parts, { type: "application/zip" });
    parts.length = 0;

    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = meta.fileName || "rental-source-latest.zip";
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 60_000);

    // پاک‌سازی IndexedDB — فایل سالم روی دیسک است؛ ۳۰MB حافظهٔ مرورگر آزاد می‌شود
    // و رفرش بعدی «ادامهٔ نیمه‌تمام» نشان نمی‌دهد
    await idbClear(db).catch(() => {});

    setPhase("done");
  }, [meta, authHeaders, ownerKey, fetchChunk]);

  // همگام‌سازی ref با آخرین نسخهٔ callback (برای بازسازی خودکار چک‌سام)
  // — داخل effect تا رندر خالص بماند (react-hooks/refs)
  React.useEffect(() => {
    startDownloadRef.current = startDownload;
  }, [startDownload]);

  const pause = React.useCallback(() => {
    cancelRef.current = true;
    setPhase("paused");
    setMessage("متوقف شد — پیشرفت در مرورگر ذخیره شده و با «ادامهٔ دانلود» از همان‌جا ادامه می‌یابد");
  }, []);

  const cancelAll = React.useCallback(async () => {
    cancelRef.current = true;
    try {
      const db = await openDb();
      await idbClear(db);
    } catch {
      /* ignore */
    }
    setReceived(0);
    setResumable(0);
    setRetries(0);
    setSpeed(0);
    setEta(0);
    setHashOk(null);
    setMessage("لغو شد و پیشرفت پاک شد — دفعهٔ بعد از ابتدا دانلود می‌شود");
    setPhase("idle");
  }, []);

  const doExpire = React.useCallback(
    async (undo = false) => {
      setExpireMsg("");
      try {
        const headers: Record<string, string> = { ...(authHeaders as Record<string, string>) };
        const key = ownerKey;
        const params = new URLSearchParams();
        if (undo) params.set("undo", "1");
        if (key) params.set("key", key);
        const qs = params.toString();
        const res = await fetch(`/api/download-source/expire${qs ? `?${qs}` : ""}`, {
          method: "POST",
          headers,
        });
        const data = await res.json();
        if (res.ok && data.success) {
          setExpireMsg(data.message);
          if (!undo) setPhase("expired");
          else void loadMeta();
        } else if (res.status === 403) {
          setExpireMsg("کلید دسترسی مالک لازم است — کلید را در فیلد «کلید دسترسی» وارد کنید");
        } else {
          setExpireMsg(data.error || "انقضا ناموفق بود — کلید را بررسی کنید");
        }
      } catch {
        setExpireMsg("خطا در ارتباط با سرور");
      }
    },
    [authHeaders, ownerKey, loadMeta]
  );

  const pct = meta?.size ? Math.min(100, Math.round((received / meta.size) * 100)) : 0;

  React.useEffect(() => {
    if (phase === "expired") setExpireOpen(true);
  }, [phase]);

  const partCount = meta?.size && meta.chunkSize ? Math.ceil(meta.size / meta.chunkSize) : 0;
  const directUrl =
    typeof window !== "undefined"
      ? `${window.location.origin}/api/download-source${ownerKey ? `?key=${encodeURIComponent(ownerKey)}` : ""}`
      : "/api/download-source";
  const copyDirect = async () => {
    try {
      await navigator.clipboard.writeText(directUrl);
      setCopied(true);
      setTimeout(() => setCopied(false), 2500);
    } catch {
      /* clipboard blocked */
    }
  };
  const copySha = async () => {
    if (!meta?.sha256) return;
    try {
      await navigator.clipboard.writeText(meta.sha256);
      setCopiedSha(true);
      setTimeout(() => setCopiedSha(false), 2500);
    } catch {
      /* clipboard blocked */
    }
  };

  return (
    <div className="space-y-5" dir="rtl">
      {/* کارت اصلی دانلود */}
      <Card className="gap-0 overflow-hidden rounded-3xl border-emerald-200/70 bg-gradient-to-b from-emerald-50/80 to-white py-0 shadow-lg dark:border-emerald-900/60 dark:from-emerald-950/40 dark:to-background">
        <div className="border-b border-emerald-100/70 bg-emerald-500/[.06] px-6 py-5 dark:border-emerald-900/60">
          <div className="flex items-center gap-3">
            <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-gradient-to-br from-emerald-500 to-teal-400 text-white shadow-lg shadow-emerald-500/25">
              <HardDriveDownload className="h-6 w-6" aria-hidden />
            </span>
            <div className="min-w-0 flex-1">
              <h2 className="text-base font-extrabold text-foreground">بستهٔ کامل سورس رنتال</h2>
              <p className="mt-0.5 truncate text-[12px] text-muted-foreground">
                {meta?.fileName
                  ? `${meta.fileName} — ${fmtSize(meta.size || 0)} — ${fa(meta.chunkCount || 0)} تکهٔ ۲ مگابایتی`
                  : "در حال دریافت اطلاعات…"}
              </p>
            </div>
            {meta?.sha256 && (
              <span className="hidden items-center gap-1.5 rounded-full border border-emerald-200 bg-white px-3 py-1 text-[10.5px] font-bold text-emerald-700 sm:flex dark:border-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300">
                <ShieldCheck className="h-3.5 w-3.5" aria-hidden />
                SHA-256 فعال
              </span>
            )}
          </div>
        </div>

        <CardContent className="px-6 py-6">
          {/* حالت‌ها */}
          {phase === "meta" && (
            <div className="flex items-center justify-center gap-2 py-8 text-muted-foreground">
              <Loader2 className="h-5 w-5 animate-spin" aria-hidden />
              <span className="text-sm font-semibold">در حال بررسی وضعیت بسته…</span>
            </div>
          )}

          {phase === "expired" && (
            <div className="flex flex-col items-center gap-3 py-6 text-center">
              <span className="flex h-14 w-14 items-center justify-center rounded-2xl bg-amber-100 text-amber-600 dark:bg-amber-950 dark:text-amber-400">
                <Ban className="h-7 w-7" aria-hidden />
              </span>
              <p className="text-[15px] font-extrabold text-foreground">دانلود این بسته منقضی شده است</p>
              <p className="max-w-md text-[13px] leading-7 text-muted-foreground">
                مالک این دانلود را بسته است. اگر خودتان مالک هستید، برای فعال‌سازی مجدد از بخش
                «مدیریت انقضا» پایین همین صفحه استفاده کنید.
              </p>
            </div>
          )}

          {phase === "needKey" && (
            <div className="space-y-4">
              <Alert className="border-amber-300 bg-amber-50 text-amber-800 dark:border-amber-800 dark:bg-amber-950/40 dark:text-amber-200">
                <KeyRound aria-hidden />
                <AlertTitle>کلید دسترسی مالک لازم است</AlertTitle>
                <AlertDescription className="text-[13px] leading-6">
                  {message || "کلید دسترسی مالک لازم است"}
                </AlertDescription>
              </Alert>
              <div className="rounded-2xl border border-border bg-card p-4">
                <label htmlFor="owner-key-input" className="text-[12.5px] font-extrabold text-foreground">
                  کلید دسترسی مالک
                </label>
                <p className="mt-1 text-[11.5px] leading-5 text-muted-foreground">
                  همان کلیدی که هنگام تحویل سورس دریافت کرده‌اید (قابل تنظیم در env با SOURCE_EXPIRE_KEY). در مرورگر ذخیره می‌شود تا دفعهٔ بعد لازم نباشد.
                </p>
                <div className="mt-3 flex flex-col gap-2 sm:flex-row">
                  <input
                    id="owner-key-input"
                    type="password"
                    value={ownerKey}
                    onChange={(e) => updateOwnerKey(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter") void startDownload();
                    }}
                    placeholder="مثلاً rentalos-owner"
                    className="h-11 flex-1 rounded-xl border border-border bg-background px-4 text-[13px] font-semibold outline-none transition focus:border-emerald-400 focus:ring-2 focus:ring-emerald-400/25"
                    dir="ltr"
                    autoComplete="off"
                  />
                  <Button size="lg" onClick={startDownload} className="rounded-xl font-extrabold">
                    <Download className="ml-1.5 h-4 w-4" aria-hidden />
                    ادامهٔ دانلود
                  </Button>
                </div>
              </div>
            </div>
          )}

          {(phase === "idle" || phase === "error" || phase === "paused") && meta?.available && !meta.expired && (
            <div className="space-y-5">
              {(phase === "error" || phase === "paused") && message && (
                <Alert
                  variant={phase === "error" ? "destructive" : "default"}
                  className={cn(
                    phase === "paused" &&
                      "border-amber-300 bg-amber-50 text-amber-800 dark:border-amber-800 dark:bg-amber-950/40 dark:text-amber-200"
                  )}
                >
                  {phase === "error" ? <AlertTriangle aria-hidden /> : <Wifi aria-hidden />}
                  <AlertTitle>{phase === "error" ? "خطا در دانلود" : "دانلود متوقف شد"}</AlertTitle>
                  <AlertDescription className="text-[13px] leading-6">{message}</AlertDescription>
                </Alert>
              )}

              {resumable > 0 && phase === "idle" && (
                <Alert className="border-teal-300 bg-teal-50 text-teal-800 dark:border-teal-800 dark:bg-teal-950/40 dark:text-teal-200">
                  <RotateCcw aria-hidden />
                  <AlertTitle>دانلود نیمه‌تمام پیدا شد</AlertTitle>
                  <AlertDescription className="text-[13px] leading-6">
                    {fmtSize(resumable)} از {fmtSize(meta.size || 0)} قبلاً دریافت شده و در مرورگر ذخیره
                    مانده است — با زدن دکمهٔ زیر دقیقاً از همان‌جا ادامه می‌یابد.
                  </AlertDescription>
                </Alert>
              )}

              {/* لینک مستقیم — fallback تک‌درخواستی برای مرورگرهای مشکل‌دار */}
              <a
                href={apiUrl()}
                download={meta?.fileName || "rental-source-latest.zip"}
                className="flex items-center justify-between gap-3 rounded-2xl border border-teal-500/30 bg-gradient-to-l from-teal-500/10 to-emerald-500/10 p-4 transition-all hover:-translate-y-0.5 hover:border-teal-500/60 hover:shadow-lg hover:shadow-teal-500/10"
              >
                <span className="flex items-center gap-3">
                  <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-teal-500/15 text-teal-600 dark:text-teal-400">
                    <Zap className="h-5 w-5" aria-hidden />
                  </span>
                  <span className="text-right">
                    <span className="block text-[13.5px] font-extrabold text-foreground">دانلود مستقیم (یک‌درخواستی)</span>
                    <span className="mt-0.5 block text-[11.5px] leading-5 text-muted-foreground">
                      اگر دانلودر تکه‌تکه روی مرورگر/اینترنت شما درست کار نکرد، از همین لینک استفاده کنید —
                      قابل ادامه با خود مرورگر و دانلودمنیجرها (IDM)
                    </span>
                  </span>
                </span>
                <Download className="h-5 w-5 shrink-0 text-teal-600 dark:text-teal-400" aria-hidden />
              </a>

              <div className="grid gap-3 sm:grid-cols-3">
                {[
                  { icon: Wifi, t: "ادامهٔ خودکار", d: "۳ تلاش مجدد در هر تکه + دکمهٔ ادامه" },
                  { icon: RefreshCw, t: "ماندگار در مرورگر", d: "رفرش/قطعی دانلود را نمی‌اندازد" },
                  { icon: ShieldCheck, t: "صحت‌سنجی کامل", d: "حجم + SHA-256 در مرورگر" },
                ].map((f) => (
                  <div key={f.t} className="flex items-center gap-3 rounded-2xl border border-border bg-card p-3.5">
                    <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-emerald-500/10 text-emerald-600 dark:text-emerald-400">
                      <f.icon className="h-[18px] w-[18px]" aria-hidden />
                    </span>
                    <div>
                      <p className="text-[12.5px] font-extrabold text-foreground">{f.t}</p>
                      <p className="text-[11px] text-muted-foreground">{f.d}</p>
                    </div>
                  </div>
                ))}
              </div>

              <div className="flex flex-col gap-2.5 sm:flex-row">
                <Button
                  size="lg"
                  onClick={startDownload}
                  className="flex-1 rounded-2xl bg-gradient-to-l from-emerald-600 to-teal-500 py-6 text-[15px] font-extrabold text-white shadow-xl shadow-emerald-600/25 hover:shadow-2xl"
                >
                  {phase === "paused" ? (
                    <>
                      <Play className="ml-2 h-5 w-5" aria-hidden />
                      ادامهٔ دانلود ({fmtSize(received)} دریافت شده)
                    </>
                  ) : resumable > 0 ? (
                    <>
                      <Play className="ml-2 h-5 w-5" aria-hidden />
                      ادامهٔ دانلود از همان‌جا ({fmtSize(meta.size ? meta.size - resumable : 0)} باقی‌مانده)
                    </>
                  ) : (
                    <>
                      <Download className="ml-2 h-5 w-5" aria-hidden />
                      شروع دانلود تکه‌تکه ({meta.size ? fmtSize(meta.size) : "…"})
                    </>
                  )}
                </Button>
                {(received > 0 || resumable > 0) && (
                  <Button
                    size="lg"
                    variant="outline"
                    onClick={cancelAll}
                    className="rounded-2xl px-6 font-bold text-rose-600 hover:bg-rose-50 dark:text-rose-400 dark:hover:bg-rose-950/40"
                  >
                    <XCircle className="ml-1.5 h-4 w-4" aria-hidden />
                    انصراف و پاک‌سازی
                  </Button>
                )}
              </div>
            </div>
          )}

          {(phase === "downloading" || phase === "assembling" || phase === "hashing" || phase === "waitingResume") && (
            <div className="space-y-4">
              <div className="flex items-baseline justify-between">
                <p className="text-sm font-extrabold text-foreground">
                  {phase === "downloading"
                    ? `در حال دانلود… (تکهٔ ${fa(activeChunk)} از ${fa(meta?.chunkCount || 0)})`
                    : phase === "waitingResume"
                      ? `اتصال قطع شد — ادامهٔ خودکار تا ${fa(resumeCountdown)} ثانیه دیگر…`
                      : phase === "assembling"
                        ? "تجمیع تکه‌ها…"
                        : "بررسی صحت فایل…"}
                </p>
                <p className="font-mono text-sm font-black text-emerald-600 tabular-nums dark:text-emerald-400">
                  {fa(pct)}٪
                </p>
              </div>
              <Progress value={pct} className="h-3 rounded-full" />
              <div className="flex flex-wrap items-center justify-between gap-2 text-[11.5px] text-muted-foreground">
                <span>
                  {fmtSize(received)} از {fmtSize(meta?.size || 0)}
                </span>
                <span className="flex items-center gap-3">
                  {speed > 0 && phase === "downloading" && <span>{fmtSpeed(speed)}</span>}
                  {eta > 0 && phase === "downloading" && <span>~ {fmtEta(eta)} باقی‌مانده</span>}
                  {retries > 0 && (
                    <span className="flex items-center gap-1 text-amber-600 dark:text-amber-400">
                      <RotateCcw className="h-3 w-3" aria-hidden />
                      تلاش مجدد {fa(retries)}/{fa(MAX_RETRIES_PER_CHUNK)}
                    </span>
                  )}
                </span>
              </div>
              {message && (
                <p
                  className={`flex items-center gap-2 text-[12px] font-semibold ${
                    phase === "waitingResume"
                      ? "text-amber-600 dark:text-amber-400"
                      : "text-amber-600 dark:text-amber-400"
                  }`}
                >
                  {phase === "waitingResume" ? (
                    <Loader2 className="h-4 w-4 shrink-0 animate-spin" aria-hidden />
                  ) : (
                    <Wifi className="h-4 w-4 shrink-0" aria-hidden />
                  )}
                  {message}
                </p>
              )}
              <div className="flex flex-col gap-2.5 sm:flex-row">
                {phase === "downloading" || phase === "waitingResume" ? (
                  <Button variant="outline" onClick={pause} className="flex-1 rounded-xl font-bold">
                    <Pause className="ml-1.5 h-4 w-4" aria-hidden />
                    توقف (پیشرفت حفظ می‌شود)
                  </Button>
                ) : (
                  <Button variant="outline" disabled className="flex-1 rounded-xl font-bold opacity-60">
                    <Loader2 className="ml-1.5 h-4 w-4 animate-spin" aria-hidden />
                    لطفاً صبر کنید…
                  </Button>
                )}
                <Button
                  variant="outline"
                  onClick={cancelAll}
                  className="rounded-xl font-bold text-rose-600 hover:bg-rose-50 dark:text-rose-400 dark:hover:bg-rose-950/40"
                >
                  <XCircle className="ml-1.5 h-4 w-4" aria-hidden />
                  انصراف
                </Button>
              </div>
            </div>
          )}

          {phase === "done" && (
            <div className="flex flex-col items-center gap-3 py-6 text-center">
              <span className="flex h-16 w-16 items-center justify-center rounded-full bg-emerald-100 text-emerald-600 dark:bg-emerald-950 dark:text-emerald-400">
                <CheckCircle2 className="h-9 w-9" aria-hidden />
              </span>
              <p className="text-lg font-black text-foreground">دانلود کامل شد</p>
              <p className="flex items-center gap-2 text-[13px] font-semibold text-emerald-700 dark:text-emerald-400">
                <ShieldCheck className="h-4 w-4" aria-hidden />
                حجم و چک‌سام SHA-256 هر دو تأیید شد — فایل سالم و کامل است
              </p>
              {meta?.sha256 && (
                <div className="flex max-w-full items-center gap-2 rounded-2xl border border-border bg-muted/60 p-3">
                  <code className="truncate font-mono text-[11px] leading-5 text-foreground" dir="ltr" title={meta.sha256}>
                    SHA-256: {meta.sha256}
                  </code>
                  <button
                    type="button"
                    onClick={copySha}
                    className="shrink-0 rounded-lg p-1.5 text-muted-foreground transition hover:bg-background hover:text-foreground"
                    aria-label="کپی SHA-256"
                  >
                    {copiedSha ? (
                      <CheckCircle2 className="h-4 w-4 text-emerald-600" aria-hidden />
                    ) : (
                      <Copy className="h-4 w-4" aria-hidden />
                    )}
                  </button>
                </div>
              )}
              <p className="max-w-md text-[12px] leading-6 text-muted-foreground">
                فایل روی دستگاه شما ذخیره شد. حالا می‌توانید از بخش «مدیریت انقضا» پایین، این دانلود را
                منقضی کنید تا روی سرور هیچ‌کس نتواند سورس را بگیرد.
              </p>
            </div>
          )}
        </CardContent>
      </Card>

      {/* دانلود تکه‌های دستی — IDM / مرورگر */}
      {meta?.available && !meta.expired && partCount > 0 && (phase === "idle" || phase === "done" || phase === "error" || phase === "paused") && (
        <details
          open={partsOpen}
          onToggle={(e) => setPartsOpen((e.target as HTMLDetailsElement).open)}
          className="group rounded-3xl border border-border bg-card p-5"
        >
          <summary className="flex cursor-pointer list-none items-center justify-between gap-3 select-none">
            <span className="flex items-center gap-2.5 text-[14px] font-extrabold text-foreground">
              <FileStack className="h-5 w-5 text-teal-600 dark:text-teal-400" aria-hidden />
              دانلود تکه‌های دستی و لینک مستقیم (IDM)
            </span>
            <span className="text-[11px] text-muted-foreground">{fa(partCount)} تکهٔ ۲ مگابایتی</span>
          </summary>
          <div className="mt-4 space-y-4 border-t border-border pt-4">
            <p className="text-[12.5px] leading-7 text-muted-foreground">
              اگر دانلودر مرورگر روی اینترنت شما کند است، می‌توانید هر تکه را جداگانه بگیرید و بعد با دستور
              <code className="mx-1 rounded bg-muted px-1.5 py-0.5 text-[11px]" dir="ltr">cat part* &gt; file.zip</code>
              آنها را یکی کنید. برای دانلود منیجرها (IDM) هم لینک مستقیم با پشتیبانی Range آماده است.
            </p>
            <Button variant="outline" size="sm" onClick={copyDirect} className="rounded-xl font-bold">
              {copied ? <CheckCircle2 className="ml-1.5 h-4 w-4 text-emerald-600" aria-hidden /> : <Copy className="ml-1.5 h-4 w-4" aria-hidden />}
              {copied ? "کپی شد!" : "کپی لینک مستقیم برای IDM"}
            </Button>
            <div className="grid grid-cols-3 gap-2 sm:grid-cols-5 lg:grid-cols-8">
              {Array.from({ length: partCount }, (_, i) => (
                <a
                  key={i}
                  href={`/api/download-source/chunk?index=${i}${ownerKey ? `&key=${encodeURIComponent(ownerKey)}` : ""}`}
                  download
                  className="flex items-center justify-center rounded-xl border border-border bg-background py-2.5 text-[12px] font-bold text-foreground transition hover:border-teal-400 hover:bg-teal-500/10 hover:text-teal-700 dark:hover:text-teal-300"
                  dir="ltr"
                >
                  part{String(i + 1).padStart(2, "0")}
                </a>
              ))}
            </div>
          </div>
        </details>
      )}

      {/* مدیریت انقضا — مالک */}
      <details
        open={expireOpen}
        onToggle={(e) => setExpireOpen((e.target as HTMLDetailsElement).open)}
        className="group rounded-3xl border border-amber-200/80 bg-amber-50/50 p-5 dark:border-amber-900/50 dark:bg-amber-950/20"
      >
        <summary className="flex cursor-pointer list-none items-center justify-between gap-3 select-none">
          <span className="flex items-center gap-2.5 text-[14px] font-extrabold text-foreground">
            <KeyRound className="h-5 w-5 text-amber-600 dark:text-amber-400" aria-hidden />
            مدیریت انقضای دانلود (فقط مالک)
          </span>
          <span className="text-[11px] text-muted-foreground">{expireOpen ? "بسته" : "باز کردن"}</span>
        </summary>
        <div className="mt-4 space-y-3 border-t border-amber-200/60 pt-4 dark:border-amber-900/40">
          <p className="text-[12.5px] leading-7 text-muted-foreground">
            بعد از دانلود کامل سورس روی دستگاه خودتان، دکمهٔ «منقضی کن» را بزنید. از آن لحظه هیچ
            درخواستی — حتی با توکن یا کلید — به فایل سورس پاسخ داده نمی‌شود تا خودتان آن را دوباره
            فعال کنید. برای انقضای دائمی روی سرور، متغیر{" "}
            <code className="rounded bg-muted px-1.5 py-0.5 text-[11px]">SOURCE_DOWNLOAD_EXPIRED=1</code>{" "}
            را در فایل <code className="rounded bg-muted px-1.5 py-0.5 text-[11px]">.env</code> اضافه کنید.
          </p>
          {!isAdmin && (
            <div>
              <label htmlFor="expire-key-input" className="mb-1.5 block text-[11.5px] font-bold text-muted-foreground">
                کلید انقضا (SOURCE_EXPIRE_KEY) — همان کلید دسترسی مالک
              </label>
              <input
                id="expire-key-input"
                type="password"
                value={ownerKey}
                onChange={(e) => updateOwnerKey(e.target.value)}
                placeholder="مثلاً rentalos-owner"
                className="w-full rounded-xl border border-border bg-background px-4 py-2.5 text-[13px] outline-none focus:border-amber-400"
                dir="ltr"
                autoComplete="off"
              />
            </div>
          )}
          <div className="flex flex-wrap gap-2.5">
            <Button
              onClick={() => doExpire(false)}
              disabled={!isAdmin && !ownerKey}
              className="rounded-xl bg-gradient-to-l from-rose-600 to-orange-500 font-extrabold text-white hover:opacity-95"
            >
              <Ban className="ml-1.5 h-4 w-4" aria-hidden />
              منقضی کن
            </Button>
            <Button variant="outline" onClick={() => doExpire(true)} className="rounded-xl">
              <RotateCcw className="ml-1.5 h-4 w-4" aria-hidden />
              فعال‌سازی مجدد
            </Button>
          </div>
          {expireMsg && (
            <p
              className={cn(
                "rounded-xl border p-3 text-[12.5px] font-semibold",
                expireMsg.includes("منقضی شد")
                  ? "border-rose-200 bg-rose-50 text-rose-700 dark:border-rose-900 dark:bg-rose-950/40 dark:text-rose-300"
                  : "border-emerald-200 bg-emerald-50 text-emerald-700 dark:border-emerald-900 dark:bg-emerald-950/40 dark:text-emerald-300"
              )}
              role="status"
            >
              {expireMsg}
            </p>
          )}
        </div>
      </details>

      <p className="flex items-center justify-center gap-1.5 text-center text-[11px] text-muted-foreground">
        <Link2 className="h-3.5 w-3.5" aria-hidden />
        همهٔ درخواست‌ها با مسیر نسبی همان دامنه انجام می‌شود — پشت هر گیت‌وی/پروکسی هم کار می‌کند.
      </p>
    </div>
  );
}
