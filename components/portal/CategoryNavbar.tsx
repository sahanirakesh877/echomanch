"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { Search, X } from "lucide-react";
import { CategorySideDrawer } from "@/components/portal/CategorySideDrawer";
import { isEnglishHostname } from "@/lib/language";
import { getFormattedNepaliDate } from "@/lib/nepaliDate";
import { editionPathHref } from "@/lib/site-url";
import { PORTAL } from "@/constants/portal";

interface CategoryItem {
  id: string;
  name: string;
  nameNp: string | null;
  slug: string;
  displayName?: string;
}

type CategoryNavbarProps = {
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

/** Desktop/tablet category strip. Mobile menu lives in PublicHeader. */
export function CategoryNavbar({ categories = [] }: CategoryNavbarProps) {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const router = useRouter();
  const [menuOpen, setMenuOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [isStuck, setIsStuck] = useState(false);
  const [dateLabel] = useState(() => {
    const english = new Date().toLocaleDateString("en-US", {
      weekday: "short",
      year: "numeric",
      month: "short",
      day: "numeric",
    });
    return { ne: getFormattedNepaliDate(), en: english };
  });
  const searchInputRef = useRef<HTMLInputElement>(null);
  const navRef = useRef<HTMLElement>(null);

  const langParam = searchParams.get("lang");
  const hostname =
    typeof window !== "undefined" ? window.location.hostname : "";
  const isEnglish =
    langParam === "en" ||
    (typeof window !== "undefined" && isEnglishHostname(window.location.hostname));
  const langQuery = isEnglish ? "?lang=en" : "";
  const shownDate = isEnglish ? dateLabel.en : dateLabel.ne;

  useEffect(() => {
    setMenuOpen(false);
    setSearchOpen(false);
  }, [pathname]);

  useEffect(() => {
    if (searchOpen) searchInputRef.current?.focus();
  }, [searchOpen]);

  useEffect(() => {
    const syncStuck = () => {
      const nav = navRef.current;
      if (!nav) return;
      setIsStuck(nav.getBoundingClientRect().top <= 0);
    };
    syncStuck();
    window.addEventListener("scroll", syncStuck, { passive: true });
    window.addEventListener("resize", syncStuck);
    return () => {
      window.removeEventListener("scroll", syncStuck);
      window.removeEventListener("resize", syncStuck);
    };
  }, []);

  useEffect(() => {
    if (!searchOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setSearchOpen(false);
    };
    const onPointer = (e: MouseEvent) => {
      const target = e.target as Node;
      if (navRef.current && !navRef.current.contains(target)) {
        setSearchOpen(false);
      }
    };
    document.addEventListener("keydown", onKey);
    document.addEventListener("mousedown", onPointer);
    return () => {
      document.removeEventListener("keydown", onKey);
      document.removeEventListener("mousedown", onPointer);
    };
  }, [searchOpen]);

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    if (!searchQuery.trim()) return;
    router.push(
      `/search?q=${encodeURIComponent(searchQuery.trim())}${isEnglish ? "&lang=en" : ""}`
    );
    setSearchOpen(false);
    setSearchQuery("");
  };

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

  const itemClass = (active: boolean) =>
    `inline-flex h-[3.25rem] items-center justify-center gap-1.5 whitespace-nowrap px-3 text-[17px] font-bold leading-[1.45] lg:px-3.5 lg:text-[18px] xl:px-4 xl:text-[19px] ${
      active ? "text-white" : "text-white/95 hover:bg-black/10"
    }`;

  const activeStyle = (active: boolean): React.CSSProperties | undefined =>
    active ? { backgroundColor: PORTAL.accent } : undefined;

  return (
    <>
      <nav
        ref={navRef}
        className="relative sticky top-0 z-40 hidden w-full select-none font-khand-nav text-white md:block"
        style={{ backgroundColor: PORTAL.brand }}
      >
        <div className={`${PORTAL.container} flex min-h-[3.25rem] items-center justify-between gap-2`}>
          <div className="flex min-h-[3.25rem] min-w-0 flex-1 flex-wrap items-center">
            <div className="relative z-50 shrink-0">
              <Link
                href={`/${langQuery}`}
                className={itemClass(pathname === "/")}
                style={activeStyle(pathname === "/")}
              >
                <span className="inline-flex items-center leading-[1.45]">
                  {isEnglish ? "Home" : "गृह"}
                </span>
              </Link>

              {isStuck ? (
                <div className="pointer-events-none absolute left-0 top-full z-50 flex flex-col items-start">
                  <span
                    className="ml-3 block h-0 w-0 border-x-[6px] border-b-[7px] border-x-transparent border-b-[#1a1a1a]"
                    aria-hidden
                  />
                  <div className="whitespace-nowrap bg-[#1a1a1a] px-2.5 py-1 text-[10px] font-semibold leading-[1.45] text-white shadow-sm">
                    {shownDate}
                  </div>
                </div>
              ) : null}
            </div>

            <div className="flex min-h-[3.25rem] min-w-0 flex-1 flex-wrap items-center">
              {categories.map((cat) => {
                const label = isEnglish
                  ? cat.name || cat.nameNp || cat.displayName
                  : cat.nameNp || cat.name || cat.displayName;
                const active = pathname === `/category/${cat.slug}`;
                return (
                  <Link
                    key={cat.id}
                    href={`/category/${cat.slug}${langQuery}`}
                    className={itemClass(active)}
                    style={activeStyle(active)}
                  >
                    <span className="inline-flex items-center leading-[1.45]">{label}</span>
                  </Link>
                );
              })}
            </div>
          </div>

          <div className="ml-auto flex h-[3.25rem] shrink-0 items-center gap-0.5">
            <button
              type="button"
              onClick={toggleLanguage}
              className="inline-flex h-9 min-w-10 items-center justify-center rounded-sm bg-white/20 px-2 text-base font-extrabold text-white hover:bg-white/30"
              aria-label={isEnglish ? "Switch to Nepali" : "Switch to English"}
              title={isEnglish ? "Switch to Nepali" : "Switch to English"}
            >
              {isEnglish ? "NP" : "EN"}
            </button>
            <button
              type="button"
              onClick={() => {
                setMenuOpen(false);
                setSearchOpen((open) => !open);
              }}
              className="inline-flex h-9 w-9 items-center justify-center text-white hover:bg-black/10"
              aria-label={searchOpen ? (isEnglish ? "Close search" : "बन्द गर्नुहोस्") : (isEnglish ? "Search" : "खोज")}
              title={searchOpen ? (isEnglish ? "Close search" : "बन्द गर्नुहोस्") : (isEnglish ? "Search" : "खोज")}
              aria-expanded={searchOpen}
            >
              {searchOpen ? <X className="h-4 w-4" /> : <Search className="h-4 w-4" />}
            </button>

            <button
              type="button"
              className="inline-flex h-9 w-9 items-center justify-center text-white hover:bg-black/10"
              onClick={() => {
                setSearchOpen(false);
                setMenuOpen((v) => !v);
              }}
              aria-expanded={menuOpen}
              aria-label={isEnglish ? "All menu" : "सबै मेनु"}
            >
              <HamburgerIcon open={menuOpen} />
            </button>
          </div>
        </div>
        {searchOpen ? (
          <div className="absolute inset-x-0 top-full z-[60] flex justify-end border-t border-gray-100 bg-white px-6 py-2 text-gray-900 shadow-lg">
            <form
              onSubmit={handleSearch}
              className="flex h-11 w-full max-w-xl items-center gap-3 rounded-lg border border-gray-200 bg-gray-50 px-4 shadow-sm transition focus-within:border-blue-400 focus-within:bg-white"
            >
              <Search className="h-5 w-5 shrink-0 text-gray-400" />
              <input
                ref={searchInputRef}
                type="search"
                placeholder={isEnglish ? "Search news…" : "समाचार खोज्नुहोस्…"}
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="min-w-0 flex-1 bg-transparent py-2 text-base outline-none placeholder:text-gray-400"
              />
              <button
                type="submit"
                className="rounded-md px-5 py-2 text-sm font-semibold text-white transition-opacity hover:opacity-90"
                style={{ backgroundColor: PORTAL.brand }}
              >
                {isEnglish ? "Search" : "खोज्नुहोस्"}
              </button>
            </form>
          </div>
        ) : null}
      </nav>

      <CategorySideDrawer
        open={menuOpen}
        onClose={() => setMenuOpen(false)}
        categories={categories}
        isEnglish={isEnglish}
        langQuery={langQuery}
        onToggleLanguage={toggleLanguage}
      />
    </>
  );
}
