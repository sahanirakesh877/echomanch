import type { LanguageEditionType } from "@/lib/language";

/** Route live stories to their updating timeline and other stories to article detail. */
export function publicArticleHref(
  article: { slug: string; type?: string | null },
  lang: LanguageEditionType
): string {
  const path = article.type === "LIVE" ? `/live/${article.slug}` : `/article/${article.slug}`;
  return lang === "en" ? `${path}?lang=en` : path;
}
