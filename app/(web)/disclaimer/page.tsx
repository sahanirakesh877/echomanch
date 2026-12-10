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
  const title = lang === "en" ? "Disclaimer" : "अस्वीकरण";
  return {
    title: pageTitle(title, lang),
    description:
      lang === "en"
        ? `${SITE_CONFIG.name} editorial and liability disclaimer.`
        : `${SITE_CONFIG.nameNp} सम्पादकीय तथा दायित्व अस्वीकरण।`,
    alternates: editionAlternates("/disclaimer", lang),
  };
}

export default async function DisclaimerPage({ searchParams }: PageProps) {
  const sp = await searchParams;
  const headerList = await headers();
  const lang = resolveLanguageEdition(sp.lang, requestHost(headerList));
  const isEnglish = lang === "en";
  const langQ = isEnglish ? "?lang=en" : "";

  const sections = isEnglish
    ? [
        {
          title: "Editorial content",
          paragraphs: [
            `${SITE_CONFIG.name} publishes news and analysis in good faith. We work to verify facts before publication and correct errors when identified.`,
            "Opinions in analysis, columns, or guest pieces belong to their authors and do not necessarily represent the newsroom’s institutional position.",
          ],
        },
        {
          title: "No professional advice",
          paragraphs: [
            "Content on this site is for general information. It is not legal, medical, investment, or other professional advice. Seek qualified professionals for decisions that affect your rights, health, or finances.",
          ],
        },
        {
          title: "Market & utility data",
          items: [
            "Foreign exchange rates are sourced from Nepal Rastra Bank’s public data and may lag official updates.",
            "Gold and silver rates reference FENEGOSIDA / market publishers and can change during the day.",
            "Horoscope and calendar tools are informational and entertainment-oriented.",
          ],
        },
        {
          title: "Third-party links & ads",
          paragraphs: [
            "External links and advertisements are provided for convenience. We do not control third-party sites and are not responsible for their content, privacy practices, or transactions.",
          ],
        },
        {
          title: "Limitation of liability",
          paragraphs: [
            "To the fullest extent permitted by law, Echo Manch is not liable for loss or damage arising from use of the site, reliance on published information, or temporary unavailability of services.",
          ],
        },
        {
          title: "Corrections",
          paragraphs: [
            `Send correction requests to ${SITE_CONFIG.tipsEmail}. We review credible reports and update stories when warranted.`,
          ],
        },
      ]
    : [
        {
          title: "सम्पादकीय सामग्री",
          paragraphs: [
            `${SITE_CONFIG.nameNp} सदभावनासाथ समाचार र विश्लेषण प्रकाशित गर्छ। प्रकाशनअघि तथ्य जाँच गर्ने र गल्ती भेटिए सच्याउने प्रयास गरिन्छ।`,
            "विश्लेषण, स्तम्भ वा अतिथि लेखका विचार सम्बन्धित लेखकका हुन्; समाचार कक्षको संस्थागत धारणा हुन् भन्ने जरुरी छैन।",
          ],
        },
        {
          title: "व्यावसायिक सल्लाह होइन",
          paragraphs: [
            "यस साइटको सामग्री सामान्य जानकारीका लागि हो। यो कानुनी, चिकित्सा, लगानी वा अन्य व्यावसायिक सल्लाह होइन।",
          ],
        },
        {
          title: "बजार तथा उपयोगी तथ्याङ्क",
          items: [
            "विदेशी विनिमय दर नेपाल राष्ट्र बैंकको सार्वजनिक स्रोतबाट आउँछ; आधिकारिक अद्यावधिकभन्दा ढिलो हुन सक्छ।",
            "सुनचाँदी दर FENEGOSIDA / बजार प्रकाशकसँग सम्बन्धित हुन सक्छ र दिनभर फेरिन सक्छ।",
            "राशिफल र पात्रो उपकरण जानकारी/मनोरञ्जन प्रकृतिका हुन्।",
          ],
        },
        {
          title: "तेस्रो पक्षका लिङ्क र विज्ञापन",
          paragraphs: [
            "बाह्य लिङ्क र विज्ञापन सुविधाका लागि हुन्। तेस्रो पक्षका साइटको सामग्री, गोपनीयता वा कारोबारको जिम्मेवारी हाम्रो होइन।",
          ],
        },
        {
          title: "दायित्वको सीमा",
          paragraphs: [
            "कानुनले अनुमति दिएसम्म, साइट प्रयोग, प्रकाशित जानकारीमा निर्भरता वा सेवा अस्थायी अनुपलब्धताबाट हुने क्षतिप्रति इको माञ्च जिम्मेवार हुँदैन।",
          ],
        },
        {
          title: "सच्याइ",
          paragraphs: [
            `सच्याइ अनुरोध ${SITE_CONFIG.tipsEmail} मा पठाउनुहोस्। विश्वसनीय रिपोर्ट जाँच गरी आवश्यक परे अद्यावधिक गरिन्छ।`,
          ],
        },
      ];

  return (
    <LegalDocPage
      isEnglish={isEnglish}
      langQ={langQ}
      breadcrumb={isEnglish ? "Disclaimer" : "अस्वीकरण"}
      title={isEnglish ? "Disclaimer" : "अस्वीकरण"}
      intro={
        isEnglish
          ? "Limits of liability and how to read our news and utility data."
          : "दायित्वको सीमा तथा समाचार/दररेट कसरी बुझ्ने।"
      }
      sections={sections}
      updatedLabel={isEnglish ? "Updated: 30 November 2026" : "अद्यावधिक: ३० नोभेम्बर २०२६"}
    />
  );
}
