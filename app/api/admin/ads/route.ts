import { NextRequest } from "next/server";
import { prisma } from "@/lib/prisma";
import { Role, AdSlot } from "@prisma/client";
import { apiSuccess, apiError, handleServerError } from "@/lib/api-response";
import { requirePermission } from "@/lib/admin-auth";
import { invalidatePublicAds } from "@/lib/cache-invalidation";
import { sanitizeAdScriptCode } from "@/lib/sanitize-html";
import { defaultSurfacesForSlot } from "@/lib/ad-surfaces";

function isSafeAdTargetUrl(url: string | null | undefined): boolean {
  if (!url?.trim()) return true;
  try {
    const parsed = new URL(url.trim());
    return parsed.protocol === "https:" || parsed.protocol === "http:";
  } catch {
    return url.trim().startsWith("/") && !url.trim().startsWith("//");
  }
}

function parseSurfaceFlag(value: unknown, fallback: boolean): boolean {
  if (typeof value === "boolean") return value;
  return fallback;
}

function isAdSlot(value: unknown): value is AdSlot {
  return typeof value === "string" && Object.values(AdSlot).some((slot) => slot === value);
}

export async function GET(request: NextRequest) {
  try {
    const auth = await requirePermission("ads.read");
    if (auth.error) return auth.error;

    const { searchParams } = new URL(request.url);
    const page = Math.max(1, parseInt(searchParams.get("page") || "1", 10) || 1);
    const limit = Math.min(100, Math.max(1, parseInt(searchParams.get("limit") || "50", 10) || 50));
    const skip = (page - 1) * limit;

    const [ads, total] = await Promise.all([
      prisma.ad.findMany({
        select: {
          id: true,
          title: true,
          slot: true,
          imageUrl: true,
          targetUrl: true,
          scriptCode: true,
          isActive: true,
          sortOrder: true,
          showAfterArticle: true,
          durationSeconds: true,
          showOnHome: true,
          showOnArticle: true,
          showOnCategory: true,
          clicks: true,
          impressions: true,
          createdAt: true,
          updatedAt: true,
        },
        orderBy: [{ sortOrder: "asc" }, { createdAt: "desc" }],
        skip,
        take: limit,
      }),
      prisma.ad.count(),
    ]);

    return apiSuccess(
      { items: ads, page, limit, total, totalPages: Math.ceil(total / limit) },
      "Ads retrieved successfully"
    );
  } catch (error) {
    return handleServerError(error, "Failed to retrieve ads");
  }
}

export async function POST(request: NextRequest) {
  try {
    const auth = await requirePermission("ads.create");
    if (auth.error) return auth.error;

    const {
      title,
      slot,
      imageUrl,
      targetUrl,
      scriptCode,
      isActive,
      sortOrder,
      showAfterArticle,
      durationSeconds,
      showOnHome,
      showOnArticle,
      showOnCategory,
    } = await request.json();

    const cleanTitle = typeof title === "string" ? title.trim() : "";
    if (!cleanTitle) return apiError("Enter an ad title before saving", 400);

    if (!isAdSlot(slot)) {
      return apiError(
        slot === "MAIN_TOP"
          ? "The Main top placement is not loaded by the running server. Restart the dev server, then try again."
          : "Choose a valid ad placement before saving",
        400
      );
    }

    const trimmedTarget = targetUrl ? String(targetUrl).trim() : null;
    if (trimmedTarget && !isSafeAdTargetUrl(trimmedTarget)) {
      return apiError("Invalid ad target URL", 400);
    }

    const defaults = defaultSurfacesForSlot(slot);

    const ad = await prisma.ad.create({
      data: {
        title: cleanTitle,
        slot,
        imageUrl: imageUrl ? imageUrl.trim() : null,
        targetUrl: trimmedTarget,
        scriptCode: scriptCode ? sanitizeAdScriptCode(scriptCode) || null : null,
        isActive: Boolean(isActive ?? true),
        sortOrder: typeof sortOrder === "number" && Number.isFinite(sortOrder) ? Math.trunc(sortOrder) : 0,
        showAfterArticle:
          typeof showAfterArticle === "number" && Number.isFinite(showAfterArticle)
            ? Math.max(1, Math.trunc(showAfterArticle))
            : 1,
        durationSeconds:
          typeof durationSeconds === "number" && Number.isFinite(durationSeconds)
            ? Math.min(10, Math.max(2, Math.trunc(durationSeconds)))
            : 4,
        showOnHome: parseSurfaceFlag(showOnHome, defaults.showOnHome),
        showOnArticle: parseSurfaceFlag(showOnArticle, defaults.showOnArticle),
        showOnCategory: parseSurfaceFlag(showOnCategory, defaults.showOnCategory),
      },
    });

    invalidatePublicAds();

    return apiSuccess(ad, "Ad slot created successfully", 201);
  } catch (error) {
    return handleServerError(error, "Failed to create ad slot");
  }
}
