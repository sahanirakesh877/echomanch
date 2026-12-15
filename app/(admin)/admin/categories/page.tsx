"use client";

import { useState } from "react";
import Link from "next/link";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { Plus, Pencil, Trash2, X, Search, FileText, Loader2 } from "lucide-react";
import { AdminPageShell } from "@/components/admin/AdminPageShell";
import { AdminStatsStrip } from "@/components/admin/content";
import {
  adminBadgeMuted,
  adminBadgeSuccess,
  adminBtnPrimary,
  adminBtnSecondary,
  adminInput,
  adminPanel,
  adminTable,
  adminTableCell,
  adminTableHead,
  adminTableHeadCell,
  adminTableRow,
  adminToolbarRow,
  adminToolbarSearch,
} from "@/constants/admin-layout";

interface CategoryItem {
  id: string;
  name: string;
  nameNp: string | null;
  slug: string;
  description: string | null;
  descriptionNp: string | null;
  order: number;
  isActive: boolean;
  showInNavbar: boolean;
  createdAt: string;
  _count?: {
    articles: number;
  };
}

const CATEGORIES_QUERY_KEY = ["admin-categories"] as const;

export default function AdminCategoriesPage() {
  const queryClient = useQueryClient();
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingCategory, setEditingCategory] = useState<CategoryItem | null>(null);
  const [search, setSearch] = useState("");
  const [manualRefreshing, setManualRefreshing] = useState(false);

  const [name, setName] = useState("");
  const [nameNp, setNameNp] = useState("");
  const [slug, setSlug] = useState("");
  const [description, setDescription] = useState("");
  const [descriptionNp, setDescriptionNp] = useState("");
  const [order, setOrder] = useState(1);
  const [isActive, setIsActive] = useState(true);
  const [showInNavbar, setShowInNavbar] = useState(true);
  /** When false (new category), slug keeps following English name until user edits slug. */
  const [slugManual, setSlugManual] = useState(false);

  const { data: categories = [], isLoading, isError, refetch } = useQuery<CategoryItem[]>({
    queryKey: CATEGORIES_QUERY_KEY,
    queryFn: async () => {
      const res = await fetch("/api/admin/categories");
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Failed to fetch categories");
      return json.data;
    },
    // Keep previous rows visible while refetching — avoids table flicker.
    placeholderData: (prev) => prev,
  });

  const patchCategoryCache = (
    id: string,
    patch: Partial<CategoryItem> | ((cat: CategoryItem) => CategoryItem)
  ) => {
    queryClient.setQueryData<CategoryItem[]>(CATEGORIES_QUERY_KEY, (prev) => {
      if (!prev) return prev;
      return prev.map((cat) => {
        if (cat.id !== id) return cat;
        return typeof patch === "function" ? patch(cat) : { ...cat, ...patch };
      });
    });
  };

  const createMutation = useMutation({
    mutationFn: async (payload: {
      name: string;
      nameNp?: string;
      slug: string;
      description?: string;
      descriptionNp?: string;
      order: number;
      isActive: boolean;
      showInNavbar: boolean;
    }) => {
      const res = await fetch("/api/admin/categories", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Failed to create category");
      return json.data as CategoryItem;
    },
    onSuccess: (created) => {
      toast.success("Category created");
      queryClient.setQueryData<CategoryItem[]>(CATEGORIES_QUERY_KEY, (prev) =>
        prev ? [...prev, created].sort((a, b) => a.order - b.order) : [created]
      );
      // Force-close: isPending can still be true inside onSuccess.
      closeModal(true);
    },
    onError: (err: Error) => toast.error(err.message),
  });

  const updateMutation = useMutation({
    mutationFn: async ({ id, payload }: { id: string; payload: Partial<CategoryItem> }) => {
      const res = await fetch(`/api/admin/categories/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Failed to update category");
      return json.data as CategoryItem;
    },
    onSuccess: (updated) => {
      toast.success("Category updated");
      patchCategoryCache(updated.id, (cat) => ({
        ...cat,
        ...updated,
        _count: cat._count,
      }));
      closeModal(true);
    },
    onError: (err: Error) => toast.error(err.message),
  });

  const toggleActiveMutation = useMutation({
    mutationFn: async ({ id, isActive }: { id: string; isActive: boolean }) => {
      const res = await fetch(`/api/admin/categories/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ isActive }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Failed to update category");
      return json.data as CategoryItem;
    },
    onMutate: async ({ id, isActive }) => {
      await queryClient.cancelQueries({ queryKey: CATEGORIES_QUERY_KEY });
      const previous = queryClient.getQueryData<CategoryItem[]>(CATEGORIES_QUERY_KEY);
      patchCategoryCache(id, { isActive });
      return { previous };
    },
    onError: (err: Error, _vars, context) => {
      if (context?.previous) {
        queryClient.setQueryData(CATEGORIES_QUERY_KEY, context.previous);
      }
      toast.error(err.message);
    },
    onSuccess: (_data, vars) => {
      toast.success(vars.isActive ? "Category shown on site" : "Category hidden from site");
    },
  });

  const deleteMutation = useMutation({
    mutationFn: async (id: string) => {
      const res = await fetch(`/api/admin/categories/${id}`, { method: "DELETE" });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Failed to delete category");
      return id;
    },
    onMutate: async (id) => {
      await queryClient.cancelQueries({ queryKey: CATEGORIES_QUERY_KEY });
      const previous = queryClient.getQueryData<CategoryItem[]>(CATEGORIES_QUERY_KEY);
      queryClient.setQueryData<CategoryItem[]>(CATEGORIES_QUERY_KEY, (prev) =>
        prev ? prev.filter((cat) => cat.id !== id) : prev
      );
      return { previous };
    },
    onError: (err: Error, _id, context) => {
      if (context?.previous) {
        queryClient.setQueryData(CATEGORIES_QUERY_KEY, context.previous);
      }
      toast.error(err.message);
    },
    onSuccess: () => toast.success("Category deleted"),
  });

  const handleManualRefresh = async () => {
    setManualRefreshing(true);
    try {
      await refetch();
    } finally {
      setManualRefreshing(false);
    }
  };

  const openCreateModal = () => {
    setEditingCategory(null);
    setName("");
    setNameNp("");
    setSlug("");
    setSlugManual(false);
    setDescription("");
    setDescriptionNp("");
    setOrder((categories.length || 0) + 1);
    setIsActive(true);
    setShowInNavbar(true);
    setIsModalOpen(true);
  };

  const openEditModal = (category: CategoryItem) => {
    setEditingCategory(category);
    setName(category.name);
    setNameNp(category.nameNp || "");
    setSlug(category.slug);
    setSlugManual(true);
    setDescription(category.description || "");
    setDescriptionNp(category.descriptionNp || "");
    setOrder(category.order);
    setIsActive(category.isActive !== false);
    setShowInNavbar(category.showInNavbar !== false);
    setIsModalOpen(true);
  };

  const closeModal = (force = false) => {
    // Block Cancel/X while saving; allow force-close after successful create/update.
    if (!force && (createMutation.isPending || updateMutation.isPending)) return;
    setIsModalOpen(false);
    setEditingCategory(null);
    setSlugManual(false);
  };

  const autoSlug = (text: string) =>
    text
      .toLowerCase()
      .trim()
      .replace(/&/g, " and ")
      .replace(/[^\w\s-]/g, "")
      .replace(/[\s_-]+/g, "-")
      .replace(/^-+|-+$/g, "");

  const handleNameChange = (val: string) => {
    setName(val);
    // New category: keep slug in sync with English name until slug is edited manually.
    if (!editingCategory && !slugManual) {
      setSlug(autoSlug(val));
    }
  };

  const handleSlugChange = (val: string) => {
    setSlugManual(true);
    setSlug(autoSlug(val));
  };

  const isSaving = createMutation.isPending || updateMutation.isPending;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name || !slug) {
      toast.error("Name and slug are required");
      return;
    }

    const payload = {
      name,
      nameNp: nameNp || undefined,
      slug: autoSlug(slug),
      description: description || undefined,
      descriptionNp: descriptionNp || undefined,
      order: Number(order),
      isActive,
      showInNavbar,
    };

    if (editingCategory) {
      updateMutation.mutate({ id: editingCategory.id, payload });
    } else {
      createMutation.mutate(payload);
    }
  };

  const filteredCategories = categories.filter((cat) => {
    if (!search.trim()) return true;
    const term = search.toLowerCase();
    return (
      cat.name.toLowerCase().includes(term) ||
      (cat.nameNp && cat.nameNp.includes(term)) ||
      cat.slug.toLowerCase().includes(term)
    );
  });

  const totalArticles = categories.reduce((sum, cat) => sum + (cat._count?.articles ?? 0), 0);
  const withArticles = categories.filter((cat) => (cat._count?.articles ?? 0) > 0).length;
  const emptyCategories = categories.length - withArticles;
  const activeOnSite = categories.filter((cat) => cat.isActive !== false).length;

  const togglingId = toggleActiveMutation.isPending
    ? toggleActiveMutation.variables?.id
    : null;
  const deletingId = deleteMutation.isPending ? deleteMutation.variables : null;
  const showInitialLoading = isLoading && categories.length === 0;

  return (
    <AdminPageShell
      title="Categories"
      description="Manage navigation sections and story groupings"
      onRefresh={handleManualRefresh}
      isRefreshing={manualRefreshing}
      actions={
        <button type="button" onClick={openCreateModal} className={adminBtnPrimary}>
          <Plus className="h-3.5 w-3.5" />
          New category
        </button>
      }
    >
      <AdminStatsStrip
        stats={[
          { label: "Total categories", value: categories.length },
          { label: "Active on site", value: activeOnSite },
          { label: "Categorized articles", value: totalArticles },
          { label: "Empty", value: emptyCategories },
        ]}
        loading={showInitialLoading}
      />

      <div className={adminToolbarRow}>
        <div className={adminToolbarSearch}>
          <Search className="absolute left-2 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground" />
          <input
            type="text"
            placeholder="Search name or slug…"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className={`${adminInput} w-full pl-7 pr-7`}
          />
          {search ? (
            <button
              type="button"
              onClick={() => setSearch("")}
              className="absolute right-2 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          ) : null}
        </div>
        {search ? (
          <button
            type="button"
            onClick={() => setSearch("")}
            className="inline-flex h-8 shrink-0 items-center px-2 text-xs font-medium text-[#C3272E] hover:underline"
          >
            Clear
          </button>
        ) : null}
      </div>

      <div className={adminPanel}>
        {showInitialLoading ? (
          <p className="px-3 py-8 text-center text-xs text-muted-foreground">Loading categories…</p>
        ) : isError && categories.length === 0 ? (
          <p className="px-3 py-8 text-center text-xs text-destructive">Failed to load categories.</p>
        ) : filteredCategories.length === 0 ? (
          <p className="px-3 py-8 text-center text-xs text-muted-foreground">
            {search ? "No categories match your search." : "No categories yet."}
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className={adminTable}>
              <thead className={adminTableHead}>
                <tr>
                  <th className={adminTableHeadCell}>Order</th>
                  <th className={adminTableHeadCell}>Nepali name</th>
                  <th className={adminTableHeadCell}>English name</th>
                  <th className={adminTableHeadCell}>Slug</th>
                  <th className={adminTableHeadCell}>Public listings</th>
                  <th className={adminTableHeadCell}>Navbar</th>
                  <th className={adminTableHeadCell}>Articles</th>
                  <th className={`${adminTableHeadCell} text-right`}>Actions</th>
                </tr>
              </thead>
              <tbody>
                {filteredCategories.map((cat) => {
                  const rowBusy = togglingId === cat.id || deletingId === cat.id;
                  const active = cat.isActive !== false;
                  return (
                    <tr
                      key={cat.id}
                      className={`${adminTableRow}${rowBusy ? " opacity-70" : ""}`}
                    >
                      <td className={`${adminTableCell} font-mono tabular-nums text-muted-foreground`}>{cat.order}</td>
                      <td className={`${adminTableCell} font-medium text-foreground`}>
                        {cat.nameNp || "—"}
                      </td>
                      <td className={`${adminTableCell} font-medium text-foreground`}>{cat.name}</td>
                      <td className={`${adminTableCell} font-mono text-muted-foreground`}>/{cat.slug}</td>
                      <td className={adminTableCell}>
                        <label className="inline-flex cursor-pointer items-center gap-2 text-xs">
                          <input
                            type="checkbox"
                            checked={active}
                            disabled={togglingId === cat.id}
                            onChange={(e) =>
                              toggleActiveMutation.mutate({
                                id: cat.id,
                                isActive: e.target.checked,
                              })
                            }
                            className="h-4 w-4 rounded-sm border-border accent-[#0C4EA0]"
                            title="Show in public category listings and mobile menu"
                          />
                          <span className={active ? adminBadgeSuccess : adminBadgeMuted}>
                            {active ? "Shown" : "Hidden"}
                          </span>
                        </label>
                      </td>
                      <td className={adminTableCell}>
                        <label className="inline-flex cursor-pointer items-center gap-2 text-xs">
                          <input type="checkbox" checked={cat.showInNavbar !== false}
                            disabled={updateMutation.isPending && updateMutation.variables?.id === cat.id}
                            onChange={(e) => updateMutation.mutate({ id: cat.id, payload: { showInNavbar: e.target.checked } })}
                            className="h-4 w-4 rounded-sm border-border accent-[#0C4EA0]" />
                          <span className={cat.showInNavbar !== false ? adminBadgeSuccess : adminBadgeMuted}>
                            {cat.showInNavbar !== false ? "Shown" : "Hidden"}
                          </span>
                        </label>
                      </td>
                      <td className={adminTableCell}>
                        <Link
                          href={`/admin/articles?categoryId=${encodeURIComponent(cat.id)}`}
                          className={`${adminBadgeMuted} hover:border-[#0C4EA0]/40 hover:text-[#0C4EA0]`}
                          title="Open articles in this category"
                        >
                          {cat._count?.articles ?? 0}
                        </Link>
                      </td>
                      <td className={`${adminTableCell} text-right`}>
                        <div className="inline-flex items-center gap-1">
                          <Link
                            href={`/admin/articles?categoryId=${encodeURIComponent(cat.id)}`}
                            className="inline-flex h-7 w-7 items-center justify-center rounded-sm text-[#027081] hover:bg-[#027081]/10"
                            title="View articles"
                          >
                            <FileText className="h-3.5 w-3.5" />
                          </Link>
                          <button
                            type="button"
                            onClick={() => openEditModal(cat)}
                            className="inline-flex h-7 w-7 items-center justify-center rounded-sm text-[#0C4EA0] hover:bg-[#0C4EA0]/10"
                            title="Edit"
                          >
                            <Pencil className="h-3.5 w-3.5" />
                          </button>
                          <button
                            type="button"
                            disabled={(cat._count?.articles ?? 0) > 0 || deletingId === cat.id}
                            onClick={() => {
                              if (confirm(`Delete category "${cat.name}"?`)) {
                                deleteMutation.mutate(cat.id);
                              }
                            }}
                            className="inline-flex h-7 w-7 items-center justify-center rounded-sm text-[#C3272E] hover:bg-[#C3272E]/10 disabled:opacity-40"
                            title={
                              (cat._count?.articles ?? 0) > 0
                                ? "Cannot delete — category has articles"
                                : "Delete"
                            }
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {isModalOpen ? (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
          <div className={`${adminPanel} w-full max-w-md`}>
            <div className="flex items-center justify-between border-b border-border/70 px-4 py-3">
              <h2 className="text-sm font-semibold text-foreground">
                {editingCategory ? "Edit category" : "New category"}
              </h2>
              <button
                type="button"
                onClick={() => closeModal()}
                className="text-muted-foreground hover:text-foreground"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form
              onSubmit={handleSubmit}
              className={`space-y-3 p-4${isSaving ? " pointer-events-none opacity-80" : ""}`}
              aria-busy={isSaving}
            >
              <div className="space-y-1">
                <label htmlFor="category-name-np" className="text-xs font-medium text-foreground">
                  Nepali name
                </label>
                <input
                  id="category-name-np"
                  type="text"
                  placeholder="राजनीति"
                  value={nameNp}
                  onChange={(e) => setNameNp(e.target.value)}
                  disabled={isSaving}
                  className={`${adminInput} w-full`}
                />
              </div>

              <div className="space-y-1">
                <label htmlFor="category-name" className="text-xs font-medium text-foreground">
                  English name <span className="text-[#C3272E]">*</span>
                </label>
                <input
                  id="category-name"
                  type="text"
                  required
                  placeholder="Politics"
                  value={name}
                  onChange={(e) => handleNameChange(e.target.value)}
                  disabled={isSaving}
                  className={`${adminInput} w-full`}
                  autoFocus={!editingCategory}
                />
                <p className="text-[11px] text-muted-foreground">
                  Slug is filled from this name automatically (you can edit slug anytime).
                </p>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label htmlFor="category-slug" className="text-xs font-medium text-foreground">
                    Slug <span className="text-[#C3272E]">*</span>
                  </label>
                  <input
                    id="category-slug"
                    type="text"
                    required
                    placeholder="politics"
                    value={slug}
                    onChange={(e) => handleSlugChange(e.target.value)}
                    disabled={isSaving}
                    className={`${adminInput} w-full font-mono`}
                  />
                </div>
                <div className="space-y-1">
                  <label htmlFor="category-order" className="text-xs font-medium text-foreground">
                    Order
                  </label>
                  <input
                    id="category-order"
                    type="number"
                    min="1"
                    value={order}
                    onChange={(e) => setOrder(Math.max(1, parseInt(e.target.value, 10) || 1))}
                    disabled={isSaving}
                    className={`${adminInput} w-full`}
                  />
                </div>
              </div>

              <div className="space-y-1">
                <label htmlFor="category-description" className="text-xs font-medium text-foreground">
                  Description (EN)
                </label>
                <textarea
                  id="category-description"
                  rows={2}
                  placeholder="Optional English…"
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  className={`${adminInput} min-h-16 w-full resize-y py-2`}
                />
              </div>

              <div className="space-y-1">
                <label htmlFor="category-description-np" className="text-xs font-medium text-foreground">
                  Description (NE)
                </label>
                <textarea
                  id="category-description-np"
                  rows={2}
                  placeholder="वैकल्पिक नेपाली…"
                  value={descriptionNp}
                  onChange={(e) => setDescriptionNp(e.target.value)}
                  className={`${adminInput} min-h-16 w-full resize-y py-2`}
                />
              </div>

              <label className="flex cursor-pointer items-center gap-2 text-xs">
                <input
                  type="checkbox"
                  checked={isActive}
                  onChange={(e) => setIsActive(e.target.checked)}
                  className="h-4 w-4 rounded-sm border-border accent-[#0C4EA0]"
                />
                <span className="font-medium text-foreground">Active on site</span>
                <span className="text-muted-foreground">(category pages & mobile menu)</span>
              </label>

              <label className="flex cursor-pointer items-center gap-2 text-xs">
                <input type="checkbox" checked={showInNavbar} onChange={(e) => setShowInNavbar(e.target.checked)}
                  disabled={isSaving} className="h-4 w-4 rounded-sm border-border accent-[#0C4EA0]" />
                <span className="font-medium text-foreground">Show in desktop navbar</span>
              </label>

              <div className="flex justify-end gap-2 border-t border-border/70 pt-3">
                <button
                  type="button"
                  onClick={() => closeModal()}
                  className={adminBtnSecondary}
                  disabled={isSaving}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className={`${adminBtnPrimary} min-w-22`}
                  disabled={isSaving || !name.trim() || !slug.trim()}
                  aria-busy={isSaving}
                >
                  {isSaving ? (
                    <>
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                      {editingCategory ? "Saving…" : "Creating…"}
                    </>
                  ) : editingCategory ? (
                    "Save"
                  ) : (
                    "Create"
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      ) : null}
    </AdminPageShell>
  );
}
