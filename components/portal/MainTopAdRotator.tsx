"use client";

import { useEffect, useMemo, useState } from "react";
import { AdUnit, type AdUnitData } from "@/components/portal/AdUnit";
import { optimizeAdImageUrl } from "@/lib/cloudinary-url";
import { PORTAL } from "@/constants/portal";

type MainTopAd = AdUnitData & {
  isActive?: boolean;
  sortOrder?: number;
};

type MainTopAdRotatorProps = {
  ads: MainTopAd[];
};

/** HD banner aligned with the site container above the header; image height keeps its aspect ratio. */
export function MainTopAdRotator({ ads }: MainTopAdRotatorProps) {
  const items = useMemo(
    () =>
      ads
        .filter((ad) => ad.isActive !== false && (ad.imageUrl || ad.scriptCode))
        .sort((a, b) => (a.sortOrder ?? 0) - (b.sortOrder ?? 0))
        .map((ad) => ({
          ...ad,
          imageUrl: ad.imageUrl ? optimizeAdImageUrl(ad.imageUrl, "mainTop") : ad.imageUrl,
        })),
    [ads]
  );
  const [{ active, previous }, setSlide] = useState<{
    active: number;
    previous: number | null;
  }>({ active: 0, previous: null });
  const [paused, setPaused] = useState(false);

  useEffect(() => {
    setSlide((current) => ({
      active: items.length > 0 ? current.active % items.length : 0,
      previous: null,
    }));
  }, [items.length]);

  useEffect(() => {
    if (items.length <= 1 || paused) return;
    const timer = window.setInterval(() => {
      setSlide((current) => ({
        active: (current.active + 1) % items.length,
        previous: current.active,
      }));
    }, 4000);
    return () => window.clearInterval(timer);
  }, [items.length, paused]);

  useEffect(() => {
    if (previous === null) return;
    const timer = window.setTimeout(() => {
      setSlide((current) =>
        current.previous === previous ? { ...current, previous: null } : current
      );
    }, 550);
    return () => window.clearTimeout(timer);
  }, [previous]);

  if (items.length === 0) return null;

  return (
    <section
      aria-label="Main advertisements"
      className="w-full bg-white py-2 sm:py-3"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
    >
      <div className={PORTAL.container}>
        <div className="grid w-full overflow-hidden rounded-sm">
          {items.map((ad, index) => {
            if (index !== active && index !== previous) return null;
            const isActive = index === active;
            return (
              <div
                key={ad.id}
                className="relative min-w-0"
                style={{
                  gridArea: "1 / 1",
                  opacity: isActive ? 1 : 0,
                  transform: isActive ? "translate3d(0,0,0)" : "translate3d(12px,0,0)",
                  transition: "opacity 550ms ease, transform 550ms ease",
                  pointerEvents: isActive ? "auto" : "none",
                  zIndex: isActive ? 1 : 0,
                }}
                aria-hidden={!isActive}
              >
                <AdUnit
                  ad={ad}
                  path="/"
                  className="w-full"
                  imageClassName="block h-auto w-full object-contain"
                />
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
