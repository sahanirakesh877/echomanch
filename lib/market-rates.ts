/**
 * Live Nepal market rates used by news portals:
 * - Forex: Nepal Rastra Bank public API (usually once per business day)
 * - Gold/silver: FENEGOSIDA official association API (+ Ashesh for 22K tejabi)
 */
import { toNepaliDigits } from "@/lib/bs-calendar";

export const CURRENCY_NAME_MAP: Record<string, string> = {
  USD: "अमेरिकी डलर (USD)",
  INR: "भारतीय रुपैयाँ (INR)",
  EUR: "युरो (EUR)",
  GBP: "पाउन्ड स्टर्लिङ (GBP)",
  CHF: "स्विस फ्र्याङ्क (CHF)",
  AUD: "अस्ट्रेलियन डलर (AUD)",
  CAD: "क्यानेडियन डलर (CAD)",
  SGD: "सिङ्गापुर डलर (SGD)",
  JPY: "जापानी येन (JPY 10)",
  CNY: "चिनियाँ युआन (CNY)",
  SAR: "साउदी रियाल (SAR)",
  QAR: "कतारी रियाल (QAR)",
  AED: "युएई दिराम (AED)",
  MYR: "मलेसियन रिङ्गिट (MYR)",
  KRW: "दक्षिण कोरियाली वन (KRW 100)",
  KWD: "कुवेती दिनार (KWD)",
  BHD: "बहराइन दिनार (BHD)",
  THB: "थाई बाट (THB)",
  HKD: "हङकङ डलर (HKD)",
  DKK: "ड्यानिश क्रोन (DKK)",
  SEK: "स्विडिश क्रोना (SEK)",
};

export type ForexRateRow = {
  code: string;
  nameNp: string;
  unit: number;
  buy: string;
  sell: string;
};

export type ForexSnapshot = {
  rates: ForexRateRow[];
  rateDate: string | null;
  publishedOn: string | null;
  source: "nrb.org.np";
};

export type GoldSnapshot = {
  fine: string;
  tejabi: string;
  silver: string;
  finePer10g: string | null;
  silverPer10g: string | null;
  rateDate: string | null;
  source: string;
  updatedAt: string;
};

interface NRBRateItem {
  currency?: { iso3?: string; code?: string; unit?: number; name?: string };
  iso3?: string;
  code?: string;
  unit?: number;
  name?: string;
  buy: string | number;
  sell: string | number;
}

function ymd(d: Date): string {
  return d.toISOString().slice(0, 10);
}

/** Indian-style grouping, optional Devanagari digits. */
export function formatNprAmount(
  value: number | string,
  opts?: { nepaliDigits?: boolean; decimals?: number }
): string {
  const nepali = opts?.nepaliDigits ?? true;
  const num = typeof value === "number" ? value : Number(String(value).replace(/,/g, ""));
  if (!Number.isFinite(num)) return String(value);
  const decimals = opts?.decimals ?? (Number.isInteger(num) ? 0 : 2);
  const en = num.toLocaleString("en-IN", {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  });
  return nepali ? toNepaliDigits(en) : en;
}

async function fetchJsonWithTimeout(
  url: string,
  ms = 12_000,
  init?: RequestInit
): Promise<Response> {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), ms);
  try {
    return await fetch(url, {
      ...init,
      signal: ctrl.signal,
      headers: {
        Accept: "application/json,text/html,*/*",
        "User-Agent": "EchoManch/1.0 (+https://echomanch.vercel.app)",
        ...(init?.headers || {}),
      },
    });
  } finally {
    clearTimeout(timer);
  }
}

function parseNrbPayload(payload: unknown): ForexSnapshot | null {
  if (!Array.isArray(payload) || payload.length === 0) return null;
  // NRB returns chronological ascending — take the newest day.
  const day = payload[payload.length - 1] as {
    date?: string;
    published_on?: string;
    rates?: NRBRateItem[];
  };
  if (!day?.rates?.length) return null;

  const rates = day.rates
    .map((r) => {
      const code = (
        r.currency?.iso3 ||
        r.currency?.code ||
        r.iso3 ||
        r.code ||
        ""
      ).toUpperCase();
      const name = r.currency?.name || r.name || "";
      const nameNp = CURRENCY_NAME_MAP[code] || (name ? `${name} (${code})` : code);
      return {
        code: code || "FOREX",
        nameNp,
        unit: Number(r.currency?.unit || r.unit || 1) || 1,
        buy: String(r.buy),
        sell: String(r.sell),
      };
    })
    .filter((r) => r.code !== "FOREX");

  if (!rates.length) return null;
  return {
    rates,
    rateDate: day.date || null,
    publishedOn: day.published_on || null,
    source: "nrb.org.np",
  };
}

/**
 * Official NRB forex. Looks back several days because weekends/holidays
 * often have no payload for "today".
 */
export async function fetchNrbForex(): Promise<ForexSnapshot | null> {
  const today = new Date();
  const to = ymd(today);
  const fromDate = new Date(today);
  fromDate.setUTCDate(fromDate.getUTCDate() - 14);
  const from = ymd(fromDate);
  const url = `https://www.nrb.org.np/api/forex/v1/rates?page=1&per_page=14&from=${from}&to=${to}`;

  for (let attempt = 0; attempt < 2; attempt++) {
    try {
      const res = await fetchJsonWithTimeout(url, 12_000, {
        next: { revalidate: 1800 },
      });
      if (!res.ok) continue;
      const json = (await res.json()) as { data?: { payload?: unknown } };
      const parsed = parseNrbPayload(json?.data?.payload);
      if (parsed) return parsed;
    } catch {
      /* retry */
    }
  }
  return null;
}

type FenegosidaRow = {
  rateType?: string;
  todayBaseRatePerGram?: number;
  todayDate?: string;
};

function pickFenegosidaRate(rows: FenegosidaRow[], needles: string[]): number | null {
  const row = rows.find((r) => {
    const t = r.rateType || "";
    return needles.every((n) => t.includes(n));
  });
  const n = row?.todayBaseRatePerGram;
  return typeof n === "number" && Number.isFinite(n) ? n : null;
}

async function fetchFenegosidaGold(): Promise<{
  fineTola: number | null;
  silverTola: number | null;
  fine10g: number | null;
  silver10g: number | null;
  rateDate: string | null;
} | null> {
  try {
    const res = await fetchJsonWithTimeout(
      "https://api.fenegosida.org/api/website/v1/Dashboard/today",
      10_000,
      { next: { revalidate: 1800 } }
    );
    if (!res.ok) return null;
    const rows = (await res.json()) as FenegosidaRow[];
    if (!Array.isArray(rows) || !rows.length) return null;

    const fineTola = pickFenegosidaRate(rows, ["सुन", "तोला"]);
    const silverTola = pickFenegosidaRate(rows, ["चाँदी", "तोला"]);
    const fine10g = pickFenegosidaRate(rows, ["सुन", "ग्राम"]);
    const silver10g = pickFenegosidaRate(rows, ["चाँदी", "ग्राम"]);
    const rateDate = rows[0]?.todayDate ? rows[0].todayDate.slice(0, 10) : null;

    return { fineTola, silverTola, fine10g, silver10g, rateDate };
  } catch {
    return null;
  }
}

/** Ashesh publishes Hallmark / Tajabi / Silver per tola (HTML). */
async function fetchAsheshGold(): Promise<{
  fine: number | null;
  tejabi: number | null;
  silver: number | null;
} | null> {
  try {
    const res = await fetchJsonWithTimeout("https://www.ashesh.com.np/gold/", 10_000, {
      next: { revalidate: 1800 },
    });
    if (!res.ok) return null;
    const html = await res.text();
    // Page lists tola first, then 10g — keep the first hit per metal (tola).
    const blocks = [
      ...html.matchAll(
        /<div class="name">([^<]*)<\/div>[\s\S]*?<div class="rate_buying">\s*Rs\s*([\d,.]+)\s*<\/div>[\s\S]*?<div class="unit">\s*([^<]*?)\s*<\/div>/gi
      ),
    ];
    let fine: number | null = null;
    let tejabi: number | null = null;
    let silver: number | null = null;
    for (const m of blocks) {
      const name = m[1].replace(/\s+/g, " ").trim().toLowerCase();
      const amount = Number(m[2].replace(/,/g, ""));
      const unit = m[3].replace(/\s+/g, " ").trim().toLowerCase();
      if (!Number.isFinite(amount) || !unit.includes("tola")) continue;
      if ((name.includes("hallmark") || name.includes("fine")) && fine == null) {
        fine = amount;
      } else if (
        (name.includes("tajabi") || name.includes("tejabi")) &&
        tejabi == null
      ) {
        tejabi = amount;
      } else if (name.includes("silver") && silver == null) {
        silver = amount;
      }
    }
    if (fine == null && tejabi == null && silver == null) return null;
    return { fine, tejabi, silver };
  } catch {
    return null;
  }
}

export async function fetchNepalGoldRates(): Promise<GoldSnapshot | null> {
  const [fenego, ashesh] = await Promise.all([fetchFenegosidaGold(), fetchAsheshGold()]);
  if (!fenego && !ashesh) return null;

  const fineNum = fenego?.fineTola ?? ashesh?.fine ?? null;
  const silverNum = fenego?.silverTola ?? ashesh?.silver ?? null;
  // FENEGOSIDA no longer lists 22K; Ashesh still publishes Tajabi.
  const tejabiNum =
    ashesh?.tejabi ??
    (fineNum != null ? Math.round((fineNum * 22) / 24) : null);

  if (fineNum == null && silverNum == null && tejabiNum == null) return null;

  const sources = [
    fenego ? "fenegosida.org" : null,
    ashesh?.tejabi != null ? "ashesh.com.np" : null,
  ].filter(Boolean);

  return {
    fine: fineNum != null ? formatNprAmount(fineNum) : "—",
    tejabi: tejabiNum != null ? formatNprAmount(tejabiNum) : "—",
    silver: silverNum != null ? formatNprAmount(silverNum) : "—",
    finePer10g:
      fenego?.fine10g != null ? formatNprAmount(fenego.fine10g) : null,
    silverPer10g:
      fenego?.silver10g != null ? formatNprAmount(fenego.silver10g, { decimals: 1 }) : null,
    rateDate: fenego?.rateDate ?? null,
    source: sources.join(" · ") || "market",
    updatedAt: new Date().toISOString(),
  };
}
