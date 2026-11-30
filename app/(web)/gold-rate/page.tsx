"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { getFormattedNepaliDate } from "@/lib/nepaliDate";
import { PortalContainer } from "@/components/portal/SectionHeader";
import { PORTAL } from "@/constants/portal";

type RateRow = {
  key: string;
  nameNp: string;
  purity: string;
  rate: string;
  per10g?: string | null;
};

export default function GoldRatePage() {
  const [goldFine, setGoldFine] = useState("—");
  const [goldTejabi, setGoldTejabi] = useState("—");
  const [silver, setSilver] = useState("—");
  const [finePer10g, setFinePer10g] = useState<string | null>(null);
  const [silverPer10g, setSilverPer10g] = useState<string | null>(null);
  const [rateDate, setRateDate] = useState<string | null>(null);
  const [source, setSource] = useState<string | null>(null);
  const [live, setLive] = useState(false);
  const [loaded, setLoaded] = useState(false);
  const [nepaliDateStr] = useState(() => getFormattedNepaliDate());

  useEffect(() => {
    let cancelled = false;

    async function load() {
      try {
        const res = await fetch("/api/utilities", { cache: "no-store" });
        const json = await res.json();
        if (cancelled || !json.success || !json.data?.gold) return;
        const g = json.data.gold;
        if (g.fine) setGoldFine(g.fine);
        if (g.tejabi) setGoldTejabi(g.tejabi);
        if (g.silver) setSilver(g.silver);
        setFinePer10g(g.finePer10g ?? null);
        setSilverPer10g(g.silverPer10g ?? null);
        setRateDate(g.rateDate ?? null);
        setSource(g.source ?? null);
        setLive(Boolean(g.live));
      } catch {
        /* keep placeholders */
      } finally {
        if (!cancelled) setLoaded(true);
      }
    }

    void load();
    const id = window.setInterval(load, 30 * 60 * 1000);
    return () => {
      cancelled = true;
      window.clearInterval(id);
    };
  }, []);

  const rows: RateRow[] = [
    {
      key: "fine",
      nameNp: "छापावाल सुन",
      purity: "२४ क्यारेट · ९९९९",
      rate: goldFine,
      per10g: finePer10g,
    },
    {
      key: "tejabi",
      nameNp: "तेजाबी सुन",
      purity: "२२ क्यारेट",
      rate: goldTejabi,
    },
    {
      key: "silver",
      nameNp: "चाँदी",
      purity: "असली",
      rate: silver,
      per10g: silverPer10g,
    },
  ];

  return (
    <main className="w-full bg-white pb-16 text-gray-900">
      <PortalContainer className="py-8 sm:py-10">
        <nav className="mb-8 flex flex-wrap items-center gap-1.5 text-[12px] text-gray-400">
          <Link href="/" className="hover:underline" style={{ color: PORTAL.brand }}>
            गृह
          </Link>
          <span aria-hidden className="text-gray-300">
            /
          </span>
          <span className="font-medium" style={{ color: PORTAL.ink }}>
            सुन चाँदी दर
          </span>
        </nav>

        <header className="mb-8 max-w-2xl">
          <h1
            className="text-2xl font-extrabold tracking-tight sm:text-3xl"
            style={{ color: PORTAL.brand }}
          >
            सुन चाँदी दर
          </h1>
          <p className="mt-2 text-sm text-gray-600">
            प्रति तोला बजार भाउ · {nepaliDateStr}
            {rateDate ? ` · प्रकाशित ${rateDate}` : null}
            {live ? " · प्रत्यक्ष" : null}
          </p>
        </header>

        <div className="max-w-2xl overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead>
              <tr style={{ borderBottom: `1px solid ${PORTAL.rule}` }}>
                <th
                  className="pb-3 pr-4 text-[11px] font-bold uppercase tracking-[0.12em]"
                  style={{ color: PORTAL.accent }}
                >
                  धातु
                </th>
                <th
                  className="pb-3 pr-4 text-[11px] font-bold uppercase tracking-[0.12em]"
                  style={{ color: PORTAL.accent }}
                >
                  गुणस्तर
                </th>
                <th
                  className="pb-3 text-right text-[11px] font-bold uppercase tracking-[0.12em]"
                  style={{ color: PORTAL.accent }}
                >
                  दर (रु. / तोला)
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {rows.map((row) => (
                <tr key={row.key}>
                  <td className="py-4 pr-4 align-top">
                    <p className="font-bold" style={{ color: PORTAL.ink }}>
                      {row.nameNp}
                    </p>
                    {row.per10g ? (
                      <p className="mt-0.5 text-[12px] text-gray-400">
                        १० ग्राम · रु. {row.per10g}
                      </p>
                    ) : null}
                  </td>
                  <td className="py-4 pr-4 align-top text-gray-600">{row.purity}</td>
                  <td
                    className="py-4 text-right align-top text-lg font-extrabold tabular-nums sm:text-xl"
                    style={{ color: PORTAL.brand }}
                  >
                    {loaded || row.rate !== "—" ? row.rate : "…"}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <p className="mt-8 max-w-2xl text-[12px] leading-relaxed text-gray-400">
          स्रोत:{" "}
          {source?.includes("fenegosida") ? (
            <a
              href="https://fenegosida.org/"
              className="underline-offset-2 hover:underline"
              target="_blank"
              rel="noreferrer"
            >
              नेपाल सुनचाँदी व्यवसायी महासंघ (FENEGOSIDA)
            </a>
          ) : (
            source || "बजार"
          )}
          {source?.includes("ashesh") ? " · तेजाबी: ashesh.com.np" : null}
          । १ तोला ≈ ११.६६४ ग्राम। बजार अनुसार दर फेरबदल हुन सक्छ।
        </p>

        <div className="mt-6 flex flex-wrap gap-x-4 gap-y-2 text-sm">
          <Link href="/forex" className="font-medium hover:underline" style={{ color: PORTAL.brand }}>
            विदेशी विनिमय दर →
          </Link>
          <Link
            href="/bs-date-converter"
            className="font-medium hover:underline"
            style={{ color: PORTAL.brand }}
          >
            मिति रूपान्तरण →
          </Link>
        </div>
      </PortalContainer>
    </main>
  );
}
