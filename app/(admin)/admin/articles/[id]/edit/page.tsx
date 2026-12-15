"use client";

import { use } from "react";
import { useQuery } from "@tanstack/react-query";
import { ArticleForm } from "@/components/admin/ArticleForm";
import { adminPageContainer } from "@/constants/admin-layout";

type EditArticlePageProps = {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ categoryId?: string; auRegion?: string }>;
};

export default function EditArticlePage({ params, searchParams }: EditArticlePageProps) {
  const { id } = use(params);
  const query = use(searchParams);
  const returnParams = new URLSearchParams();
  if (query.categoryId) returnParams.set("categoryId", query.categoryId);
  if (query.auRegion) returnParams.set("auRegion", query.auRegion);
  const returnQuery = returnParams.toString();
  const returnHref = `/admin/articles${returnQuery ? `?${returnQuery}` : ""}`;

  const { data: article, isLoading, isError } = useQuery({
    queryKey: ["admin-article", id],
    queryFn: async () => {
      const res = await fetch(`/api/admin/articles/${id}`);
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Failed to fetch article");
      return json.data;
    },
  });

  if (isLoading) {
    return (
      <div className={adminPageContainer}>
        <p className="py-12 text-center text-xs text-muted-foreground">Loading article…</p>
      </div>
    );
  }

  if (isError || !article) {
    return (
      <div className={adminPageContainer}>
        <p className="py-12 text-center text-xs text-destructive">
          Article not found or failed to load.
        </p>
      </div>
    );
  }

  return <ArticleForm initialData={article} returnHref={returnHref} />;
}
