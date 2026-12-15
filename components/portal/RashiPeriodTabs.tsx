"use client";

import { useState } from "react";
import {
  RASHIFAL_PERIODS,
  getPeriodForecast,
  type DetailedRashi,
  type RashifalPeriodKey,
} from "@/lib/rashifal";
import { PORTAL } from "@/constants/portal";

const ASPECTS: {
  key: "overview" | "health" | "business" | "love" | "remedy";
  labelNp: string;
  labelEn: string;
}[] = [
  { key: "overview", labelNp: "समग्र फल", labelEn: "Overview" },
  { key: "health", labelNp: "स्वास्थ्य", labelEn: "Health" },
  { key: "business", labelNp: "व्यापार / अर्थ", labelEn: "Business & money" },
  { key: "love", labelNp: "प्रेम / सम्बन्ध", labelEn: "Love & relationships" },
  { key: "remedy", labelNp: "ज्योतिषीय उपाय", labelEn: "Suggested practice" },
];

type Props = {
  rashi: DetailedRashi;
  isEnglish: boolean;
};

export function RashiPeriodTabs({ rashi, isEnglish }: Props) {
  const [period, setPeriod] = useState<RashifalPeriodKey>("today");
  const forecast = getPeriodForecast(rashi, period);

  return (
    <div>
      <div
        className="flex w-full gap-1 overflow-x-auto rounded-xl bg-gray-100 p-1"
        role="tablist"
        aria-label={isEnglish ? "Horoscope period" : "राशिफल अवधि"}
      >
        {RASHIFAL_PERIODS.map((p) => {
          const active = period === p.key;
          return (
            <button
              key={p.key}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => setPeriod(p.key)}
              className="shrink-0 rounded-lg px-3.5 py-2 text-[13px] transition-colors sm:flex-1 sm:px-4 sm:text-sm"
              style={{
                color: active ? PORTAL.brand : PORTAL.muted,
                backgroundColor: active ? "white" : "transparent",
                boxShadow: active ? "0 1px 2px rgba(15, 23, 42, 0.08)" : undefined,
                fontWeight: active ? 700 : 500,
              }}
            >
              {isEnglish ? p.labelEn : p.labelNp}
            </button>
          );
        })}
      </div>

      <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
        {ASPECTS.map((aspect) => {
          const text = forecast[aspect.key];
          if (!text) return null;
          const isRemedy = aspect.key === "remedy";
          return (
            <article
              key={aspect.key}
              className={`rounded-xl border p-4 ${
                aspect.key === "overview" ? "sm:col-span-2" : ""
              } ${
                isRemedy
                  ? "border-amber-100 bg-amber-50/50"
                  : "border-gray-100 bg-gray-50/70"
              }`}
            >
              <h3
                className="mb-1.5 text-xs font-semibold"
                style={{ color: isRemedy ? PORTAL.accent : PORTAL.brand }}
              >
                {isEnglish ? aspect.labelEn : aspect.labelNp}
              </h3>
              <p
                className="max-w-2xl text-sm leading-7 text-gray-700 sm:text-[15px]"
              >
                {text}
              </p>
            </article>
          );
        })}
      </div>
    </div>
  );
}
