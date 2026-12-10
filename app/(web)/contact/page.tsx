import type { Metadata } from "next";
import Link from "next/link";
import { headers } from "next/headers";
import { Mail, Phone, MapPin } from "lucide-react";
import { SITE_CONFIG } from "@/constants/site";
import { resolveLanguageEdition } from "@/lib/language";
import { editionAlternates, pageTitle, requestHost } from "@/lib/seo";
import { PortalContainer } from "@/components/portal/SectionHeader";
import { PORTAL } from "@/constants/portal";

type PageProps = { searchParams: Promise<{ lang?: string }> };

export async function generateMetadata({ searchParams }: PageProps): Promise<Metadata> {
  const sp = await searchParams;
  const headerList = await headers();
  const lang = resolveLanguageEdition(sp.lang, requestHost(headerList));
  const title = lang === "en" ? "Contact" : "सम्पर्क";
  return {
    title: pageTitle(title, lang),
    description:
      lang === "en"
        ? `Contact ${SITE_CONFIG.name} newsroom.`
        : `${SITE_CONFIG.nameNp} समाचार कक्षसँग सम्पर्क गर्नुहोस्।`,
    alternates: editionAlternates("/contact", lang),
  };
}

function telHref(phone: string): string {
  return `tel:${phone.replace(/[^\d+]/g, "")}`;
}

export default async function ContactPage({ searchParams }: PageProps) {
  const sp = await searchParams;
  const headerList = await headers();
  const lang = resolveLanguageEdition(sp.lang, requestHost(headerList));
  const isEnglish = lang === "en";
  const langQ = isEnglish ? "?lang=en" : "";
  const phones = SITE_CONFIG.phones;

  return (
    <main className="w-full bg-white pb-16 text-gray-900">
      <PortalContainer className="py-8 sm:py-10">
        <nav className="mb-8 text-[12px] text-gray-400">
          <Link
            href={isEnglish ? "/?lang=en" : "/"}
            className="hover:underline"
            style={{ color: PORTAL.brand }}
          >
            {isEnglish ? "Home" : "गृह"}
          </Link>
          <span className="mx-1.5">/</span>
          <span style={{ color: PORTAL.ink }}>{isEnglish ? "Contact" : "सम्पर्क"}</span>
        </nav>

        <h1 className="text-2xl font-extrabold sm:text-3xl" style={{ color: PORTAL.brand }}>
          {isEnglish ? "Contact us" : "सम्पर्क गर्नुहोस्"}
        </h1>
        <p className="mt-3 max-w-xl text-sm text-gray-600">
          {isEnglish
            ? "Reach the newsroom for tips, corrections, and partnership inquiries."
            : "समाचार सुझाव, सच्याइ र सहकार्यका लागि हामीलाई सम्पर्क गर्नुहोस्।"}
        </p>

        <ul className="mt-8 max-w-md space-y-4 text-sm">
          <li className="flex items-start gap-3">
            <Mail className="mt-0.5 h-4 w-4 shrink-0" style={{ color: PORTAL.accent }} />
            <div>
              <a
                href={`mailto:${SITE_CONFIG.email}`}
                className="font-medium hover:underline"
                style={{ color: PORTAL.brand }}
              >
                {SITE_CONFIG.email}
              </a>
              <p className="mt-0.5 text-[12px] text-gray-400">
                {isEnglish ? "General & partnerships" : "सामान्य र सहकार्य"}
              </p>
            </div>
          </li>
          <li className="flex items-start gap-3">
            <Mail className="mt-0.5 h-4 w-4 shrink-0" style={{ color: PORTAL.accent }} />
            <div>
              <a
                href={`mailto:${SITE_CONFIG.tipsEmail}`}
                className="font-medium hover:underline"
                style={{ color: PORTAL.brand }}
              >
                {SITE_CONFIG.tipsEmail}
              </a>
              <p className="mt-0.5 text-[12px] text-gray-400">
                {isEnglish ? "News tips & corrections" : "समाचार सुझाव र सच्याइ"}
              </p>
            </div>
          </li>
          {phones.length > 0 ? (
            <li className="flex items-start gap-3">
              <Phone className="mt-0.5 h-4 w-4 shrink-0" style={{ color: PORTAL.accent }} />
              <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                {phones.map((phone, i) => (
                  <span key={phone} className="inline-flex items-center gap-2">
                    {i > 0 ? <span className="text-gray-300">·</span> : null}
                    <a href={telHref(phone)} className="hover:underline" style={{ color: PORTAL.ink }}>
                      {phone}
                    </a>
                  </span>
                ))}
              </div>
            </li>
          ) : null}
          <li className="flex items-start gap-3">
            <MapPin className="mt-0.5 h-4 w-4 shrink-0" style={{ color: PORTAL.accent }} />
            <span>{isEnglish ? SITE_CONFIG.addressEn : SITE_CONFIG.addressNp}</span>
          </li>
        </ul>

        <div className="mt-10 flex flex-wrap gap-x-4 gap-y-2 text-sm">
          <Link href={`/about${langQ}`} className="font-medium hover:underline" style={{ color: PORTAL.brand }}>
            {isEnglish ? "About us →" : "हाम्रो बारे →"}
          </Link>
          <Link href={`/privacy${langQ}`} className="font-medium hover:underline" style={{ color: PORTAL.brand }}>
            {isEnglish ? "Privacy →" : "गोपनीयता →"}
          </Link>
          <Link href={`/terms${langQ}`} className="font-medium hover:underline" style={{ color: PORTAL.brand }}>
            {isEnglish ? "Terms →" : "सर्तहरू →"}
          </Link>
        </div>
      </PortalContainer>
    </main>
  );
}
