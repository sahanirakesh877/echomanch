"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { ChevronLeft, ChevronRight, Zap } from "lucide-react";
import { isEnglishHostname, parseLangParam, type LanguageEditionType } from "@/lib/language";
import { PORTAL } from "@/constants/portal";
import { publicArticleHref } from "@/lib/public-article-url";

interface BreakingItem {
  id: string;
  title: string;
  titleNp: string | null;
  slug: string;
  type?: string | null;
  languageEdition: "BOTH" | "NEPALI_ONLY" | "ENGLISH_ONLY";
}

type RatesBreakingBarProps = {
  items?: BreakingItem[];
  /** Server-resolved edition — keeps ticker language in sync with layout. */
  lang?: LanguageEditionType;
};

/** Breaking ticker: pixel-step scroll (no CSS transform blur); arrows restart from prev/next. */
export function RatesBreakingBar({ items = [], lang }: RatesBreakingBarProps) {
  const searchParams = useSearchParams();
  const langParam = searchParams.get("lang");
  const queryLang = parseLangParam(langParam);
  const isEnglish = queryLang
    ? queryLang === "en"
    : lang === "en" ||
      (!lang && typeof window !== "undefined" && isEnglishHostname(window.location.hostname));
  const langQ = isEnglish ? "?lang=en" : "";

  const breaking = useMemo(
    () =>
      items
        .filter((item) => {
          if (isEnglish) {
            const englishTitle = item.title.trim();
            const nepaliTitle = item.titleNp?.trim() || "";
            return (
              item.languageEdition !== "NEPALI_ONLY" &&
              englishTitle.length > 0 &&
              (!nepaliTitle || englishTitle !== nepaliTitle)
            );
          }
          return item.languageEdition !== "ENGLISH_ONLY";
        })
        .map((item) => ({
          ...item,
          title: isEnglish ? item.title.trim() : item.titleNp?.trim() || item.title,
        }))
        .filter((item) => item.title.length > 0),
    [items, isEnglish]
  );

  const [startIndex, setStartIndex] = useState(0);
  const [paused, setPaused] = useState(false);
  const [tickKey, setTickKey] = useState(0);

  const trackRef = useRef<HTMLDivElement>(null);
  const offsetRef = useRef(0);
  const pausedRef = useRef(false);
  const rafRef = useRef<number | null>(null);

  const ordered = useMemo(() => {
    if (breaking.length === 0) return [];
    const safeIndex = startIndex % breaking.length;
    return [...breaking.slice(safeIndex), ...breaking.slice(0, safeIndex)];
  }, [breaking, startIndex]);

  useEffect(() => {
    pausedRef.current = paused;
  }, [paused]);

  // Integer-pixel scroll — avoids subpixel CSS transform softening of text.
  useEffect(() => {
    if (breaking.length <= 1) return;
    const el = trackRef.current;
    if (!el) return;

    offsetRef.current = 0;
    el.style.transform = "translateX(0px)";

    let last = performance.now();
    const pxPerSec = 42;

    const tick = (now: number) => {
      const dt = Math.min(48, now - last);
      last = now;

      if (!pausedRef.current) {
        const half = el.scrollWidth / 2;
        if (half > 0) {
          offsetRef.current += (pxPerSec * dt) / 1000;
          if (offsetRef.current >= half) offsetRef.current -= half;
          el.style.transform = `translateX(-${Math.round(offsetRef.current)}px)`;
        }
      }

      rafRef.current = requestAnimationFrame(tick);
    };

    rafRef.current = requestAnimationFrame(tick);
    return () => {
      if (rafRef.current != null) cancelAnimationFrame(rafRef.current);
    };
  }, [breaking.length, ordered, tickKey]);

  const goPrev = () => {
    if (breaking.length <= 1) return;
    setStartIndex((i) => (i - 1 + breaking.length) % breaking.length);
    setTickKey((k) => k + 1);
  };

  const goNext = () => {
    if (breaking.length <= 1) return;
    setStartIndex((i) => (i + 1) % breaking.length);
    setTickKey((k) => k + 1);
  };

  if (breaking.length === 0) return null;

  const linkClass =
    "inline-flex items-center gap-1.5 whitespace-nowrap px-4 py-0.5 text-xs font-medium leading-normal text-gray-900 hover:underline";

  const track = (
    <>
      {ordered.map((item) => (
        <Link
          key={`${tickKey}-${item.id}-a`}
          href={publicArticleHref(item, isEnglish ? "en" : "ne")}
          className={linkClass}
        >
          <ChevronRight className="h-3 w-3 shrink-0 text-gray-400" aria-hidden />
          {item.title}
        </Link>
      ))}
      {ordered.map((item) => (
        <Link
          key={`${tickKey}-${item.id}-b`}
          href={publicArticleHref(item, isEnglish ? "en" : "ne")}
          className={linkClass}
          aria-hidden
          tabIndex={-1}
        >
          <ChevronRight className="h-3 w-3 shrink-0 text-gray-400" aria-hidden />
          {item.title}
        </Link>
      ))}
    </>
  );

  return (
    <div className="w-full border-b border-gray-200 bg-white text-xs">
      <div className={`${PORTAL.container} flex items-center gap-1.5 py-1 sm:gap-2 sm:py-1.5`}>
        <span
          className="inline-flex shrink-0 items-center gap-0.5 bg-transparent p-0 text-[10px] font-bold leading-none sm:gap-1 sm:text-[11px]"
          style={{ color: PORTAL.accent }}
          aria-label={isEnglish ? "Breaking" : "ब्रेकिङ"}
        >
          <Zap className="h-3.5 w-3.5 shrink-0" style={{ color: PORTAL.accent }} fill="currentColor" />
          <span className="sm:hidden">{isEnglish ? "Live" : "ब्रेकिङ"}</span>
          <span className="hidden sm:inline">{isEnglish ? "Breaking" : "ब्रेकिङ"}</span>
        </span>

        <div
          className="relative min-h-6 min-w-0 flex-1 overflow-x-hidden overflow-y-visible py-0.5 sm:min-h-7"
          onMouseEnter={() => setPaused(true)}
          onMouseLeave={() => setPaused(false)}
        >
          {breaking.length === 1 ? (
            <Link
              href={publicArticleHref(breaking[0], isEnglish ? "en" : "ne")}
              className="inline-flex max-w-full items-center gap-1 truncate py-0.5 text-[11px] font-medium leading-normal text-gray-900 hover:underline sm:gap-1.5 sm:text-xs"
              title={breaking[0].title}
            >
              <ChevronRight className="hidden h-3 w-3 shrink-0 text-gray-400 sm:inline" aria-hidden />
              <span className="truncate">{breaking[0].title}</span>
            </Link>
          ) : (
            <div key={tickKey} ref={trackRef} className="flex w-max items-center">
              {track}
            </div>
          )}
        </div>

        {breaking.length > 1 ? (
          <div className="hidden shrink-0 items-center gap-0.5 bg-transparent sm:flex">
            <button
              type="button"
              onClick={goPrev}
              className="inline-flex items-center justify-center bg-transparent p-0 hover:opacity-80"
              style={{ color: PORTAL.accent }}
              aria-label={isEnglish ? "Previous" : "अघिल्लो"}
            >
              <ChevronLeft className="h-3.5 w-3.5" strokeWidth={2.5} />
            </button>
            <button
              type="button"
              onClick={goNext}
              className="inline-flex items-center justify-center bg-transparent p-0 hover:opacity-80"
              style={{ color: PORTAL.accent }}
              aria-label={isEnglish ? "Next" : "अर्को"}
            >
              <ChevronRight className="h-3.5 w-3.5" strokeWidth={2.5} />
            </button>
          </div>
        ) : null}
      </div>
    </div>
  );
}
