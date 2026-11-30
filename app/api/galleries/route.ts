import { NextRequest } from "next/server";
import { prisma } from "@/lib/prisma";
import { apiSuccess, apiError, handleServerError } from "@/lib/api-response";
import { GALLERIES_PAGE_SIZE } from "@/lib/public-cache";

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const slug = searchParams.get("slug");

    if (slug) {
      const gallery = await prisma.gallery.findFirst({
        where: { slug, isPublished: true },
        select: {
          id: true,
          title: true,
          titleNp: true,
          slug: true,
          description: true,
          coverUrl: true,
          createdAt: true,
          items: {
            orderBy: { order: "asc" },
            select: {
              id: true,
              caption: true,
              order: true,
              media: {
                select: {
                  id: true,
                  url: true,
                  altText: true,
                  caption: true,
                  width: true,
                  height: true,
                },
              },
            },
          },
        },
      });

      if (!gallery) {
        return apiError("Gallery not found", 404);
      }

      const res = apiSuccess(gallery);
      res.headers.set("Cache-Control", "public, s-maxage=120, stale-while-revalidate=300");
      return res;
    }

    const page = Math.max(1, parseInt(searchParams.get("page") || "1", 10) || 1);
    const limit = Math.min(
      48,
      Math.max(1, parseInt(searchParams.get("limit") || String(GALLERIES_PAGE_SIZE), 10) || GALLERIES_PAGE_SIZE)
    );
    const skip = (page - 1) * limit;
    const where = { isPublished: true };

    const [galleries, total] = await Promise.all([
      prisma.gallery.findMany({
        where,
        orderBy: { createdAt: "desc" },
        skip,
        take: limit,
        select: {
          id: true,
          title: true,
          titleNp: true,
          slug: true,
          description: true,
          coverUrl: true,
          createdAt: true,
          _count: { select: { items: true } },
        },
      }),
      prisma.gallery.count({ where }),
    ]);

    const payload = {
      items: galleries.map((g) => ({
        id: g.id,
        title: g.title,
        titleNp: g.titleNp,
        slug: g.slug,
        description: g.description,
        coverUrl: g.coverUrl,
        createdAt: g.createdAt,
        itemCount: g._count.items,
      })),
      page,
      limit,
      total,
      totalPages: Math.max(1, Math.ceil(total / limit)),
    };

    const res = apiSuccess(payload);
    res.headers.set("Cache-Control", "public, s-maxage=60, stale-while-revalidate=300");
    return res;
  } catch (error) {
    return handleServerError(error, "Failed to fetch galleries");
  }
}
