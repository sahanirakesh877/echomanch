import Link from "next/link";
import { PortalContainer } from "@/components/portal/SectionHeader";
import { PORTAL } from "@/constants/portal";

export type LegalSection = {
  title: string;
  paragraphs?: string[];
  items?: string[];
};

type LegalDocPageProps = {
  isEnglish: boolean;
  langQ: string;
  breadcrumb: string;
  title: string;
  intro: string;
  sections: LegalSection[];
  updatedLabel: string;
};

export function LegalDocPage({
  isEnglish,
  langQ,
  breadcrumb,
  title,
  intro,
  sections,
  updatedLabel,
}: LegalDocPageProps) {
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
          <span style={{ color: PORTAL.ink }}>{breadcrumb}</span>
        </nav>

        <header className="mb-8 max-w-3xl">
          <h1
            className="text-2xl font-extrabold tracking-tight sm:text-3xl"
            style={{ color: PORTAL.brand }}
          >
            {title}
          </h1>
          <p className="mt-3 text-sm leading-relaxed text-gray-600">{intro}</p>
          <p className="mt-2 text-[12px] text-gray-400">{updatedLabel}</p>
        </header>

        <div className="max-w-3xl space-y-8">
          {sections.map((section) => (
            <section key={section.title}>
              <h2
                className="text-[11px] font-bold uppercase tracking-[0.12em]"
                style={{ color: PORTAL.accent }}
              >
                {section.title}
              </h2>
              {section.paragraphs?.map((p) => (
                <p key={p.slice(0, 48)} className="mt-2 text-sm leading-relaxed text-gray-700">
                  {p}
                </p>
              ))}
              {section.items?.length ? (
                <ul className="mt-2 list-disc space-y-1.5 pl-5 text-sm leading-relaxed text-gray-700">
                  {section.items.map((item) => (
                    <li key={item.slice(0, 48)}>{item}</li>
                  ))}
                </ul>
              ) : null}
            </section>
          ))}
        </div>

        <p className="mt-10 text-sm">
          <Link
            href={`/contact${langQ}`}
            className="font-medium hover:underline"
            style={{ color: PORTAL.brand }}
          >
            {isEnglish ? "Contact us →" : "सम्पर्क गर्नुहोस् →"}
          </Link>
        </p>
      </PortalContainer>
    </main>
  );
}
