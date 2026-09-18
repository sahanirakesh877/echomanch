/**
 * Sample homeDisplay mix per category for testing shared spotlight + list overflow.
 *
 * Per category (published, newest first):
 * - index 0–1 → TITLE_ONLY
 * - index 2–3 → TITLE_MEDIA (with excerpt if missing)
 * - index 4+  → TITLE_ONLY (auto-list after the expanded cap of 4)
 *
 * Home spotlight: up to 4 articles — 2 TITLE_ONLY + 2 TITLE_MEDIA from different categories.
 *
 * Run: npx tsx prisma/seed-category-display.ts
 */
import { PrismaClient, ArticleStatus, HomeDisplayMode } from "@prisma/client";

const prisma = new PrismaClient();

async function main() {
  const categories = await prisma.category.findMany({
    where: { isActive: true },
    orderBy: { name: "asc" },
    select: { id: true, slug: true, name: true, nameNp: true },
  });

  if (categories.length === 0) {
    console.log("No active categories found.");
    return;
  }

  await prisma.article.updateMany({
    where: { showOnHome: true },
    data: { showOnHome: false, homeOrder: null },
  });

  type HomePick = { id: string; label: string; mode: HomeDisplayMode };
  const homePicks: HomePick[] = [];

  for (const cat of categories) {
    const articles = await prisma.article.findMany({
      where: { categoryId: cat.id, status: ArticleStatus.PUBLISHED },
      orderBy: [{ publishedAt: "desc" }, { createdAt: "desc" }],
      select: {
        id: true,
        title: true,
        titleNp: true,
        excerpt: true,
        excerptNp: true,
      },
    });

    console.log(
      `\n[${cat.slug}] ${cat.nameNp || cat.name} — ${articles.length} published`
    );

    if (articles.length === 0) {
      console.log("  (skip — no published articles)");
      continue;
    }

    for (let i = 0; i < articles.length; i++) {
      const article = articles[i];
      const withMedia = i === 2 || i === 3;
      const homeDisplay = withMedia
        ? HomeDisplayMode.TITLE_MEDIA
        : HomeDisplayMode.TITLE_ONLY;

      await prisma.article.update({
        where: { id: article.id },
        data: {
          homeDisplay,
          showOnHome: false,
          homeOrder: null,
          ...(withMedia && !article.excerpt?.trim()
            ? {
                excerpt: "Sample excerpt for title + image + excerpt layout.",
                excerptNp: "शीर्षक + तस्बिर + अंश लेआउटका लागि नमूना अंश।",
              }
            : {}),
        },
      });

      const label = withMedia ? "TITLE_MEDIA" : "TITLE_ONLY";
      console.log(
        `  ✓ ${label} → ${(article.titleNp || article.title).slice(0, 70)}`
      );

      // Collect candidates for home: prefer one TITLE_ONLY + one TITLE_MEDIA per category early on
      if (homePicks.length < 4) {
        const wantMedia = homePicks.filter((h) => h.mode === HomeDisplayMode.TITLE_MEDIA).length < 2;
        const wantTitle = homePicks.filter((h) => h.mode === HomeDisplayMode.TITLE_ONLY).length < 2;
        if (withMedia && wantMedia) {
          homePicks.push({
            id: article.id,
            label: article.titleNp || article.title,
            mode: HomeDisplayMode.TITLE_MEDIA,
          });
        } else if (!withMedia && i === 0 && wantTitle) {
          homePicks.push({
            id: article.id,
            label: article.titleNp || article.title,
            mode: HomeDisplayMode.TITLE_ONLY,
          });
        }
      }
    }
  }

  // Fill remaining home slots from any TITLE_ONLY / TITLE_MEDIA if short
  if (homePicks.length < 4) {
    const need = 4 - homePicks.length;
    const taken = new Set(homePicks.map((h) => h.id));
    const extras = await prisma.article.findMany({
      where: {
        status: ArticleStatus.PUBLISHED,
        id: { notIn: [...taken] },
      },
      orderBy: { publishedAt: "desc" },
      take: need,
      select: { id: true, title: true, titleNp: true, homeDisplay: true },
    });
    for (const a of extras) {
      homePicks.push({
        id: a.id,
        label: a.titleNp || a.title,
        mode: a.homeDisplay,
      });
    }
  }

  // Order: title-only first, then media (matches common demo)
  homePicks.sort((a, b) => {
    if (a.mode === b.mode) return 0;
    return a.mode === HomeDisplayMode.TITLE_ONLY ? -1 : 1;
  });

  console.log("\n--- Home spotlight ---");
  for (let i = 0; i < Math.min(4, homePicks.length); i++) {
    const pick = homePicks[i];
    await prisma.article.update({
      where: { id: pick.id },
      data: {
        showOnHome: true,
        homeOrder: i + 1,
        homeDisplay: pick.mode,
      },
    });
    console.log(`  ✓ home#${i + 1} ${pick.mode} → ${pick.label.slice(0, 70)}`);
  }

  console.log(
    `\nDone. Category pages: first 4 expanded (0–1 title-only, 2–3 media); 5+ list.`
  );
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
