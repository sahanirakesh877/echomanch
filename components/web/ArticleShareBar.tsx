"use client";

import { useEffect, useState } from "react";
import { Check, Link2, Share2 } from "lucide-react";
import {
  FacebookIcon,
  InstagramIcon,
  MessengerIcon,
  TwitterIcon,
  WhatsAppIcon,
} from "@/components/portal/SocialIcons";
import { PORTAL } from "@/constants/portal";

type ArticleShareBarProps = {
  title: string;
  shareUrl: string;
  isEnglish?: boolean;
};

const ICON_SIZE = 18;
const btnClass =
  "inline-flex h-[26px] w-[26px] items-center justify-center rounded-full border transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2";

export function ArticleShareBar({
  title,
  shareUrl,
  isEnglish = false,
}: ArticleShareBarProps) {
  const [copied, setCopied] = useState(false);
  const [hint, setHint] = useState<string | null>(null);
  const [canNativeShare, setCanNativeShare] = useState(false);

  useEffect(() => {
    setCanNativeShare(
      typeof navigator !== "undefined" && typeof navigator.share === "function"
    );
  }, []);

  const showHint = (message: string) => {
    setHint(message);
    window.setTimeout(() => setHint(null), 2000);
  };

  const copyLink = async (successMessage: string) => {
    try {
      await navigator.clipboard.writeText(shareUrl);
      setCopied(true);
      showHint(successMessage);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      showHint(isEnglish ? "Could not copy" : "कपी असफल");
    }
  };

  const handleNativeShare = async () => {
    try {
      await navigator.share({ title, url: shareUrl, text: title });
    } catch (err) {
      if (err instanceof DOMException && err.name === "AbortError") return;
      await copyLink(isEnglish ? "Link copied" : "लिङ्क कपी भयो");
    }
  };

  const encodedUrl = encodeURIComponent(shareUrl);
  const encodedTitle = encodeURIComponent(title);

  return (
    <div className="flex flex-wrap items-center gap-1.5">
      <span className="mr-0.5 text-[11px] font-semibold leading-none text-gray-500">
        {isEnglish ? "Share" : "सेयर"}
      </span>

      <div
        className="flex flex-wrap items-center gap-1.5"
        role="group"
        aria-label={isEnglish ? "Share article" : "समाचार सेयर गर्नुहोस्"}
      >
        {canNativeShare ? (
          <button
            type="button"
            onClick={handleNativeShare}
            className={`${btnClass} border-blue-100 bg-blue-50 text-[#0C4EA0] hover:bg-blue-100`}
            title={isEnglish ? "Share" : "सेयर"}
            aria-label={isEnglish ? "Share" : "सेयर"}
          >
            <Share2 size={ICON_SIZE} strokeWidth={2} />
          </button>
        ) : null}

        <a
          href={`https://www.facebook.com/sharer/sharer.php?u=${encodedUrl}`}
          target="_blank"
          rel="noreferrer"
          className={`${btnClass} border-blue-100 bg-blue-50 text-[#1877F2] hover:bg-blue-100`}
          title="Facebook"
          aria-label="Facebook"
        >
          <FacebookIcon size={ICON_SIZE} />
        </a>

        <a
          href={`https://twitter.com/intent/tweet?text=${encodedTitle}&url=${encodedUrl}`}
          target="_blank"
          rel="noreferrer"
          className={`${btnClass} border-gray-200 bg-gray-100 text-black hover:bg-gray-200`}
          title="X"
          aria-label="X"
        >
          <TwitterIcon size={ICON_SIZE} />
        </a>

        <a
          href={`https://api.whatsapp.com/send?text=${encodeURIComponent(`${title} ${shareUrl}`)}`}
          target="_blank"
          rel="noreferrer"
          className={`${btnClass} border-green-100 bg-green-50 text-[#18A94A] hover:bg-green-100`}
          title="WhatsApp"
          aria-label="WhatsApp"
        >
          <WhatsAppIcon size={ICON_SIZE} />
        </a>

        <button
          type="button"
          onClick={() => copyLink(isEnglish ? "Link copied for Messenger" : "मेसेन्जरका लागि लिङ्क कपी भयो")}
          className={`${btnClass} border-sky-100 bg-sky-50 text-[#0084FF] hover:bg-sky-100`}
          title={isEnglish ? "Copy link to share in Messenger" : "मेसेन्जरमा सेयर गर्न लिङ्क कपी गर्नुहोस्"}
          aria-label={isEnglish ? "Copy link to share in Messenger" : "मेसेन्जरमा सेयर गर्न लिङ्क कपी गर्नुहोस्"}
        >
          <MessengerIcon size={ICON_SIZE} />
        </button>

        <button
          type="button"
          onClick={() =>
            copyLink(
              isEnglish
                ? "Link copied for Instagram"
                : "इन्स्टाग्रामका लागि लिङ्क कपी भयो"
            )
          }
          className={`${btnClass} border-pink-100 bg-pink-50 text-[#C13584] hover:bg-pink-100`}
          title={
            isEnglish ? "Copy link for Instagram" : "इन्स्टाग्रामका लागि लिङ्क कपी"
          }
          aria-label={
            isEnglish ? "Copy link for Instagram" : "इन्स्टाग्रामका लागि लिङ्क कपी"
          }
        >
          <InstagramIcon size={ICON_SIZE} />
        </button>

        <button
          type="button"
          onClick={() => copyLink(isEnglish ? "Link copied" : "लिङ्क कपी भयो")}
          className={`${btnClass} ${copied ? "border-blue-100 bg-blue-50 text-[#0C4EA0]" : "border-gray-200 bg-gray-100 text-gray-600 hover:bg-gray-200"}`}
          title={
            copied
              ? isEnglish
                ? "Copied"
                : "कपी भयो"
              : isEnglish
                ? "Copy link"
                : "लिङ्क कपी"
          }
          aria-label={isEnglish ? "Copy link" : "लिङ्क कपी"}
        >
          {copied ? (
            <Check size={ICON_SIZE} strokeWidth={2} />
          ) : (
            <Link2 size={ICON_SIZE} strokeWidth={2} />
          )}
        </button>

      </div>

      {hint ? (
        <span
          className="text-[11px] leading-none"
          style={{ color: PORTAL.brand }}
          aria-live="polite"
        >
          {hint}
        </span>
      ) : null}
    </div>
  );
}
