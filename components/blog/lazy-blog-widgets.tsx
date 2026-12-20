"use client";

// ============================================================
// components/blog/lazy-blog-widgets.tsx — بارگذاری تنبل ابزارهای مقاله
// ============================================================
// ArticleReadingTools (ذخیره برای بعد + نوار پیشرفت مطالعه) فقط وقتی
// لازم می‌شود رندر می‌شود — صفحهٔ مقاله سبک‌تر بالا می‌آید (LCP بهتر).
// ============================================================

import * as React from "react";
import dynamic from "next/dynamic";

const ArticleReadingTools = dynamic(
  () =>
    import("@/components/blog/article-reading-tools").then((m) => ({
      default: m.ArticleReadingTools,
    })),
  {
    ssr: false,
    loading: () => (
      <div
        className="h-9 w-44 animate-pulse rounded-full bg-muted/60"
        role="presentation"
        aria-hidden="true"
      />
    ),
  }
);

export interface LazyArticleReadingToolsProps {
  slug: string;
  title: string;
  readingMinutes: number;
}

/** ابزار مطالعهٔ مقاله — lazy + بدون SSR (کاملاً کلاینت‌ساید و سبک) */
export function LazyArticleReadingTools({
  slug,
  title,
  readingMinutes,
}: LazyArticleReadingToolsProps) {
  return <ArticleReadingTools slug={slug} title={title} readingMinutes={readingMinutes} />;
}

// ============================================================
// LazySavedArticlesFab — دکمهٔ شناور «مقالات ذخیره‌شده» (فهرست بلاگ)
// فقط سمت کلاینت رندر می‌شود — localStorage لازم دارد
// ============================================================

const SavedArticlesFab = dynamic(
  () =>
    import("@/components/blog/saved-articles-fab").then((m) => ({
      default: m.SavedArticlesFab,
    })),
  { ssr: false, loading: () => null }
);

export function LazySavedArticlesFab() {
  return <SavedArticlesFab />;
}

export default LazyArticleReadingTools;
