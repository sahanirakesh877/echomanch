"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { Search, X } from "lucide-react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { MainTopAdRotator } from "@/components/portal/MainTopAdRotator";
import {
  HeaderLeaderboardRotator,
  type LeaderboardAd,
} from "@/components/portal/HeaderLeaderboardRotator";
import { CategorySideDrawer } from "@/components/portal/CategorySideDrawer";
import { SITE_CONFIG } from "@/constants/site";
import { editionPathHref } from "@/lib/site-url";
import { isEnglishHostname } from "@/lib/language";
import { PORTAL } from "@/constants/portal";

type CategoryItem = {
  id: string;
  name: string;
  nameNp: string | null;
  slug: string;
  displayName?: string;
};

type PublicHeaderProps = {
  mainTopAds?: LeaderboardAd[];
  leaderboardAds?: LeaderboardAd[];
  categories?: CategoryItem[];
};

function HamburgerIcon({ open }: { open: boolean }) {
  return (
    <span className="relative block h-[14px] w-[22px]" aria-hidden>
      <span
        className={`absolute left-0 top-0 h-[2.5px] w-full rounded-full bg-current transition-all duration-200 ${
          open ? "translate-y-[5.75px] rotate-45" : ""
        }`}
      />
      <span
        className={`absolute left-1/2 top-[5.75px] h-[2.5px] w-[60%] -translate-x-1/2 rounded-full bg-current transition-all duration-150 ${
          open ? "opacity-0 scale-x-0" : "opacity-100"
        }`}
      />
      <span
        className={`absolute left-0 bottom-0 h-[2.5px] w-full rounded-full bg-current transition-all duration-200 ${
          open ? "-translate-y-[5.75px] -rotate-45" : ""
        }`}
      />
    </span>
  );
}

export function PublicHeader({
  mainTopAds = [],
  leaderboardAds = [],
  categories = [],
}: PublicHeaderProps) {
  const [menuOpen, setMenuOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [mobilePinned, setMobilePinned] = useState(false);
  const [mobileBarHeight, setMobileBarHeight] = useState(60);
  const searchInputRef = useRef<HTMLInputElement>(null);
  const mainTopRef = useRef<HTMLDivElement>(null);
  const mobileBarRef = useRef<HTMLDivElement>(null);

  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  const langParam = searchParams.get("lang");
  const hostname = typeof window !== "undefined" ? window.location.hostname : "";
  const isEnglish = langParam === "en" || isEnglishHostname(hostname);
  const langQuery = isEnglish ? "?lang=en" : "";

  useEffect(() => {
    if (searchOpen) searchInputRef.current?.focus();
  }, [searchOpen]);

  useEffect(() => {
    setMenuOpen(false);
    setSearchOpen(false);
  }, [pathname]);

  // Pin the mobile logo bar after the main ad scrolls away.
  useEffect(() => {
    const sync = () => {
      const mainTopH = mainTopRef.current?.offsetHeight ?? 0;
      const barH = mobileBarRef.current?.offsetHeight;
      if (barH && barH > 0) setMobileBarHeight(barH);
      setMobilePinned(mainTopH > 0 ? window.scrollY >= mainTopH : window.scrollY > 0);
    };
    sync();
    const observer = new ResizeObserver(sync);
    if (mainTopRef.current) observer.observe(mainTopRef.current);
    window.addEventListener("scroll", sync, { passive: true });
    window.addEventListener("resize", sync);
    return () => {
      observer.disconnect();
      window.removeEventListener("scroll", sync);
      window.removeEventListener("resize", sync);
    };
  }, [searchOpen, menuOpen]);

  const toggleLanguage = () => {
    const target = isEnglish ? "ne" : "en";
    const params = new URLSearchParams(searchParams.toString());
    params.delete("lang");
    const qs = params.toString();
    const path = qs ? `${pathname}?${qs}` : pathname;
    const href = editionPathHref(path, target, hostname);
    if (target === "en") {
      window.open(href, "_blank", "noopener,noreferrer");
      return;
    }
    if (href.startsWith("http")) {
      window.location.href = href;
      return;
    }
    router.push(href);
  };

  const homeHref = isEnglish ? "/?lang=en" : "/";
  const closeMenu = () => setMenuOpen(false);

  const toggleMenu = () => {
    setSearchOpen(false);
    setMenuOpen((v) => !v);
  };

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    if (!searchQuery.trim()) return;
    router.push(
      `/search?q=${encodeURIComponent(searchQuery.trim())}${isEnglish ? "&lang=en" : ""}`
    );
    setSearchOpen(false);
    setSearchQuery("");
    setMenuOpen(false);
  };

  return (
    <>
      {/* The Main top placement takes the old utility-bar position. */}
      <div ref={mainTopRef} className="w-full">
        <MainTopAdRotator ads={mainTopAds} />
      </div>

      {/* Spacer when bar is fixed so layout doesn’t jump */}
      {mobilePinned ? (
        <div className="sm:hidden" style={{ height: mobileBarHeight }} aria-hidden />
      ) : null}

      {/* Mobile: hamburger | logo | search — pins to top on scroll */}
      <div
        ref={mobileBarRef}
        className={`z-50 border-b border-gray-100 bg-white sm:hidden ${
          mobilePinned ? "fixed inset-x-0 top-0 shadow-sm" : "relative"
        }`}
      >
        <div className={`${PORTAL.container} relative py-2.5`}>
          <div className="flex items-center justify-between gap-2">
            <button
              type="button"
              onClick={toggleMenu}
              className="inline-flex h-10 w-10 shrink-0 items-center justify-center"
              style={{ color: PORTAL.brand }}
              aria-expanded={menuOpen}
              aria-label={isEnglish ? "Open menu" : "मेनु खोल्नुहोस्"}
            >
              <HamburgerIcon open={menuOpen} />
            </button>

            <Link href={homeHref} className="flex min-w-0 flex-1 items-center justify-center overflow-hidden px-1">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src="/logo/logo.png"
                alt={isEnglish ? SITE_CONFIG.name : SITE_CONFIG.nameNp}
                width={240}
                height={72}
                fetchPriority="low"
                decoding="async"
                className="h-11 w-auto max-w-[13rem] object-contain"
              />
            </Link>

            <div className="flex shrink-0 items-center">
              <button
                type="button"
                onClick={toggleLanguage}
                className="inline-flex h-9 items-center rounded-sm bg-white/20 px-2 text-base font-extrabold"
                style={{ color: PORTAL.brand }}
                aria-label={isEnglish ? "Switch to Nepali" : "Switch to English"}
              >
                {isEnglish ? "NP" : "EN"}
              </button>
              <button
                type="button"
                onClick={() => {
                  setMenuOpen(false);
                  setSearchOpen((v) => !v);
                }}
                className="inline-flex h-10 w-10 shrink-0 items-center justify-center"
                style={{ color: PORTAL.brand }}
                aria-label={isEnglish ? "Search" : "खोज"}
                aria-expanded={searchOpen}
              >
                {searchOpen ? <X className="h-4 w-4" /> : <Search className="h-4 w-4" />}
              </button>
            </div>
          </div>

        </div>
        {searchOpen ? (
          <div className="absolute left-0 top-full z-[60] flex w-full justify-end border-t border-gray-100 bg-white px-2 py-2 shadow-lg">
            <form
              onSubmit={handleSearch}
              className="flex h-10 w-full max-w-sm items-center gap-2 rounded-lg border border-gray-200 bg-gray-50 px-3 shadow-sm focus-within:border-blue-400 focus-within:bg-white"
            >
              <Search className="h-4 w-4 shrink-0 text-gray-400" />
              <input
                ref={searchInputRef}
                type="search"
                placeholder={isEnglish ? "Search news…" : "समाचार खोज्नुहोस्…"}
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="min-w-0 flex-1 bg-transparent py-2 text-sm text-gray-900 outline-none placeholder:text-gray-400"
              />
              <button
                type="submit"
                className="rounded-md px-4 py-2 text-sm font-semibold text-white transition-opacity hover:opacity-90"
                style={{ backgroundColor: PORTAL.brand }}
              >
                {isEnglish ? "Search" : "खोज्नुहोस्"}
              </button>
            </form>
          </div>
        ) : null}
      </div>

      <header className="hidden w-full select-none bg-white sm:block">
        {/* Desktop brand row with its existing logo-side banner */}
        <div className={`${PORTAL.container} flex items-center justify-between gap-4 py-3`}>
          <Link href={homeHref} className="min-w-0 shrink overflow-hidden">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src="/logo/logo.png"
              alt={isEnglish ? SITE_CONFIG.name : SITE_CONFIG.nameNp}
              width={220}
              height={76}
              decoding="async"
              className="h-14 w-auto object-contain object-left md:h-16 lg:h-[4.75rem]"
            />
          </Link>
          <HeaderLeaderboardRotator
            ads={leaderboardAds}
            isEnglish={isEnglish}
            intervalMs={3000}
          />
        </div>
      </header>

      <CategorySideDrawer
        open={menuOpen}
        onClose={closeMenu}
        categories={categories}
        isEnglish={isEnglish}
        langQuery={langQuery}
        onToggleLanguage={toggleLanguage}
      />
    </>
  );
}
