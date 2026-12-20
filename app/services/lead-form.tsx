"use client";

import * as React from "react";
import { CheckCircle2, ChevronDown, Globe, Loader2, MessageSquareText, Phone, Send, Sparkles, User } from "lucide-react";

/* ============================================================
 * app/services/lead-form.tsx — فرم جذب لید صفحات سرویس (فارسی)
 * ------------------------------------------------------------
 * کامپوننت کلاینت سبک و مدرن؛ POST به /api/leads (عمومی،
 * rate-limited سمت سرور). فیلدها: نام، موبایل، آدرس سایت،
 * نوع کسب‌وکار، توضیحات. آدرس سایت به ابتدای پیام الصاق
 * می‌شود تا در صندوق لید پنل ادمین قابل مشاهده باشد.
 * طراحی: کارت شیشه‌ای روی بخش تیره (bg-slate-950) با لهجهٔ
 * زمردی — هماهنگ با LeadFormSection در page-chrome.tsx.
 * ============================================================ */

type Status = "idle" | "sending" | "done" | "error";

const BUSINESS_TYPES = [
  { value: "", label: "انتخاب کنید (اختیاری)" },
  { value: "ژنراتور و برق", label: "ژنراتور و برق" },
  { value: "ماشین‌آلات ساختمانی", label: "ماشین‌آلات ساختمانی" },
  { value: "دوربین و فیلم‌برداری", label: "دوربین و فیلم‌برداری" },
  { value: "رویداد و غرفه", label: "رویداد و غرفه" },
  { value: "تجهیزات پزشکی", label: "تجهیزات پزشکی" },
  { value: "کمپ و گردشگری", label: "کمپ و گردشگری" },
  { value: "حمل‌ونقل", label: "حمل‌ونقل" },
  { value: "سایر", label: "سایر" },
];

const inputBase =
  "h-12 w-full rounded-xl border border-white/10 bg-white/[0.05] pr-11 pl-4 text-sm font-semibold text-white placeholder:font-normal placeholder:text-slate-400/70 outline-none transition-all focus:border-emerald-400/60 focus:bg-white/[0.07] focus:ring-4 focus:ring-emerald-400/15 disabled:opacity-60";

export function LeadForm() {
  const [name, setName] = React.useState("");
  const [phone, setPhone] = React.useState("");
  const [website, setWebsite] = React.useState("");
  const [businessType, setBusinessType] = React.useState("");
  const [message, setMessage] = React.useState("");
  const [status, setStatus] = React.useState<Status>("idle");
  const [feedback, setFeedback] = React.useState("");

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (status === "sending") return;
    setStatus("sending");
    setFeedback("");
    try {
      const composedMessage = [
        website.trim() ? `آدرس سایت: ${website.trim()}` : "",
        message.trim(),
      ]
        .filter(Boolean)
        .join("\n");
      const res = await fetch("/api/leads", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: name.trim(),
          phone: phone.trim(),
          businessType: businessType || undefined,
          message: composedMessage || undefined,
          source: "contact",
          page: typeof window !== "undefined" ? window.location.pathname : undefined,
        }),
      });
      const data = await res.json().catch(() => null);
      if (res.ok && data?.success) {
        setStatus("done");
        setFeedback(data.message || "درخواست شما ثبت شد؛ به‌زودی با شما تماس می‌گیریم.");
        setName("");
        setPhone("");
        setWebsite("");
        setBusinessType("");
        setMessage("");
      } else {
        setStatus("error");
        setFeedback(data?.error || "ثبت درخواست ناموفق بود — لطفاً دوباره تلاش کنید.");
      }
    } catch {
      setStatus("error");
      setFeedback("خطای شبکه — لطفاً دوباره تلاش کنید.");
    }
  };

  if (status === "done") {
    return (
      <div className="relative overflow-hidden rounded-2xl border border-emerald-400/25 bg-gradient-to-b from-emerald-500/10 to-white/[0.03] p-8 text-center backdrop-blur-xl">
        <div className="pointer-events-none absolute -top-20 left-1/2 h-48 w-48 -translate-x-1/2 rounded-full bg-emerald-400/20 blur-3xl" aria-hidden="true" />
        <div className="relative mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-emerald-500/15 ring-1 ring-emerald-400/30">
          <CheckCircle2 className="h-8 w-8 text-emerald-400" aria-hidden="true" />
        </div>
        <h3 className="relative mt-5 text-lg font-extrabold text-white">درخواست شما ثبت شد</h3>
        <p className="relative mt-2 text-sm leading-7 text-slate-300">{feedback}</p>
        <button
          type="button"
          onClick={() => setStatus("idle")}
          className="relative mt-6 inline-flex h-11 items-center gap-2 rounded-xl border border-emerald-400/30 bg-emerald-400/10 px-5 text-sm font-bold text-emerald-300 transition hover:bg-emerald-400/20"
        >
          <Sparkles className="h-4 w-4" aria-hidden="true" />
          ثبت درخواست دیگر
        </button>
      </div>
    );
  }

  return (
    <form
      onSubmit={submit}
      className="relative overflow-hidden rounded-2xl border border-white/10 bg-white/[0.04] p-6 backdrop-blur-xl sm:p-8"
    >
      <div className="pointer-events-none absolute -top-24 right-0 h-56 w-56 rounded-full bg-emerald-500/15 blur-3xl" aria-hidden="true" />
      <div className="pointer-events-none absolute -bottom-24 left-0 h-56 w-56 rounded-full bg-teal-500/10 blur-3xl" aria-hidden="true" />

      <div className="relative space-y-4">
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label htmlFor="lead-name" className="mb-1.5 block text-xs font-bold text-slate-300">
              نام و نام خانوادگی <span className="text-emerald-400">*</span>
            </label>
            <div className="relative">
              <User className="pointer-events-none absolute right-3.5 top-1/2 h-4.5 w-4.5 -translate-y-1/2 text-slate-400" aria-hidden="true" />
              <input
                id="lead-name"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="مثلاً علی رضایی"
                required
                minLength={2}
                maxLength={80}
                autoComplete="name"
                className={inputBase}
              />
            </div>
          </div>
          <div>
            <label htmlFor="lead-phone" className="mb-1.5 block text-xs font-bold text-slate-300">
              شمارهٔ موبایل <span className="text-emerald-400">*</span>
            </label>
            <div className="relative">
              <Phone className="pointer-events-none absolute right-3.5 top-1/2 h-4.5 w-4.5 -translate-y-1/2 text-slate-400" aria-hidden="true" />
              <input
                id="lead-phone"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="۰۹۱۲۳۴۵۶۷۸۹"
                required
                inputMode="tel"
                dir="ltr"
                autoComplete="tel"
                className={`${inputBase} text-left`}
              />
            </div>
          </div>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label htmlFor="lead-website" className="mb-1.5 block text-xs font-bold text-slate-300">
              آدرس سایت شما
            </label>
            <div className="relative">
              <Globe className="pointer-events-none absolute right-3.5 top-1/2 h-4.5 w-4.5 -translate-y-1/2 text-slate-400" aria-hidden="true" />
              <input
                id="lead-website"
                value={website}
                onChange={(e) => setWebsite(e.target.value)}
                placeholder="example.ir"
                dir="ltr"
                autoComplete="url"
                className={`${inputBase} text-left`}
              />
            </div>
          </div>
          <div>
            <label htmlFor="lead-business" className="mb-1.5 block text-xs font-bold text-slate-300">
              نوع کسب‌وکار اجاره
            </label>
            <div className="relative">
              <ChevronDown className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" aria-hidden="true" />
              <select
                id="lead-business"
                value={businessType}
                onChange={(e) => setBusinessType(e.target.value)}
                className={`${inputBase} cursor-pointer appearance-none pl-10 ${businessType ? "" : "text-slate-400/70"}`}
              >
                {BUSINESS_TYPES.map((bt) => (
                  <option key={bt.value} value={bt.value} className="bg-slate-900 font-normal text-white">
                    {bt.label}
                  </option>
                ))}
              </select>
            </div>
          </div>
        </div>

        <div>
          <label htmlFor="lead-message" className="mb-1.5 block text-xs font-bold text-slate-300">
            توضیحات (اختیاری)
          </label>
          <div className="relative">
            <MessageSquareText className="pointer-events-none absolute right-3.5 top-3.5 h-4.5 w-4.5 text-slate-400" aria-hidden="true" />
            <textarea
              id="lead-message"
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              placeholder="چالش اصلی‌تان در جذب مشتری چیست؟"
              rows={3}
              maxLength={1000}
              className="w-full rounded-xl border border-white/10 bg-white/[0.05] py-3 pr-11 pl-4 text-sm font-semibold leading-7 text-white placeholder:font-normal placeholder:text-slate-400/70 outline-none transition-all focus:border-emerald-400/60 focus:bg-white/[0.07] focus:ring-4 focus:ring-emerald-400/15"
            />
          </div>
        </div>

        <button
          type="submit"
          disabled={status === "sending"}
          className="group flex h-13 w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-l from-emerald-600 to-teal-500 px-6 py-3.5 text-[15px] font-extrabold text-white shadow-[0_10px_30px_rgba(16,185,129,.35)] transition-all hover:-translate-y-0.5 hover:shadow-[0_14px_36px_rgba(16,185,129,.45)] disabled:cursor-not-allowed disabled:opacity-60 disabled:hover:translate-y-0"
        >
          {status === "sending" ? (
            <>
              <Loader2 className="h-5 w-5 animate-spin" aria-hidden="true" />
              در حال ارسال…
            </>
          ) : (
            <>
              <Send className="h-4.5 w-4.5 transition-transform group-hover:-translate-x-0.5" aria-hidden="true" />
              ارسال درخواست مشاورهٔ رایگان
            </>
          )}
        </button>

        <p className="text-center text-[11px] font-semibold leading-5 text-slate-400">
          پاسخ‌گویی کمتر از ۲ ساعت کاری · اطلاعات شما محرمانه می‌ماند
        </p>

        {status === "error" && (
          <p role="alert" className="rounded-xl border border-rose-400/25 bg-rose-500/10 px-4 py-3 text-center text-xs font-bold leading-6 text-rose-300">
            {feedback}
          </p>
        )}
      </div>
    </form>
  );
}
