"use client";

import { useEffect, useRef, useState } from "react";
import { AdUnit, type AdUnitData } from "@/components/portal/AdUnit";

type InterstitialAdData = AdUnitData & {
  isActive?: boolean;
  sortOrder?: number;
  durationSeconds?: number;
};

const SHOWN_KEY = "entry-interstitial-shown";
const ROTATION_KEY = "entry-interstitial-next";
/** Full-screen entry ad, shown once per browser tab session. */
export function InterstitialAd({
  ads,
  isEnglish,
}: {
  ads: InterstitialAdData[];
  isEnglish: boolean;
}) {
  const items = ads
    .filter((ad) => ad.isActive !== false && (ad.imageUrl || ad.scriptCode))
    .sort((a, b) => (a.sortOrder ?? 0) - (b.sortOrder ?? 0));
  const [visible, setVisible] = useState(items.length > 0);
  const [activeIndex, setActiveIndex] = useState(0);
  const initialized = useRef(false);
  const ad = items[activeIndex] ?? items[0];

  useEffect(() => {
    if (initialized.current || items.length === 0) return;
    initialized.current = true;

    try {
      if (sessionStorage.getItem(SHOWN_KEY)) {
        setVisible(false);
        return;
      }
      sessionStorage.setItem(SHOWN_KEY, "1");
      const next = Number(localStorage.getItem(ROTATION_KEY) || 0);
      const index = Number.isFinite(next) ? Math.abs(next) % items.length : 0;
      setActiveIndex(index);
      localStorage.setItem(ROTATION_KEY, String(index + 1));
    } catch {
      // Keep the ad available when browser storage is disabled.
    }
  }, [items.length]);

  useEffect(() => {
    if (!visible) return;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const durationMs = Math.min(10, Math.max(2, ad?.durationSeconds ?? 4)) * 1000;
    const timer = window.setTimeout(() => setVisible(false), durationMs);
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") setVisible(false);
    };
    document.addEventListener("keydown", onKeyDown);
    return () => {
      window.clearTimeout(timer);
      document.removeEventListener("keydown", onKeyDown);
      document.body.style.overflow = previousOverflow;
    };
  }, [ad?.durationSeconds, visible]);

  if (!visible || items.length === 0) return null;

  return (
    <div
      className="fixed inset-0 z-[200] flex min-h-[100dvh] flex-col items-center bg-white/95 px-3 py-4 text-gray-900 backdrop-blur-md sm:px-6 sm:py-5"
      role="dialog"
      aria-modal="true"
      aria-label={isEnglish ? "Advertisement" : "विज्ञापन"}
    >
      <div className="relative flex w-full max-w-6xl items-center justify-center">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src="/logo/logo.png"
          alt={isEnglish ? "Echo Manch" : "इको मञ्च"}
          className="h-10 w-auto object-contain sm:h-12"
        />
        <button
          type="button"
          onClick={() => setVisible(false)}
          className="absolute right-0 rounded-full border border-[#C3272E] bg-[#C3272E] px-3 py-1.5 text-xs font-semibold text-white shadow-sm transition hover:bg-[#A51F27]"
          aria-label={isEnglish ? "Skip advertisement" : "विज्ञापन छोड्नुहोस्"}
        >
          {isEnglish ? "Skip" : "छोड्नुहोस्"}
        </button>
      </div>

      <div className="flex min-h-0 w-full flex-1 items-center justify-center py-5">
        <div className="flex max-h-full w-full max-w-[96vw] items-center justify-center overflow-hidden rounded-md">
          <AdUnit
            ad={ad}
            path={typeof window === "undefined" ? "/" : window.location.pathname}
            className="flex max-h-[82dvh] w-full items-center justify-center"
            imageClassName="mx-auto block max-h-[82dvh] h-auto max-w-[96vw] w-auto object-contain"
          />
        </div>
      </div>
    </div>
  );
}
