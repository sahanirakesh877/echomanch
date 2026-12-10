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
  const title = lang === "en" ? "Cookie policy" : "कुकी नीति";
  return {
    title: pageTitle(title, lang),
    description:
      lang === "en"
        ? `${SITE_CONFIG.name} cookie policy.`
        : `${SITE_CONFIG.nameNp} कुकी नीति।`,
    alternates: editionAlternates("/cookies", lang),
  };
}

export default async function CookiesPage({ searchParams }: PageProps) {
  const sp = await searchParams;
  const headerList = await headers();
  const lang = resolveLanguageEdition(sp.lang, requestHost(headerList));
  const isEnglish = lang === "en";
  const langQ = isEnglish ? "?lang=en" : "";

  const sections = isEnglish
    ? [
        {
          title: "What cookies are",
          paragraphs: [
            "Cookies are small text files stored on your device. Similar technologies (local storage, pixels) may also be used to keep preferences, measure traffic, or support ads.",
          ],
        },
        {
          title: "How we use them",
          items: [
            "Essential — sign-in session, security, and basic site operation.",
            "Preferences — language edition and similar choices.",
            "Analytics — understand which pages are read (for example via Google Analytics / Tag Manager when configured).",
            "Advertising — measure or deliver ads when ad partners’ scripts are present.",
            "Push notifications — permission and subscription state when you opt in.",
          ],
        },
        {
          title: "Third parties",
          paragraphs: [
            "Analytics, advertising, email, and hosting providers may set their own cookies under their policies when their tools load on our pages.",
          ],
        },
        {
          title: "Your choices",
          paragraphs: [
            "You can block or delete cookies in your browser settings. Some features (staying signed in, remembering language, notification opt-in) may not work fully without cookies.",
            `For privacy questions, email ${SITE_CONFIG.email}. See also our Privacy policy.`,
          ],
        },
      ]
    : [
        {
          title: "कुकी के हो?",
          paragraphs: [
            "कुकी भनेको तपाईंको उपकरणमा राखिने सानो टेक्स्ट फाइल हो। प्राथमिकता, ट्राफिक मापन वा विज्ञापनका लागि लोकल स्टोरेज/पिक्सेल जस्ता प्रविधि पनि प्रयोग हुन सक्छ।",
          ],
        },
        {
          title: "हामी कसरी प्रयोग गर्छौं",
          items: [
            "आवश्यक — लगइन सत्र, सुरक्षा र साइट सञ्चालन।",
            "प्राथमिकता — भाषा संस्करण जस्ता छनोट।",
            "एनालिटिक्स — कुन पृष्ठ पढिन्छ भन्ने बुझ्न (कन्फिगर गरिएको GA/GTM)।",
            "विज्ञापन — विज्ञापन साझेदारका स्क्रिप्ट भए मापन/प्रदर्शन।",
            "पुश सूचना — अनुमति र सदस्यता अवस्था।",
          ],
        },
        {
          title: "तेस्रो पक्ष",
          paragraphs: [
            "एनालिटिक्स, विज्ञापन, इमेल र होस्टिङ प्रदायकले आफ्ना नीतिअनुसार कुकी राख्न सक्छन्।",
          ],
        },
        {
          title: "तपाईंका विकल्प",
          paragraphs: [
            "ब्राउजर सेटिङबाट कुकी ब्लक/मेटाउन सकिन्छ। कुकीबिना केही सुविधा पूर्ण नचल्न सक्छ।",
            `गोपनीयतासम्बन्धी प्रश्नका लागि ${SITE_CONFIG.email} मा लेख्नुहोस्। गोपनीयता नीति पनि हेर्नुहोस्।`,
          ],
        },
      ];

  return (
    <LegalDocPage
      isEnglish={isEnglish}
      langQ={langQ}
      breadcrumb={isEnglish ? "Cookies" : "कुकी"}
      title={isEnglish ? "Cookie policy" : "कुकी नीति"}
      intro={
        isEnglish
          ? "How Echo Manch uses cookies and similar technologies."
          : "इको माञ्चले कुकी तथा सम्बन्धित प्रविधि कसरी प्रयोग गर्छ।"
      }
      sections={sections}
      updatedLabel={isEnglish ? "Updated: 30 November 2026" : "अद्यावधिक: ३० नोभेम्बर २०२६"}
    />
  );
}
