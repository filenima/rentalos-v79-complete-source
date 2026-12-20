"use client";

import * as React from "react";
import { CheckCircle2, ChevronDown, Globe, Loader2, MessageSquareText, Phone, Send, Sparkles, User } from "lucide-react";

/* ============================================================
 * app/en/services/lead-form.tsx — Lead capture form (English)
 * ------------------------------------------------------------
 * Lightweight modern client component; POSTs to /api/leads
 * (public, server-side rate-limited). Fields: name, mobile,
 * website URL, rental business type, notes. The website URL is
 * prepended to the message so it is visible in the admin lead
 * inbox. Glassmorphism card on the dark section (bg-slate-950)
 * with emerald accents — matches LeadFormSection in page-chrome.
 * NOTE: business type values are kept in Persian to match the
 * server-side allow-list in /api/leads.
 * ============================================================ */

type Status = "idle" | "sending" | "done" | "error";

const BUSINESS_TYPES = [
  { value: "", label: "Select (optional)" },
  { value: "ژنراتور و برق", label: "Generators & power" },
  { value: "ماشین‌آلات ساختمانی", label: "Construction machinery" },
  { value: "دوربین و فیلم‌برداری", label: "Camera & filming" },
  { value: "رویداد و غرفه", label: "Events & booths" },
  { value: "تجهیزات پزشکی", label: "Medical equipment" },
  { value: "کمپ و گردشگری", label: "Camping & tourism" },
  { value: "حمل‌ونقل", label: "Transport & logistics" },
  { value: "سایر", label: "Other" },
];

const inputBase =
  "h-12 w-full rounded-xl border border-white/10 bg-white/[0.05] pl-11 pr-4 text-sm font-semibold text-white placeholder:font-normal placeholder:text-slate-400/70 outline-none transition-all focus:border-emerald-400/60 focus:bg-white/[0.07] focus:ring-4 focus:ring-emerald-400/15 disabled:opacity-60";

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
        website.trim() ? `Website: ${website.trim()}` : "",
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
        setFeedback(data.message || "Your request is registered — we will contact you shortly.");
        setName("");
        setPhone("");
        setWebsite("");
        setBusinessType("");
        setMessage("");
      } else {
        setStatus("error");
        setFeedback(data?.error || "Submitting the request failed — please try again.");
      }
    } catch {
      setStatus("error");
      setFeedback("Network error — please try again.");
    }
  };

  if (status === "done") {
    return (
      <div className="relative overflow-hidden rounded-2xl border border-emerald-400/25 bg-gradient-to-b from-emerald-500/10 to-white/[0.03] p-8 text-center backdrop-blur-xl">
        <div className="pointer-events-none absolute -top-20 left-1/2 h-48 w-48 -translate-x-1/2 rounded-full bg-emerald-400/20 blur-3xl" aria-hidden="true" />
        <div className="relative mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-emerald-500/15 ring-1 ring-emerald-400/30">
          <CheckCircle2 className="h-8 w-8 text-emerald-400" aria-hidden="true" />
        </div>
        <h3 className="relative mt-5 text-lg font-extrabold text-white">Request received</h3>
        <p className="relative mt-2 text-sm leading-7 text-slate-300">{feedback}</p>
        <button
          type="button"
          onClick={() => setStatus("idle")}
          className="relative mt-6 inline-flex h-11 items-center gap-2 rounded-xl border border-emerald-400/30 bg-emerald-400/10 px-5 text-sm font-bold text-emerald-300 transition hover:bg-emerald-400/20"
        >
          <Sparkles className="h-4 w-4" aria-hidden="true" />
          Submit another request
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
            <label htmlFor="en-lead-name" className="mb-1.5 block text-xs font-bold text-slate-300">
              Full name <span className="text-emerald-400">*</span>
            </label>
            <div className="relative">
              <User className="pointer-events-none absolute left-3.5 top-1/2 h-4.5 w-4.5 -translate-y-1/2 text-slate-400" aria-hidden="true" />
              <input
                id="en-lead-name"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g. Ali Rezaei"
                required
                minLength={2}
                maxLength={80}
                autoComplete="name"
                dir="ltr"
                className={inputBase}
              />
            </div>
          </div>
          <div>
            <label htmlFor="en-lead-phone" className="mb-1.5 block text-xs font-bold text-slate-300">
              Mobile number <span className="text-emerald-400">*</span>
            </label>
            <div className="relative">
              <Phone className="pointer-events-none absolute left-3.5 top-1/2 h-4.5 w-4.5 -translate-y-1/2 text-slate-400" aria-hidden="true" />
              <input
                id="en-lead-phone"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="09123456789"
                required
                inputMode="tel"
                dir="ltr"
                autoComplete="tel"
                className={inputBase}
              />
            </div>
          </div>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label htmlFor="en-lead-website" className="mb-1.5 block text-xs font-bold text-slate-300">
              Your website
            </label>
            <div className="relative">
              <Globe className="pointer-events-none absolute left-3.5 top-1/2 h-4.5 w-4.5 -translate-y-1/2 text-slate-400" aria-hidden="true" />
              <input
                id="en-lead-website"
                value={website}
                onChange={(e) => setWebsite(e.target.value)}
                placeholder="example.com"
                dir="ltr"
                autoComplete="url"
                className={inputBase}
              />
            </div>
          </div>
          <div>
            <label htmlFor="en-lead-business" className="mb-1.5 block text-xs font-bold text-slate-300">
              Rental business type
            </label>
            <div className="relative">
              <ChevronDown className="pointer-events-none absolute right-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" aria-hidden="true" />
              <select
                id="en-lead-business"
                value={businessType}
                onChange={(e) => setBusinessType(e.target.value)}
                className={`${inputBase} cursor-pointer appearance-none pr-10 ${businessType ? "" : "text-slate-400/70"}`}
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
          <label htmlFor="en-lead-message" className="mb-1.5 block text-xs font-bold text-slate-300">
            Notes (optional)
          </label>
          <div className="relative">
            <MessageSquareText className="pointer-events-none absolute left-3.5 top-3.5 h-4.5 w-4.5 text-slate-400" aria-hidden="true" />
            <textarea
              id="en-lead-message"
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              placeholder="What is your biggest customer-acquisition challenge?"
              rows={3}
              maxLength={1000}
              dir="ltr"
              className="w-full rounded-xl border border-white/10 bg-white/[0.05] py-3 pl-11 pr-4 text-left text-sm font-semibold leading-7 text-white placeholder:font-normal placeholder:text-slate-400/70 outline-none transition-all focus:border-emerald-400/60 focus:bg-white/[0.07] focus:ring-4 focus:ring-emerald-400/15"
            />
          </div>
        </div>

        <button
          type="submit"
          disabled={status === "sending"}
          className="group flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-emerald-600 to-teal-500 px-6 py-3.5 text-[15px] font-extrabold text-white shadow-[0_10px_30px_rgba(16,185,129,.35)] transition-all hover:-translate-y-0.5 hover:shadow-[0_14px_36px_rgba(16,185,129,.45)] disabled:cursor-not-allowed disabled:opacity-60 disabled:hover:translate-y-0"
        >
          {status === "sending" ? (
            <>
              <Loader2 className="h-5 w-5 animate-spin" aria-hidden="true" />
              Sending…
            </>
          ) : (
            <>
              <Send className="h-4.5 w-4.5 transition-transform group-hover:translate-x-0.5" aria-hidden="true" />
              Request free consultation
            </>
          )}
        </button>

        <p className="text-center text-[11px] font-semibold leading-5 text-slate-400">
          Reply within 2 business hours · Your information stays confidential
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
