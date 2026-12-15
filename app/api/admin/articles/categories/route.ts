import { prisma } from "@/lib/prisma";
import { apiSuccess, handleServerError } from "@/lib/api-response";
import { requirePermission } from "@/lib/admin-auth";

export async function GET() {
  try {
    const auth = await requirePermission("articles.read");
    if (auth.error) return auth.error;

    const categories = await prisma.category.findMany({
      select: {
        id: true,
        name: true,
        nameNp: true,
        slug: true,
        _count: { select: { articles: true } },
      },
      orderBy: [{ order: "asc" }, { createdAt: "desc" }],
    });

    return apiSuccess(categories, "Article categories retrieved successfully");
  } catch (error) {
    return handleServerError(error, "Failed to retrieve article categories");
  }
}
