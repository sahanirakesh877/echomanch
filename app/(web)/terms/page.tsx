import type { Metadata } from "next";
import { headers } from "next/headers";
import { SITE_CONFIG } from "@/constants/site";
import { resolveLanguageEdition } from "@/lib/language";
import { editionAlternates, pageTitle, requestHost } from "@/lib/seo";
import { LegalDocPage } from "@/components/portal/LegalDocPage";

type PageProps = { searchParams: Promise<{ lang?: string }> };

export async function generateMetadata({ searchParams }: PageProps): Promise<Metadata> {
  const sp = await searchParams;
  const headerList = await headers();
  const lang = resolveLanguageEdition(sp.lang, requestHost(headerList));
  const title = lang === "en" ? "Terms of use" : "प्रयोगका सर्तहरू";
  return {
    title: pageTitle(title, lang),
    description:
      lang === "en"
        ? `${SITE_CONFIG.name} terms of use.`
        : `${SITE_CONFIG.nameNp} प्रयोगका सर्तहरू।`,
    alternates: editionAlternates("/terms", lang),
  };
}

export default async function TermsPage({ searchParams }: PageProps) {
  const sp = await searchParams;
  const headerList = await headers();
  const lang = resolveLanguageEdition(sp.lang, requestHost(headerList));
  const isEnglish = lang === "en";
  const langQ = isEnglish ? "?lang=en" : "";

  const sections = isEnglish
    ? [
        {
          title: "Acceptance",
          paragraphs: [
            `By using ${SITE_CONFIG.domain} and related Echo Manch services, you agree to these terms. If you do not agree, please do not use the site.`,
          ],
        },
        {
          title: "Content & copyright",
          paragraphs: [
            "News articles, photos, video, graphics, and branding on this site are protected by copyright and other laws unless otherwise stated.",
            "You may share links and brief excerpts for personal, non-commercial use with clear attribution. Republishing full stories, scraping at scale, or commercial reuse without written permission is not allowed.",
          ],
        },
        {
          title: "User contributions",
          items: [
            "Comments and messages must be lawful, respectful, and not defamatory or abusive.",
            "We may moderate, edit, or remove contributions that violate these terms or our editorial standards.",
            "You are responsible for the content you submit.",
          ],
        },
        {
          title: "Accounts & security",
          paragraphs: [
            "If you create an account, keep your credentials confidential. We may suspend accounts used for abuse, spam, or security risks.",
          ],
        },
        {
          title: "Disclaimer",
          paragraphs: [
            "News and utility data (including forex, gold, and horoscope) are provided for information. See our Disclaimer page for limits of liability.",
          ],
        },
        {
          title: "Changes",
          paragraphs: [
            "We may update these terms. Continued use after changes means you accept the revised terms. The date below reflects the latest update.",
          ],
        },
      ]
    : [
        {
          title: "स्वीकृति",
          paragraphs: [
            `${SITE_CONFIG.domain} र सम्बन्धित सेवा प्रयोग गर्दा यी सर्तहरू मान्नुभएको मानिन्छ। असहमत हुनुहुन्छ भने साइट प्रयोग नगर्नुहोस्।`,
          ],
        },
        {
          title: "सामग्री र प्रतिलिपि अधिकार",
          paragraphs: [
            "यस साइटका समाचार, तस्बिर, भिडियो, ग्राफिक्स र ब्रान्डिङ कानुनद्वारा संरक्षित छन्।",
            "व्यक्तिगत, गैर-व्यावसायिक प्रयोगका लागि लिङ्क र छोटो अंश स्पष्ट स्रोतसहित साझा गर्न सकिन्छ। पूर्ण सामग्री पुनःप्रकाशन, ठूलो स्क्र्यापिङ वा अनुमतिबिना व्यावसायिक प्रयोग गर्न पाइँदैन।",
          ],
        },
        {
          title: "प्रयोगकर्ता योगदान",
          items: [
            "टिप्पणी र सन्देश कानुनी, सम्मानजनक र मानहानिकारक/अपमानजनक नहुनुपर्छ।",
            "हामी मापदण्डविपरीतका योगदान सम्पादन वा हटाउन सक्छौं।",
            "तपाईंले पठाएको सामग्रीको जिम्मेवारी तपाईंकै हो।",
          ],
        },
        {
          title: "खाता र सुरक्षा",
          paragraphs: [
            "खाता बनाउनुभएको छ भने पासवर्ड सुरक्षित राख्नुहोस्। दुरुपयोग वा सुरक्षा जोखिममा खाता निलम्बन हुन सक्छ।",
          ],
        },
        {
          title: "अस्वीकरण",
          paragraphs: [
            "समाचार तथा उपयोगी दररेट (विनिमय, सुनचाँदी, राशिफल) जानकारीका लागि मात्र हुन्। दायित्वको सीमा अस्वीकरण पृष्ठमा हेर्नुहोस्।",
          ],
        },
        {
          title: "परिवर्तन",
          paragraphs: [
            "यी सर्तहरू अद्यावधिक हुन सक्छन्। परिवर्तनपछि प्रयोग जारी राख्नु स्वीकृति हो।",
          ],
        },
      ];

  return (
    <LegalDocPage
      isEnglish={isEnglish}
      langQ={langQ}
      breadcrumb={isEnglish ? "Terms" : "सर्तहरू"}
      title={isEnglish ? "Terms of use" : "प्रयोगका सर्तहरू"}
      intro={
        isEnglish
          ? `Rules for using ${SITE_CONFIG.name} digital news services.`
          : `${SITE_CONFIG.nameNp} डिजिटल समाचार सेवा प्रयोगसम्बन्धी नियम।`
      }
      sections={sections}
      updatedLabel={isEnglish ? "Updated: 30 November 2026" : "अद्यावधिक: ३० नोभेम्बर २०२६"}
    />
  );
}
