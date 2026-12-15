"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import {
  AD_MAX,
  AD_MIN,
  BS_END_YEAR,
  BS_MONTHS_EN,
  BS_MONTHS_NP,
  BS_START_YEAR,
  bsToAdDate,
  daysInBsMonth,
  formatLocalDateInput,
  getBikramSambatDate,
  getBikramSambatFromBs,
  parseLocalDateInput,
  toNepaliDigits,
  type BSDateInfo,
} from "@/lib/bs-calendar";
import { PortalContainer } from "@/components/portal/SectionHeader";
import { PORTAL } from "@/constants/portal";
import { isEnglishHostname } from "@/lib/language";

export default function BSDateConverterPage() {
  const searchParams = useSearchParams();
  const isEnglish =
    searchParams.get("lang") === "en" ||
    (typeof window !== "undefined" && isEnglishHostname(window.location.hostname));
  const today = useMemo(() => new Date(), []);
  const initialAd = useMemo(() => formatLocalDateInput(today), [today]);
  const initialInfo = useMemo(() => getBikramSambatDate(today), [today]);

  const [adInput, setAdInput] = useState(initialAd);
  const [bsYear, setBsYear] = useState(initialInfo.year);
  const [bsMonth, setBsMonth] = useState(initialInfo.month);
  const [bsDay, setBsDay] = useState(initialInfo.day);
  const [info, setInfo] = useState<BSDateInfo>(initialInfo);
  const [error, setError] = useState<string | null>(null);

  const years = useMemo(() => {
    const list: number[] = [];
    for (let y = BS_END_YEAR; y >= BS_START_YEAR; y--) list.push(y);
    return list;
  }, []);

  const maxBsDay = daysInBsMonth(bsYear, bsMonth);

  function applyAd(next: string) {
    setAdInput(next);
    const date = parseLocalDateInput(next);
    if (!date) {
      setError(isEnglish ? "Enter a valid date." : "अमान्य अंग्रेजी मिति");
      return;
    }
    try {
      const nextInfo = getBikramSambatDate(date);
      setInfo(nextInfo);
      setBsYear(nextInfo.year);
      setBsMonth(nextInfo.month);
      setBsDay(nextInfo.day);
      setError(null);
    } catch {
      setError(isEnglish ? "This date is outside the supported range." : "यो मिति समर्थित दायरा बाहिर छ");
    }
  }

  function applyBs(year: number, month: number, day: number) {
    const max = daysInBsMonth(year, month);
    const safeDay = Math.min(Math.max(1, day), max);
    setBsYear(year);
    setBsMonth(month);
    setBsDay(safeDay);
    try {
      const nextInfo = getBikramSambatFromBs(year, month, safeDay);
      setInfo(nextInfo);
      setAdInput(formatLocalDateInput(bsToAdDate(year, month, safeDay)));
      setError(null);
    } catch {
      setError(isEnglish ? "Enter a valid B.S. date." : "अमान्य नेपाली मिति");
    }
  }

  function resetToday() {
    applyAd(formatLocalDateInput(new Date()));
  }

  const fieldClass =
    "w-full border-0 border-b bg-transparent py-2.5 text-base outline-none focus:border-b-2";
  const labelClass = "mb-1 block text-xs font-medium text-gray-500";

  return (
    <main className="w-full bg-white pb-16 text-gray-900">
      <PortalContainer className="py-6 sm:py-9">
        <nav className="mb-5 flex flex-wrap items-center gap-1.5 text-xs text-gray-400">
          <Link href={isEnglish ? "/?lang=en" : "/"} className="hover:underline" style={{ color: PORTAL.brand }}>
            {isEnglish ? "Home" : "गृह"}
          </Link>
          <span aria-hidden className="text-gray-300">/</span>
          <span className="font-medium" style={{ color: PORTAL.ink }}>
            {isEnglish ? "Date converter" : "मिति रूपान्तरण"}
          </span>
        </nav>

        <header className="mb-6 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1
              className="text-2xl font-extrabold tracking-tight sm:text-3xl"
              style={{ color: PORTAL.brand }}
            >
              {isEnglish ? "Date converter" : "मिति रूपान्तरण"}
            </h1>
            <p className="mt-1 text-sm text-gray-500">
              {isEnglish ? "Convert between A.D. and B.S." : "ई.सं. र बि.सं. मिति रूपान्तरण"}
            </p>
          </div>
          <button
            type="button"
            onClick={resetToday}
            className="text-sm font-semibold underline-offset-4 hover:underline"
            style={{ color: PORTAL.brand }}
          >
            {isEnglish ? "Today" : "आजको मिति"}
          </button>
        </header>

        <div className="grid max-w-4xl grid-cols-1 gap-4 sm:grid-cols-2">
          <section className="rounded-lg border border-gray-200 bg-white p-4 sm:p-5">
            <h2
              className="mb-4 text-sm font-bold"
              style={{ color: PORTAL.brand }}
            >
              {isEnglish ? "A.D. date" : "अंग्रेजी मिति (ई.सं.)"}
            </h2>
            <label className="block">
              <span className={labelClass}>{isEnglish ? "Date" : "मिति"}</span>
              <input
                type="date"
                value={adInput}
                min={AD_MIN}
                max={AD_MAX}
                onChange={(e) => applyAd(e.target.value)}
                className={fieldClass}
                style={{ borderColor: PORTAL.rule, color: PORTAL.ink }}
              />
            </label>
          </section>

          <section className="rounded-lg border border-gray-200 bg-white p-4 sm:p-5">
            <h2
              className="mb-4 text-sm font-bold"
              style={{ color: PORTAL.brand }}
            >
              {isEnglish ? "B.S. date" : "नेपाली मिति (बि.सं.)"}
            </h2>
            <div className="grid grid-cols-3 gap-3">
              <label className="block">
                <span className={labelClass}>{isEnglish ? "Year" : "वर्ष"}</span>
                <select
                  value={bsYear}
                  onChange={(e) => applyBs(Number(e.target.value), bsMonth, bsDay)}
                  className={fieldClass}
                  style={{ borderColor: PORTAL.rule, color: PORTAL.ink }}
                >
                  {years.map((y) => (
                    <option key={y} value={y}>
                      {isEnglish ? y : toNepaliDigits(y)}
                    </option>
                  ))}
                </select>
              </label>
              <label className="block">
                <span className={labelClass}>{isEnglish ? "Month" : "महिना"}</span>
                <select
                  value={bsMonth}
                  onChange={(e) => applyBs(bsYear, Number(e.target.value), bsDay)}
                  className={fieldClass}
                  style={{ borderColor: PORTAL.rule, color: PORTAL.ink }}
                >
                  {(isEnglish ? BS_MONTHS_EN : BS_MONTHS_NP).map((name, i) => (
                    <option key={name} value={i + 1}>
                      {name}
                    </option>
                  ))}
                </select>
              </label>
              <label className="block">
                <span className={labelClass}>{isEnglish ? "Day" : "गते"}</span>
                <select
                  value={Math.min(bsDay, maxBsDay)}
                  onChange={(e) => applyBs(bsYear, bsMonth, Number(e.target.value))}
                  className={fieldClass}
                  style={{ borderColor: PORTAL.rule, color: PORTAL.ink }}
                >
                  {Array.from({ length: maxBsDay }, (_, i) => i + 1).map((d) => (
                    <option key={d} value={d}>
                      {isEnglish ? d : toNepaliDigits(d)}
                    </option>
                  ))}
                </select>
              </label>
            </div>
          </section>
        </div>

        {error ? (
          <p className="mt-6 text-sm" style={{ color: PORTAL.accent }}>
            {error}
          </p>
        ) : null}

        <section className="mt-5 max-w-4xl rounded-lg border border-blue-100 bg-blue-50/60 p-4 sm:p-5">
          <h2 className="mb-4 text-sm font-bold" style={{ color: PORTAL.brand }}>
            {isEnglish ? "Converted date" : "रूपान्तरित मिति"}
          </h2>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <div>
              <p className="text-xs text-gray-500">{isEnglish ? "Bikram Sambat (B.S.)" : "बि.सं."}</p>
              <p
                className="mt-1 text-lg font-extrabold leading-snug sm:text-xl"
                style={{ color: PORTAL.brand }}
              >
                {isEnglish
                  ? `${BS_MONTHS_EN[info.month - 1]} ${info.day}, ${info.year}`
                  : info.formattedBs}
              </p>
            </div>
            <div>
              <p className="text-xs text-gray-500">{isEnglish ? "Gregorian (A.D.)" : "ई.सं."}</p>
              <p className="mt-1 text-lg font-semibold leading-snug" style={{ color: PORTAL.ink }}>
                {info.formattedAd}
              </p>
            </div>
            <div>
              <p className="text-xs text-gray-500">{isEnglish ? "Day of the week" : "बार"}</p>
              <p className="mt-1 text-lg font-semibold" style={{ color: PORTAL.ink }}>
                {isEnglish ? info.dayOfWeekEn : info.dayOfWeekNp}
              </p>
            </div>
          </div>
        </section>
      </PortalContainer>
    </main>
  );
}
