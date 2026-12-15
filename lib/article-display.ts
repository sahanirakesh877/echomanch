/**
 * Max large spotlight-style stories (title-only or title+image+excerpt)
 * before overflow automatically uses the compact list.
 */
export const MAX_EXPANDED_STORIES = 4;
/** Number of newest published articles in the homepage spotlight. */
export const HOME_SPOTLIGHT_ARTICLE_LIMIT = 6;

/**
 * Split a feed into expanded (spotlight) items and compact list overflow.
 * First `limit` stories keep their configured layout; the rest always list.
 */
export function splitExpandedAndList<T>(
  articles: T[],
  limit: number = MAX_EXPANDED_STORIES
): { expanded: T[]; list: T[] } {
  const cap = Math.max(0, limit);
  return {
    expanded: articles.slice(0, cap),
    list: articles.slice(cap),
  };
}
