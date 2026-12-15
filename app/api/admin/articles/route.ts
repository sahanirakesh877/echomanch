import { NextRequest } from "next/server";
import { ArticleStatus, ArticleType, AuRegion, LanguageEdition, Prisma, Role } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { apiSuccess, apiError, handleServerError } from "@/lib/api-response";
import { requirePermission } from "@/lib/admin-auth";
import { validateArticleCreate } from "@/lib/validations/article";
import { sanitizeArticleHtml } from "@/lib/sanitize-html";
import {
  assertArticleStatusPermission,
  assertBreakingPermission,
  assertFeaturedPermission,
} from "@/lib/article-permissions";
import { writeAuditLog } from "@/lib/audit-log";
import { invalidatePublicArticles } from "@/lib/cache-invalidation";
import {
  prependHomeSpotlight,
  prependLeadStory,
} from "@/lib/article-home-placement";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  try {
    const auth = await requirePermission("articles.read");
    if (auth.error) return auth.error;

    const { searchParams } = new URL(request.url);
    const search = searchParams.get("search") || "";
    const status = searchParams.get("status") as ArticleStatus | null;
    const type = searchParams.get("type") as ArticleType | null;
    const categoryId = searchParams.get("categoryId") || "";
    const tagId = searchParams.get("tagId") || "";
    const province = searchParams.get("province") || "";
    const district = searchParams.get("district") || "";
    const auRegion = searchParams.get("auRegion") || "";
    const languageEdition = searchParams.get("languageEdition") || "";
    const page = Math.max(1, parseInt(searchParams.get("page") || "1", 10) || 1);
    const limit = Math.min(100, Math.max(1, parseInt(searchParams.get("limit") || "10", 10) || 10));

    const where: Prisma.ArticleWhereInput = {};

    if (auth.session!.user.role === Role.AUTHOR) {
      where.authorId = auth.session!.user.id;
    }

    if (search) {
      where.OR = [
        { title: { contains: search, mode: "insensitive" } },
        { titleNp: { contains: search, mode: "insensitive" } },
        { excerpt: { contains: search, mode: "insensitive" } },
        { excerptNp: { contains: search, mode: "insensitive" } },
        { district: { contains: search, mode: "insensitive" } },
        { tags: { some: { name: { contains: search, mode: "insensitive" } } } },
      ];
    }

    if (status && Object.values(ArticleStatus).includes(status)) {
      where.status = status;
    }

    if (type && Object.values(ArticleType).includes(type)) {
      where.type = type;
    }

    if (categoryId) {
      where.categoryId = categoryId;
    }

    if (tagId) {
      where.tags = { some: { id: tagId } };
    }

    if (province) {
      const provinceNum = Number(province);
      if (!Number.isNaN(provinceNum)) {
        where.province = provinceNum;
      }
    }

    if (district.trim()) {
      where.district = { contains: district.trim(), mode: "insensitive" };
    }

    if (auRegion && Object.values(AuRegion).includes(auRegion as AuRegion)) {
      where.auRegion = auRegion as AuRegion;
    }

    if (
      languageEdition &&
      Object.values(LanguageEdition).includes(languageEdition as LanguageEdition)
    ) {
      where.languageEdition = languageEdition as LanguageEdition;
    }

    const listSelect = {
      id: true,
      title: true,
      titleNp: true,
      slug: true,
      coverImage: true,
      status: true,
      type: true,
      languageEdition: true,
      isFeatured: true,
      isBreaking: true,
      showOnHome: true,
      showInHomeSpotlight: true,
      homeDisplay: true,
      views: true,
      publishedAt: true,
      province: true,
      district: true,
      auRegion: true,
      createdAt: true,
      author: {
        select: {
          id: true,
          name: true,
          email: true,
        },
      },
      category: {
        select: {
          id: true,
          name: true,
          nameNp: true,
          slug: true,
        },
      },
    } satisfies Prisma.ArticleSelect;

    const wantSummary = searchParams.get("summary") === "1";

    const total = await prisma.article.count({ where });
    const articles = await prisma.article.findMany({
      where,
      select: listSelect,
      orderBy: { createdAt: "desc" },
      skip: (page - 1) * limit,
      take: limit,
    });

    let summary = {
      total,
      published: 0,
      draft: 0,
      pending: 0,
      archived: 0,
      breaking: 0,
      views: 0,
    };

    if (wantSummary) {
      // Status cards stay stable while browsing; exclude status from summary counts.
      const { status: _statusFilter, ...summaryRest } = where;
      void _statusFilter;
      const summaryWhere: Prisma.ArticleWhereInput = summaryRest;

      const [statusGroups, viewsAggregate, breakingCount, summaryTotal] = await Promise.all([
        prisma.article.groupBy({
          by: ["status"],
          where: summaryWhere,
          _count: { _all: true },
        }),
        prisma.article.aggregate({
          where: summaryWhere,
          _sum: { views: true },
        }),
        prisma.article.count({ where: { ...summaryWhere, isBreaking: true } }),
        prisma.article.count({ where: summaryWhere }),
      ]);

      const statusCount = (value: ArticleStatus) =>
        statusGroups.find((group) => group.status === value)?._count._all ?? 0;

      summary = {
        total: summaryTotal,
        published: statusCount(ArticleStatus.PUBLISHED),
        draft: statusCount(ArticleStatus.DRAFT),
        pending: statusCount(ArticleStatus.PENDING),
        archived: statusCount(ArticleStatus.ARCHIVED),
        breaking: breakingCount,
        views: viewsAggregate._sum.views ?? 0,
      };
    }

    return apiSuccess(
      {
        articles,
        summary,
        pagination: {
          total,
          page,
          limit,
          totalPages: Math.max(1, Math.ceil(total / limit) || 1),
        },
      },
      "Articles fetched successfully"
    );
  } catch (error) {
    return handleServerError(error, "Failed to fetch articles");
  }
}

export async function POST(request: NextRequest) {
  try {
    const auth = await requirePermission("articles.create");
    if (auth.error) return auth.error;

    const body = await request.json();
    const validation = validateArticleCreate(body);
    if (!validation.ok) {
      return apiError(validation.error, 400);
    }

    const data = validation.data;
    const role = auth.session!.user.role;

    const statusDenied = await assertArticleStatusPermission(role, data.status ?? ArticleStatus.DRAFT);
    if (statusDenied) return statusDenied;
    const breakingDenied = await assertBreakingPermission(role, Boolean(data.isBreaking));
    if (breakingDenied) return breakingDenied;
    const featuredDenied = await assertFeaturedPermission(role, Boolean(data.isFeatured));
    if (featuredDenied) return featuredDenied;

    const existingSlug = await prisma.article.findUnique({
      where: { slug: data.slug! },
    });

    if (existingSlug) {
      return apiError("An article with this slug already exists", 400);
    }

    if (data.tagIds?.length) {
      const tagCount = await prisma.tag.count({
        where: { id: { in: data.tagIds } },
      });
      if (tagCount !== data.tagIds.length) {
        return apiError("One or more tags are invalid", 400);
      }
    }

    const articleStatus = data.status ?? ArticleStatus.DRAFT;
    const publishedAt = articleStatus === ArticleStatus.PUBLISHED ? new Date() : null;

    let homeOrder: number | null = null;
    if (data.showOnHome) {
      homeOrder = await prependHomeSpotlight();
    }

    let featuredOrder: number | null = null;
    if (data.isFeatured) {
      featuredOrder = await prependLeadStory();
    }

    const article = await prisma.article.create({
      data: {
        title: data.title!,
        titleNp: data.titleNp ?? null,
        slug: data.slug!,
        content: sanitizeArticleHtml(data.content!),
        contentNp: data.contentNp ? sanitizeArticleHtml(data.contentNp) : null,
        excerpt: data.excerpt ?? null,
        excerptNp: data.excerptNp ?? null,
        coverImage: data.coverImage ?? null,
        caption: data.caption ?? null,
        status: articleStatus,
        type:
          Boolean(data.isBreaking) || data.type === ArticleType.BREAKING
            ? ArticleType.BREAKING
            : data.type!,
        languageEdition: data.languageEdition!,
        isFeatured: Boolean(data.isFeatured),
        featuredOrder,
        isBreaking: Boolean(data.isBreaking) || data.type === ArticleType.BREAKING,
        showOnHome: Boolean(data.showOnHome),
        showInHomeSpotlight: data.showInHomeSpotlight ?? true,
        showAds: data.showAds !== false,
        homeDisplay: data.homeDisplay ?? "TITLE_ONLY",
        homeOrder,
        categoryId: data.categoryId!,
        authorId: auth.session!.user.id,
        metaTitle: data.metaTitle ?? null,
        metaTitleNp: data.metaTitleNp ?? null,
        metaDescription: data.metaDescription ?? null,
        metaDescriptionNp: data.metaDescriptionNp ?? null,
        keywords: data.keywords ?? null,
        keywordsNp: data.keywordsNp ?? null,
        ogImage: data.ogImage ?? null,
        province: data.province ?? null,
        district: data.district ?? null,
        auRegion: data.auRegion ?? null,
        publishedAt,
        ...(data.tagIds?.length
          ? { tags: { connect: data.tagIds.map((id) => ({ id })) } }
          : {}),
      },
      include: {
        tags: { select: { id: true, name: true, slug: true } },
      },
    });

    await writeAuditLog({
      userId: auth.session!.user.id,
      action: "CREATE",
      entity: "Article",
      entityId: article.id,
      details: `${article.status}: ${article.title}`,
    });

    if (article.status === ArticleStatus.PUBLISHED) {
      invalidatePublicArticles();
    }

    return apiSuccess(article, "Article created successfully", 201);
  } catch (error) {
    return handleServerError(error, "Failed to create article");
  }
}
