import { ArticleForm } from "@/components/admin/ArticleForm";

type NewArticlePageProps = {
  searchParams: Promise<{ categoryId?: string; auRegion?: string }>;
};

export default async function NewArticlePage({ searchParams }: NewArticlePageProps) {
  const params = await searchParams;
  const returnParams = new URLSearchParams();
  if (params.categoryId) returnParams.set("categoryId", params.categoryId);
  if (params.auRegion) returnParams.set("auRegion", params.auRegion);
  const returnQuery = returnParams.toString();
  const returnHref = `/admin/articles${returnQuery ? `?${returnQuery}` : ""}`;

  return (
    <ArticleForm
      defaultCategoryId={params.categoryId}
      defaultAuRegion={params.auRegion}
      returnHref={returnHref}
    />
  );
}
