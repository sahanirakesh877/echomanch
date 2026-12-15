import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { headers } from "next/headers";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { resolveLanguageEdition } from "@/lib/language";
import { editionAlternates, pageTitle, requestHost } from "@/lib/seo";
import { PortalContainer } from "@/components/portal/SectionHeader";
import { PORTAL } from "@/constants/portal";
import { getRashiBySlug } from "@/lib/rashifal";
import { loadRashifalList } from "@/lib/rashifal-server";
import { RashiPeriodTabs } from "@/components/portal/RashiPeriodTabs";

type PageProps = {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{ lang?: string }>;
};

export async function generateMetadata({ params, searchParams }: PageProps): Promise<Metadata> {
  const { slug } = await params;
  const sp = await searchParams;
  const headerList = await headers();
  const lang = resolveLanguageEdition(sp.lang, requestHost(headerList));
  const list = await loadRashifalList();
  const rashi = getRashiBySlug(list, slug);
  if (!rashi) {
    return { title: pageTitle(lang === "en" ? "Horoscope" : "राशिफल", lang) };
  }
  const title =
    lang === "en" ? `${rashi.enName} horoscope` : `${rashi.name} राशिफल`;
  return {
    title: pageTitle(title, lang),
    alternates: editionAlternates(`/rashifal/${slug}`, lang),
  };
}

export const revalidate = 300;

export default async function RashiDetailPage({ params, searchParams }: PageProps) {
  const { slug } = await params;
  const sp = await searchParams;
  const headerList = await headers();
  const lang = resolveLanguageEdition(sp.lang, requestHost(headerList));
  const isEnglish = lang === "en";
  const langQ = isEnglish ? "?lang=en" : "";

  const list = await loadRashifalList();
  const rashi = getRashiBySlug(list, slug);
  if (!rashi) notFound();

  const index = list.findIndex((r) => r.slug === rashi.slug);
  const prev = index > 0 ? list[index - 1] : list[list.length - 1];
  const next = index >= 0 && index < list.length - 1 ? list[index + 1] : list[0];

  const meta = [
    { label: isEnglish ? "Lucky number" : "शुभ अङ्क", value: rashi.luckyNumber },
    { label: isEnglish ? "Lucky color" : "शुभ रङ्ग", value: rashi.luckyColor },
    { label: isEnglish ? "Direction" : "दिशा", value: rashi.luckyDirection },
    { label: isEnglish ? "Fortune" : "भाग्य", value: `${rashi.luckyPercent}%` },
  ];

  return (
    <main className="w-full bg-[#f7f9fc] pb-12 text-gray-900">
      <PortalContainer className="py-5 sm:py-7">
        <nav className="mb-4 flex flex-wrap items-center gap-1.5 text-[12px] text-gray-500">
          <Link href={`/${langQ}`} className="hover:underline" style={{ color: PORTAL.brand }}>
            {isEnglish ? "Home" : "गृह"}
          </Link>
          <span aria-hidden className="text-gray-300">
            /
          </span>
          <Link href={`/rashifal${langQ}`} className="hover:underline" style={{ color: PORTAL.brand }}>
            {isEnglish ? "Horoscope" : "राशिफल"}
          </Link>
          <span aria-hidden className="text-gray-300">
            /
          </span>
          <span className="font-medium text-gray-700">
            {isEnglish ? rashi.enName : rashi.name}
          </span>
        </nav>

        <header className="max-w-4xl overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-sm">
          <div className="flex items-center gap-4 p-5 sm:gap-5 sm:p-7">
            <span
              className="flex h-16 w-16 shrink-0 items-center justify-center rounded-2xl bg-blue-50 text-4xl sm:h-[4.5rem] sm:w-[4.5rem] sm:text-5xl"
              style={{ color: PORTAL.brand }}
              aria-hidden
            >
              {rashi.symbol}
            </span>
            <div className="min-w-0">
              <p className="mb-1 text-xs font-semibold text-gray-500">
                {isEnglish ? "Your horoscope" : "आजको राशिफल"}
              </p>
              <h1 className="text-2xl font-bold tracking-tight text-gray-900 sm:text-3xl">
                {isEnglish ? rashi.enName : `${rashi.name} राशि`}
              </h1>
              <p className="mt-1 text-sm text-gray-500">
                {isEnglish ? rashi.name : rashi.enName}
                <span className="mx-1.5 text-gray-300" aria-hidden>·</span>
                {rashi.rashiSwami}
                <span className="mx-1.5 text-gray-300" aria-hidden>·</span>
                {rashi.element}
              </p>
            </div>
          </div>
          <div className="flex items-center justify-between border-t border-gray-100 px-4 py-2.5 sm:px-6">
            <Link
              href={`/rashifal/${prev.slug}${langQ}`}
              className="inline-flex items-center gap-1 rounded-lg px-2 py-1.5 text-xs font-semibold text-gray-600 transition-colors hover:bg-gray-50 hover:text-gray-900"
              aria-label={isEnglish ? `Previous sign: ${prev.enName}` : `अघिल्लो राशि: ${prev.name}`}
            >
              <ChevronLeft className="h-4 w-4" />
              {isEnglish ? prev.enName : prev.name}
            </Link>
            <Link
              href={`/rashifal/${next.slug}${langQ}`}
              className="inline-flex items-center gap-1 rounded-lg px-2 py-1.5 text-xs font-semibold text-gray-600 transition-colors hover:bg-gray-50 hover:text-gray-900"
              aria-label={isEnglish ? `Next sign: ${next.enName}` : `अर्को राशि: ${next.name}`}
            >
              {isEnglish ? next.enName : next.name}
              <ChevronRight className="h-4 w-4" />
            </Link>
          </div>
        </header>

        <dl className="mt-4 grid max-w-4xl grid-cols-2 gap-2 sm:grid-cols-4">
          {meta.map((item) => (
            <div
              key={item.label}
              className="rounded-xl border border-gray-200 bg-white px-3.5 py-3 shadow-sm sm:px-4"
            >
              <dt className="text-[11px] font-medium text-gray-500">{item.label}</dt>
              <dd className="mt-1 text-sm font-semibold leading-snug text-gray-900">
                {item.value}
              </dd>
            </div>
          ))}
        </dl>

        <section className="mt-4 max-w-4xl rounded-2xl border border-gray-200 bg-white p-4 shadow-sm sm:p-6">
          <div className="mb-4">
            <h2 className="text-base font-bold text-gray-900 sm:text-lg">
              {isEnglish ? "Your forecast" : "तपाईंको राशिफल"}
            </h2>
            <p className="mt-0.5 text-xs text-gray-500">
              {isEnglish
                ? "Choose a period to read your forecast."
                : "अवधि छानेर आफ्नो राशिफल पढ्नुहोस्।"}
            </p>
          </div>
          <RashiPeriodTabs rashi={rashi} isEnglish={isEnglish} />
        </section>

        <section className="mt-7 max-w-4xl">
          <div className="mb-3 flex items-center justify-between gap-3">
            <h2 className="text-sm font-bold text-gray-900">
              {isEnglish ? "All rashis" : "सबै राशि"}
            </h2>
            <Link
              href={`/rashifal${langQ}`}
              className="shrink-0 text-xs font-bold hover:underline"
              style={{ color: PORTAL.brand }}
            >
              {isEnglish ? "Hub" : "सूची"}
            </Link>
          </div>

          <div className="flex gap-2 overflow-x-auto pb-1">
            {list.map((r) => {
              const active = r.slug === rashi.slug;
              return (
                <Link
                  key={r.slug}
                  href={`/rashifal/${r.slug}${langQ}`}
                  className="inline-flex shrink-0 items-center gap-2 rounded-full border px-3 py-2 text-xs transition-colors"
                  style={{
                    borderColor: active ? PORTAL.brand : "#e5e7eb",
                    backgroundColor: active ? "#eff6ff" : "white",
                    color: active ? PORTAL.brand : "#4b5563",
                  }}
                  aria-current={active ? "page" : undefined}
                >
                  <span
                    className="text-base leading-none"
                    style={{ color: active ? PORTAL.brand : PORTAL.muted }}
                    aria-hidden
                  >
                    {r.symbol}
                  </span>
                  <span className="font-medium">{isEnglish ? r.enName : r.name}</span>
                </Link>
              );
            })}
          </div>
        </section>
      </PortalContainer>
    </main>
  );
}
