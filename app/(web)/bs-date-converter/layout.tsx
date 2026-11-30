import type { Metadata } from "next";
import { headers } from "next/headers";
import { resolveLanguageEdition } from "@/lib/language";
import { SITE_LANG_HEADER, editionAlternates, pageTitle, requestHost } from "@/lib/seo";

export async function generateMetadata(): Promise<Metadata> {
  const headerList = await headers();
  const lang = resolveLanguageEdition(
    headerList.get(SITE_LANG_HEADER),
    requestHost(headerList)
  );
  const title = lang === "en" ? "BS date converter" : "मिति रूपान्तरण";
  return {
    title: pageTitle(title, lang),
    description:
      lang === "en"
        ? "Convert English (A.D.) and Bikram Sambat dates instantly. Supported BS 1975–2099."
        : "ई.सं. र बि.सं. मिति स्वतः रूपान्तरण — बि.सं. १९७५–२०९९।",
    alternates: editionAlternates("/bs-date-converter", lang),
  };
}

export default function BsDateLayout({ children }: { children: React.ReactNode }) {
  return children;
}
