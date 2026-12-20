"use client";

// ============================================================
// components/seo/gated-product-json-ld.tsx — گیت مسیر اسکیمای Product
// ============================================================
// S1-SEO: اسکیمای Product (قیمت پلن‌ها) فقط باید روی صفحات «تجاری» منتشر
// شود — / ، /pricing ، /compare-plans ، /ofogh-plus. انتشار آن روی همهٔ
// صفحات (مثل مقالات بلاگ) entity dilution و rich result بی‌ربط می‌سازد.
//
// این کامپوننت سمت کلاینت مسیر فعلی را چک می‌کند و JSON-LD را فقط روی
// مسیرهای مجاز رندر می‌کند (StructuredData در layout سروری است و
// usePathname ندارد → گیت به این کامپوننت کلاینتِ سبک جدا شده).
// ============================================================

import * as React from "react";
import { usePathname } from "next/navigation";

/** مسیرهای مجاز انتشار اسکیمای Product — صفحات تجاری فقط */
const PRODUCT_SCHEMA_ALLOWED_PATHS = new Set<string>([
  "/",
  "/pricing",
  "/compare-plans",
  "/ofogh-plus",
]);

/** رندر امن JSON-LD — escape < و U+2028/2029 (XSS-safe) */
const U2028 = String.fromCharCode(0x2028);
const U2029 = String.fromCharCode(0x2029);
function SafeJsonLd({ data }: { data: object }) {
  const safe = React.useMemo(
    () =>
      JSON.stringify(data)
        .replace(/</g, "\\u003c")
        .split(U2028)
        .join("\\u2028")
        .split(U2029)
        .join("\\u2029"),
    [data]
  );
return (
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={{ __html: safe }}
    />
  );
}

export function GatedProductJsonLd({ data }: { data: object }) {
  const pathname = usePathname();
  // خارج از کانتکست روتر یا مسیر غیرتجاری → اسکیما منتشر نمی‌شود
  if (!pathname || !PRODUCT_SCHEMA_ALLOWED_PATHS.has(pathname)) return null;
  return <SafeJsonLd data={data} />;
}

export default GatedProductJsonLd;
