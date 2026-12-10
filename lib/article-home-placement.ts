import { prisma } from "@/lib/prisma";

/**
 * Newest pin should be first on the homepage.
 * Old stories kept showOnHome / isFeatured but were appended (max+1),
 * so they stayed in the top slots forever.
 */
export async function prependHomeSpotlight(): Promise<number> {
  await prisma.article.updateMany({
    where: { showOnHome: true, homeOrder: { not: null } },
    data: { homeOrder: { increment: 1 } },
  });
  return 1;
}

export async function prependLeadStory(): Promise<number> {
  await prisma.article.updateMany({
    where: { isFeatured: true, featuredOrder: { not: null } },
    data: { featuredOrder: { increment: 1 } },
  });
  return 1;
}
