import { revalidatePath, revalidateTag } from "next/cache";
import { CACHE_TAGS } from "@/lib/public-cache";

const CACHE_PROFILE = "max";

export function invalidatePublicCategories() {
  revalidateTag(CACHE_TAGS.categories, CACHE_PROFILE);
}

export function invalidatePublicTags() {
  revalidateTag(CACHE_TAGS.tags, CACHE_PROFILE);
}

export function invalidatePublicAds() {
  revalidateTag(CACHE_TAGS.ads, CACHE_PROFILE);
}

export function invalidatePublicBreaking() {
  revalidateTag(CACHE_TAGS.breaking, CACHE_PROFILE);
}

export function invalidatePublicHome() {
  revalidateTag(CACHE_TAGS.home, CACHE_PROFILE);
  revalidateTag(CACHE_TAGS.articles, CACHE_PROFILE);
}

/** Call after article publish / update / delete that affects public pages. */
export function invalidatePublicArticles() {
  invalidatePublicHome();
  invalidatePublicBreaking();
  // Page ISR (`export const revalidate = 60`) otherwise keeps stale HTML
  // even after tag bust — home + category archives stay old for a minute.
  revalidatePath("/");
  revalidatePath("/category", "layout");
  revalidatePath("/article", "layout");
  revalidatePath("/search", "layout");
}

/** Galleries, reels/videos, and e-paper — bust home + galleries caches. */
export function invalidatePublicMedia() {
  invalidatePublicHome();
  revalidateTag(CACHE_TAGS.galleries, CACHE_PROFILE);
}
