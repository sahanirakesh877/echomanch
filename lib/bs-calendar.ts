/**
 * Bikram Sambat ↔ Gregorian conversion via @remotemerge/nepali-date-converter
 * (timezone-independent lookup table, BS 1975–2099).
 */
import DateConverter from "@remotemerge/nepali-date-converter";

export const BS_START_YEAR = 1975 as const;
export const BS_END_YEAR = 2099 as const;

export interface BSDateParts {
  year: number;
  /** 1–12 (Baishakh–Chaitra) */
  month: number;
  day: number;
}

export interface BSDateInfo {
  year: number;
  month: number;
  day: number;
  yearNp: string;
  monthNp: string;
  monthEn: string;
  dayNp: string;
  dayOfWeekNp: string;
  dayOfWeekEn: string;
  formattedBs: string;
  formattedAd: string;
}

const nepaliDigits = ["०", "१", "२", "३", "४", "५", "६", "७", "८", "९"];

export function toNepaliDigits(num: number | string): string {
  return String(num)
    .split("")
    .map((char) => (char >= "0" && char <= "9" ? nepaliDigits[parseInt(char, 10)] : char))
    .join("");
}

export const BS_MONTHS_NP = [
  "वैशाख",
  "जेठ",
  "असार",
  "साउन",
  "भदौ",
  "असोज",
  "कात्तिक",
  "मंसिर",
  "पुस",
  "माघ",
  "फागुन",
  "चैत",
] as const;

export const BS_MONTHS_EN = [
  "Baishakh",
  "Jestha",
  "Ashadh",
  "Shrawan",
  "Bhadra",
  "Ashwin",
  "Kartik",
  "Mangsir",
  "Poush",
  "Magh",
  "Falgun",
  "Chaitra",
] as const;

const WEEKDAYS_NP = [
  "आइतबार",
  "सोमबार",
  "मङ्गलबार",
  "बुधबार",
  "बिहीबार",
  "शुक्रबार",
  "शनिबार",
] as const;

const WEEKDAYS_EN = [
  "Sunday",
  "Monday",
  "Tuesday",
  "Wednesday",
  "Thursday",
  "Friday",
  "Saturday",
] as const;

function pad2(n: number): string {
  return String(n).padStart(2, "0");
}

function ymd(year: number, month: number, day: number): string {
  return `${year}-${pad2(month)}-${pad2(day)}`;
}

/** Parse `YYYY-MM-DD` as a local calendar date (avoids UTC shift). */
export function parseLocalDateInput(value: string): Date | null {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value.trim());
  if (!m) return null;
  const y = Number(m[1]);
  const mo = Number(m[2]);
  const d = Number(m[3]);
  const date = new Date(y, mo - 1, d);
  if (date.getFullYear() !== y || date.getMonth() !== mo - 1 || date.getDate() !== d) {
    return null;
  }
  return date;
}

export function formatLocalDateInput(date: Date = new Date()): string {
  return ymd(date.getFullYear(), date.getMonth() + 1, date.getDate());
}

/** AD calendar bounds supported by the converter. */
export const AD_MIN = "1918-04-13";
export const AD_MAX = "2043-04-13";

const daysInMonthCache = new Map<string, number>();

export function daysInBsMonth(year: number, month1: number): number {
  if (year < BS_START_YEAR || year > BS_END_YEAR || month1 < 1 || month1 > 12) {
    return 30;
  }
  const key = `${year}-${month1}`;
  const cached = daysInMonthCache.get(key);
  if (cached != null) return cached;
  let length = 30;
  for (let day = 32; day >= 28; day--) {
    try {
      new DateConverter(ymd(year, month1, day)).toAd();
      length = day;
      break;
    } catch {
      /* try shorter month */
    }
  }
  daysInMonthCache.set(key, length);
  return length;
}

export function adToBsParts(date: Date): BSDateParts {
  const bs = new DateConverter(formatLocalDateInput(date)).toBs();
  return { year: bs.year, month: bs.month, day: bs.date };
}

export function bsToAdParts(
  year: number,
  month1: number,
  day: number
): { year: number; month: number; day: number } {
  const ad = new DateConverter(ymd(year, month1, day)).toAd();
  return { year: ad.year, month: ad.month, day: ad.date };
}

export function bsToAdDate(year: number, month1: number, day: number): Date {
  const ad = bsToAdParts(year, month1, day);
  return new Date(ad.year, ad.month - 1, ad.day);
}

function enrich(parts: BSDateParts, ad: Date): BSDateInfo {
  const dow = ad.getDay();
  const yearNp = toNepaliDigits(parts.year);
  const dayNp = toNepaliDigits(parts.day);
  const monthNp = BS_MONTHS_NP[parts.month - 1];
  const monthEn = BS_MONTHS_EN[parts.month - 1];
  return {
    year: parts.year,
    month: parts.month,
    day: parts.day,
    yearNp,
    monthNp,
    monthEn,
    dayNp,
    dayOfWeekNp: WEEKDAYS_NP[dow],
    dayOfWeekEn: WEEKDAYS_EN[dow],
    formattedBs: `बि.सं. ${yearNp} ${monthNp} ${dayNp}, ${WEEKDAYS_NP[dow]}`,
    formattedAd: `${WEEKDAYS_EN[dow]}, ${ad.getDate()} ${ad.toLocaleString("en", { month: "long" })} ${ad.getFullYear()}`,
  };
}

/** Convert Gregorian Date → Bikram Sambat display info. */
export function getBikramSambatDate(date: Date = new Date()): BSDateInfo {
  const parts = adToBsParts(date);
  return enrich(parts, date);
}

/** Convert BS Y/M/D → display info (+ matching AD). */
export function getBikramSambatFromBs(
  year: number,
  month1: number,
  day: number
): BSDateInfo {
  const ad = bsToAdDate(year, month1, day);
  return enrich({ year, month: month1, day }, ad);
}

export function isBsInRange(year: number): boolean {
  return year >= BS_START_YEAR && year <= BS_END_YEAR;
}
