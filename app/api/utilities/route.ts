import { prisma } from "@/lib/prisma";
import { apiSuccess } from "@/lib/api-response";
import { normalizeRashifalList } from "@/lib/rashifal";
import {
  fetchNepalGoldRates,
  fetchNrbForex,
  type ForexRateRow,
} from "@/lib/market-rates";

/** Avoid DB access during `next build` static generation. */
export const dynamic = "force-dynamic";
export const revalidate = 1800;

const FALLBACK_FOREX: ForexRateRow[] = [
  { code: "USD", nameNp: "अमेरिकी डलर (USD)", unit: 1, buy: "148.48", sell: "149.08" },
  { code: "INR", nameNp: "भारतीय रुपैयाँ (INR)", unit: 100, buy: "160.00", sell: "160.15" },
  { code: "EUR", nameNp: "युरो (EUR)", unit: 1, buy: "165.00", sell: "165.70" },
  { code: "GBP", nameNp: "पाउन्ड स्टर्लिङ (GBP)", unit: 1, buy: "190.00", sell: "190.80" },
];

export async function GET() {
  const [forexResult, goldResult, settingsResult] = await Promise.allSettled([
    fetchNrbForex(),
    fetchNepalGoldRates(),
    (async () => {
      const settings = await prisma.setting.findMany({
        where: {
          key: { in: ["gold_fine", "gold_tejabi", "silver", "rashifal_json"] },
        },
      });
      return settings;
    })(),
  ]);

  const forexLive = forexResult.status === "fulfilled" ? forexResult.value : null;
  const goldLive = goldResult.status === "fulfilled" ? goldResult.value : null;
  const settings =
    settingsResult.status === "fulfilled" ? settingsResult.value : [];

  let goldFineDb: string | null = null;
  let goldTejabiDb: string | null = null;
  let silverDb: string | null = null;
  let rashifalRaw: unknown = null;

  for (const s of settings) {
    if (s.key === "gold_fine") goldFineDb = s.value;
    if (s.key === "gold_tejabi") goldTejabiDb = s.value;
    if (s.key === "silver") silverDb = s.value;
    if (s.key === "rashifal_json") {
      try {
        rashifalRaw = JSON.parse(s.value);
      } catch {
        /* ignore bad JSON */
      }
    }
  }

  const allForexRates = forexLive?.rates?.length ? forexLive.rates : FALLBACK_FOREX;
  const pick = (code: string) =>
    allForexRates.find((r) => r.code === code)?.buy ?? "—";

  const forexSummary = {
    usd: pick("USD"),
    inr: pick("INR"),
    eur: pick("EUR"),
    gbp: pick("GBP"),
    rateDate: forexLive?.rateDate ?? null,
    publishedOn: forexLive?.publishedOn ?? null,
    source: forexLive?.source ?? "fallback",
    updatedAt: new Date().toISOString(),
    live: Boolean(forexLive?.rates?.length),
  };

  // Prefer live association rates; admin DB values remain as offline fallback.
  const gold = {
    fine: goldLive?.fine && goldLive.fine !== "—" ? goldLive.fine : goldFineDb ?? "—",
    tejabi:
      goldLive?.tejabi && goldLive.tejabi !== "—"
        ? goldLive.tejabi
        : goldTejabiDb ?? "—",
    silver:
      goldLive?.silver && goldLive.silver !== "—"
        ? goldLive.silver
        : silverDb ?? "—",
    finePer10g: goldLive?.finePer10g ?? null,
    silverPer10g: goldLive?.silverPer10g ?? null,
    rateDate: goldLive?.rateDate ?? null,
    source: goldLive?.source ?? (goldFineDb ? "admin" : "fallback"),
    updatedAt: goldLive?.updatedAt ?? new Date().toISOString(),
    live: Boolean(goldLive),
  };

  return apiSuccess({
    forex: forexSummary,
    allForexRates,
    gold,
    rashifal: normalizeRashifalList(rashifalRaw),
  });
}
