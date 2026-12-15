import { Metadata } from "next";
import { notFound } from "next/navigation";
import Link from "next/link";
import { headers } from "next/headers";
import { ArticleStatus, ArticleType, AdSlot, LanguageEdition } from "@prisma/client";
import { formatTimeAgo } from "@/lib/nepaliDate";
import { ArticleBodyClient } from "@/components/web/ArticleBodyClient";
import { ArticleShareBar } from "@/components/web/ArticleShareBar";
import { CommentsSection } from "@/components/web/CommentsSection";
import { ArticleViewTracker } from "@/components/portal/ArticleViewTracker";
import { ArticleAdSlot } from "@/components/portal/ArticleAdSlot";
import { ArticleSidebar } from "@/components/portal/ArticleSidebar";
import { PortalContainer } from "@/components/portal/SectionHeader";
import { PORTAL } from "@/constants/portal";
import { absoluteUrl } from "@/lib/site-url";
import { SITE_CONFIG } from "@/constants/site";
import {
  articleMatchesLang,
  resolveArticleContent,
  resolveArticleExcerpt,
  resolveArticleTitle,
  resolveAuthorName,
  resolveCategoryName,
  resolveKeywords,
  resolveLanguageEdition,
  resolveMetaDescription,
  resolveMetaTitle,
} from "@/lib/language";
import {
  breadcrumbJsonLd,
  defaultDescription,
  editionAlternates,
  newsArticleJsonLd,
  pageTitle,
  requestHost,
} from "@/lib/seo";
import { getArticleBySlug, getArticleMetaBySlug } from "@/lib/article-page";
import {
  getCachedActiveAds,
  getCachedLatestArticles,
  getCachedRelatedByCategory,
  getCachedTrendingArticles,
} from "@/lib/public-cache";
import { optimizeCloudinaryUrl } from "@/lib/cloudinary-url";
import { PortalImage } from "@/components/portal/PortalImage";
import { enhanceArticleBodyHtml } from "@/lib/enhance-article-html";
import { sanitizeArticleHtml } from "@/lib/sanitize-html";
import { adMatchesSurface } from "@/lib/ad-surfaces";
import { safeJsonLd } from "@/lib/json-ld";
import { publicArticleHref } from "@/lib/public-article-url";

interface ArticlePageProps {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{ lang?: string }>;
}

async function resolvePageLang(searchParamsLang?: string) {
  const headerList = await headers();
  return resolveLanguageEdition(searchParamsLang, requestHost(headerList));
}

function editionAllows(edition: LanguageEdition | null | undefined, which: "ne" | "en") {
  if (!edition || edition === LanguageEdition.BOTH) return true;
  if (which === "en") return edition === LanguageEdition.ENGLISH_ONLY;
  return edition === LanguageEdition.NEPALI_ONLY;
}

export async function generateMetadata({ params, searchParams }: ArticlePageProps): Promise<Metadata> {
  const { slug } = await params;
  const query = await searchParams;
  const lang = await resolvePageLang(query.lang);
  const article = await getArticleMetaBySlug(slug);

  if (!article) {
    return {
      title: pageTitle(lang === "en" ? "Article not found" : "समाचार भेटिएन", lang),
    };
  }

  const title = resolveMetaTitle(article, lang);
  const description =
    resolveMetaDescription(article, lang) || defaultDescription(lang);
  const image =
    article.ogImage || article.coverImage || SITE_CONFIG.ogImagePath;
  const keywords = resolveKeywords(article, lang);
  const path = `/article/${article.slug}`;
  const brand = lang === "en" ? SITE_CONFIG.name : SITE_CONFIG.nameNp;

  return {
    title: pageTitle(title, lang),
    description,
    keywords: keywords ? keywords.split(",").map((k) => k.trim()).filter(Boolean) : undefined,
    alternates: editionAlternates(path, lang, {
      includeNe: editionAllows(article.languageEdition, "ne"),
      includeEn: editionAllows(article.languageEdition, "en"),
    }),
    openGraph: {
      title: pageTitle(title, lang),
      description,
      url: absoluteUrl(path, lang),
      siteName: brand,
      locale: lang === "en" ? "en_US" : "ne_NP",
      images: [{ url: image, width: 1200, height: 630, alt: title }],
      type: "article",
    },
    twitter: {
      card: "summary_large_image",
      title: pageTitle(title, lang),
      description,
      images: [image],
    },
  };
}

export const revalidate = 60;

export default async function ArticleDetailPage({ params, searchParams }: ArticlePageProps) {
  const { slug } = await params;
  const query = await searchParams;
  const lang = await resolvePageLang(query.lang);
  const isEnglish = lang === "en";
  const langQuery = isEnglish ? "?lang=en" : "";

  const article = await getArticleBySlug(slug);

  if (!article || article.status !== ArticleStatus.PUBLISHED) {
    return notFound();
  }

  if (!articleMatchesLang(article.languageEdition, lang)) {
    return notFound();
  }

  const [allAds, relatedRaw, latestRaw, trendingRaw] = await Promise.all([
    getCachedActiveAds(),
    getCachedRelatedByCategory(lang, article.categoryId),
    getCachedLatestArticles(lang),
    getCachedTrendingArticles(lang),
  ]);

  const relatedArticles = relatedRaw
    .filter((a) => a.id !== article.id)
    .slice(0, 4);
  const latestArticles = latestRaw
    .filter((a) => a.id !== article.id)
    .slice(0, 5);
  const trendingArticles = trendingRaw
    .filter((a) => a.id !== article.id)
    .slice(0, 5);

  const articleAds = allAds.filter(
    (a) =>
      (a.slot === AdSlot.IN_ARTICLE ||
        a.slot === AdSlot.SIDEBAR_TOP ||
        a.slot === AdSlot.SIDEBAR_BOTTOM) &&
      adMatchesSurface(a, "article")
  );

  const adsEnabled = article.showAds !== false;
  const inArticleAds = adsEnabled
    ? articleAds
        .filter((a) => a.slot === AdSlot.IN_ARTICLE)
        .sort((a, b) => (a.sortOrder ?? 0) - (b.sortOrder ?? 0))
    : [];
  const sidebarAdsTop = adsEnabled
    ? articleAds
        .filter((a) => a.slot === AdSlot.SIDEBAR_TOP)
        .sort((a, b) => (a.sortOrder ?? 0) - (b.sortOrder ?? 0))
    : [];
  const sidebarAdsBottom = adsEnabled
    ? articleAds
        .filter((a) => a.slot === AdSlot.SIDEBAR_BOTTOM)
        .sort((a, b) => (a.sortOrder ?? 0) - (b.sortOrder ?? 0))
    : [];
  const articlePath = `/article/${article.slug}`;

  const articleTitle = resolveArticleTitle(article, lang);
  const articleBody = enhanceArticleBodyHtml(
    sanitizeArticleHtml(resolveArticleContent(article, lang))
  );
  const articleExcerpt = resolveArticleExcerpt(article, lang);
  const categoryName = resolveCategoryName(article.category, lang);
  const shareUrl = absoluteUrl(`/article/${article.slug}`, lang);
  const homeHref = isEnglish ? "/?lang=en" : "/";
  const coverSrc =
    optimizeCloudinaryUrl(article.coverImage || undefined, "hero") || article.coverImage;
  const authorName = resolveAuthorName(article.author.name, lang);
  const publishedAt = new Date(
    (article.publishedAt || article.createdAt) as Date | string
  );
  const authorUrl = absoluteUrl(`/author/${article.author.id}`, lang);

  const jsonLd = newsArticleJsonLd({
    title: articleTitle,
    description: articleExcerpt || resolveMetaDescription(article, lang) || "",
    url: shareUrl,
    image: article.coverImage,
    datePublished: publishedAt,
    dateModified: article.updatedAt,
    authorName,
    authorUrl,
    lang,
  });

  const breadcrumbLd = breadcrumbJsonLd(
    [
      { name: isEnglish ? "Home" : "गृह", path: "/" },
      { name: categoryName, path: `/category/${article.category.slug}` },
      { name: articleTitle, path: `/article/${article.slug}` },
    ],
    lang
  );

  return (
    <>
      <ArticleViewTracker articleId={article.id} path={`/article/${article.slug}`} />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: safeJsonLd(jsonLd) }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: safeJsonLd(breadcrumbLd) }}
      />

      <main className="w-full bg-white pb-12 text-gray-900">
        <PortalContainer className="py-3 sm:py-4">
          <nav
            aria-label={isEnglish ? "Breadcrumb" : "ब्रेडक्रम्ब"}
            className="mb-3 flex flex-wrap items-center gap-1 text-[13px] text-gray-500 sm:mb-4"
          >
            <Link
              href={homeHref}
              className="transition-colors hover:underline"
              style={{ color: PORTAL.brand }}
            >
              {isEnglish ? "Home" : "गृह"}
            </Link>
            <span aria-hidden>/</span>
            <Link
              href={`/category/${article.category.slug}${langQuery}`}
              className="font-semibold transition-colors hover:underline"
              style={{ color: PORTAL.ink }}
            >
              {categoryName}
            </Link>
          </nav>

          <div className="grid grid-cols-1 gap-10 lg:grid-cols-[minmax(0,7fr)_minmax(0,3fr)] lg:gap-12">
            <article className="min-w-0">
            <header className="mb-6">
              <h1
                className="font-khand-nav text-pretty tracking-tight text-black"
                style={{
                  fontSize: "clamp(1.85rem, 3.6vw, 2.75rem)",
                  fontWeight: 600,
                  lineHeight: 1.3,
                }}
              >
                {articleTitle}
              </h1>

              <div className="mt-2 flex flex-wrap items-center justify-between gap-x-3 gap-y-2">
                <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[10px] text-gray-500 sm:text-xs">
                  <Link
                    href={`/author/${article.author.id}${langQuery}`}
                    className="font-semibold hover:underline"
                    style={{ color: PORTAL.brand }}
                  >
                    {authorName}
                  </Link>
                  <span className="text-gray-300" aria-hidden>
                    ·
                  </span>
                  <time dateTime={publishedAt.toISOString()}>
                    {formatTimeAgo(publishedAt, lang)}
                  </time>
                  <span className="text-gray-300" aria-hidden>
                    ·
                  </span>
                  <span>
                    {article.views.toLocaleString()} {isEnglish ? "views" : "पढिएको"}
                  </span>
                </div>
                <ArticleShareBar
                  title={articleTitle}
                  shareUrl={shareUrl}
                  isEnglish={isEnglish}
                />
              </div>

              {articleExcerpt ? (
                <p className="mt-3 text-base leading-relaxed text-gray-600 sm:text-lg">
                  {articleExcerpt}
                </p>
              ) : null}
              {article.type === ArticleType.LIVE ? (
                <Link
                  href={`/live/${article.slug}${langQuery}`}
                  className="mt-4 inline-flex items-center gap-2 rounded-full bg-rose-600 px-4 py-2 text-sm font-bold text-white transition-colors hover:bg-rose-700"
                >
                  {isEnglish ? "Follow live updates" : "प्रत्यक्ष अपडेट हेर्नुहोस्"}
                </Link>
              ) : null}
            </header>

            {coverSrc ? (
              <figure className="mb-2">
                <div className="relative aspect-[16/10] w-full overflow-hidden bg-gray-100">
                  <PortalImage
                    src={coverSrc}
                    alt={articleTitle}
                    fill
                    priority
                    sizes="(max-width: 1024px) 100vw, 70vw"
                    className="object-cover"
                  />
                </div>
              </figure>
            ) : null}

            {adsEnabled ? (
              <ArticleAdSlot
                ads={inArticleAds}
                path={articlePath}
                isEnglish={isEnglish}
                className="mb-3"
              />
            ) : null}

            <ArticleBodyClient
              content={articleBody}
              isEnglish={isEnglish}
            />

            {relatedArticles.length > 0 ? (
              <section
                className="mt-12 border-t pt-8"
                style={{ borderColor: PORTAL.rule }}
              >
                <div className="mb-5 flex items-center gap-3">
                  <h2
                    className="shrink-0 text-sm font-extrabold sm:text-base"
                    style={{ color: PORTAL.brand }}
                  >
                    {isEnglish ? "More in this category" : "यस श्रेणीका थप समाचार"}
                  </h2>
                  <div
                    className="h-px min-w-4 flex-1"
                    style={{ backgroundColor: PORTAL.accent, opacity: 0.35 }}
                  />
                </div>

                <ul className="divide-y divide-gray-100">
                  {relatedArticles.map((rel) => {
                    const relTitle = resolveArticleTitle(rel, lang);
                    const thumb =
                      optimizeCloudinaryUrl(rel.coverImage || undefined, "thumbnail") ||
                      rel.coverImage;
                    return (
                      <li key={rel.id}>
                        <Link
                          href={publicArticleHref(rel, lang)}
                          className="group flex gap-4 py-4"
                        >
                          {thumb ? (
                            <div className="relative h-16 w-24 shrink-0 overflow-hidden bg-gray-100 sm:h-[4.5rem] sm:w-28">
                              <PortalImage
                                src={thumb}
                                alt={relTitle}
                                fill
                                sizes="112px"
                                className="object-cover transition-opacity group-hover:opacity-90"
                              />
                            </div>
                          ) : null}
                          <div className="min-w-0 flex-1">
                            <h3
                              className="text-sm font-bold leading-snug transition-colors group-hover:underline sm:text-[15px]"
                              style={{ color: PORTAL.ink }}
                            >
                              {relTitle}
                            </h3>
                            <span className="mt-1.5 block text-[12px] text-gray-400">
                              {formatTimeAgo(rel.createdAt, lang)}
                            </span>
                          </div>
                        </Link>
                      </li>
                    );
                  })}
                </ul>
              </section>
            ) : null}

            <CommentsSection articleId={article.id} isEnglish={isEnglish} />
            </article>

            <div className="min-w-0 border-t pt-8 lg:border-t-0 lg:pt-0" style={{ borderColor: PORTAL.rule }}>
              <ArticleSidebar
                latest={latestArticles}
                trending={trendingArticles}
                lang={lang}
                path={articlePath}
                adsTop={sidebarAdsTop}
                adsBottom={sidebarAdsBottom}
              />
            </div>
          </div>
        </PortalContainer>
      </main>
    </>
  );
}
