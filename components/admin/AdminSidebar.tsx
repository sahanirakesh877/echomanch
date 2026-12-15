"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";
import { useSession } from "next-auth/react";
import { useQuery } from "@tanstack/react-query";
import { ChevronRight, FolderTree, MapPin, PanelLeftClose, PanelLeftOpen } from "lucide-react";
import {
  ADMIN_NAV_SECTIONS,
  filterNavSectionsForRole,
  isAdminNavItemActive,
} from "@/constants/admin-navigation";
import { AU_REGIONS } from "@/constants/australia-regions";
import {
  ADMIN_SIDEBAR_WIDTH_COLLAPSED,
  ADMIN_SIDEBAR_WIDTH_EXPANDED,
  adminSidebarNavIcon,
  adminSidebarNavLink,
  adminSidebarNavLinkActive,
  adminSidebarNavLinkInactive,
  adminSidebarSectionLabel,
  adminSidebarShell,
} from "@/constants/admin-layout";

type AdminSidebarProps = {
  collapsed?: boolean;
  onToggle?: () => void;
};

function SidebarToggle({
  collapsed,
  onToggle,
}: {
  collapsed: boolean;
  onToggle: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onToggle}
      aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
      className="flex h-5 w-5 items-center justify-center border-0 bg-transparent p-0 text-white/55 hover:text-white outline-none focus:outline-none focus-visible:outline-none transition-colors"
    >
      {collapsed ? (
        <PanelLeftOpen className="h-3.5 w-3.5" strokeWidth={2} />
      ) : (
        <PanelLeftClose className="h-3.5 w-3.5" strokeWidth={2} />
      )}
    </button>
  );
}

export function AdminSidebar({ collapsed = false, onToggle }: AdminSidebarProps) {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const [categoriesOpen, setCategoriesOpen] = useState(false);
  const [australiaOpen, setAustraliaOpen] = useState(false);
  const { data: session } = useSession();
  const { data: permData } = useQuery({
    queryKey: ["admin-me-permissions"],
    queryFn: async () => {
      const res = await fetch("/api/admin/me/permissions");
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Failed to load permissions");
      return json.data as { permissions: string[] };
    },
    staleTime: 30_000,
  });

  const navSections = filterNavSectionsForRole(
    ADMIN_NAV_SECTIONS,
    session?.user?.role,
    permData?.permissions
  );
  const canReadArticles =
    session?.user?.role === "SUPER_ADMIN" || permData?.permissions.includes("articles.read") === true;
  const { data: articleCategories = [] } = useQuery({
    queryKey: ["admin-sidebar-article-categories"],
    enabled: canReadArticles,
    queryFn: async () => {
      const res = await fetch("/api/admin/articles/categories");
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Failed to load article categories");
      return json.data as Array<{
        id: string;
        name: string;
        nameNp: string | null;
        slug: string;
        _count: { articles: number };
      }>;
    },
    staleTime: 60_000,
  });
  const allNavHrefs = navSections.flatMap((section) => section.items.map((item) => item.href));
  const selectedCategoryId = searchParams.get("categoryId");
  const selectedAuRegion = searchParams.get("auRegion");

  useEffect(() => {
    if (selectedAuRegion) {
      setAustraliaOpen(true);
      setCategoriesOpen(false);
    } else if (selectedCategoryId) {
      setCategoriesOpen(true);
      setAustraliaOpen(false);
    } else {
      setCategoriesOpen(false);
      setAustraliaOpen(false);
    }
  }, [selectedCategoryId, selectedAuRegion]);

  const toggleCategories = () => {
    const next = !categoriesOpen;
    setCategoriesOpen(next);
    if (next) setAustraliaOpen(false);
  };

  const toggleAustralia = () => {
    const next = !australiaOpen;
    setAustraliaOpen(next);
    if (next) setCategoriesOpen(false);
  };

  return (
    <aside
      className={`z-20 h-full hidden md:flex flex-col min-h-0 shrink-0 bg-[#0C4EA0] text-white select-none transition-[width] duration-200 ease-out ${adminSidebarShell} ${
        collapsed ? ADMIN_SIDEBAR_WIDTH_COLLAPSED : ADMIN_SIDEBAR_WIDTH_EXPANDED
      }`}
    >
      <div className="flex-1 min-h-0 overflow-y-auto overflow-x-hidden px-1.5 pt-3 pb-2 scrollbar-thin scrollbar-track-transparent scrollbar-thumb-white/20 hover:scrollbar-thumb-white/35">
        {collapsed && onToggle ? (
          <div className="mb-2 flex justify-center">
            <SidebarToggle collapsed={collapsed} onToggle={onToggle} />
          </div>
        ) : null}

        <div className="space-y-3">
          {navSections.map((section, sectionIndex) => (
            <div
              key={section.title}
              className={sectionIndex > 0 ? "space-y-0.5 border-t border-white/10 pt-2.5" : "space-y-0.5"}
            >
              {!collapsed && (
                <div className="flex items-center justify-between gap-1 px-2 pb-1">
                  <h2 className={`${adminSidebarSectionLabel} truncate`}>
                    {section.title}
                  </h2>
                  {sectionIndex === 0 && onToggle ? (
                    <SidebarToggle collapsed={collapsed} onToggle={onToggle} />
                  ) : null}
                </div>
              )}

              <nav className="flex flex-col gap-0.5">
                {section.items.map((item) => {
                  const Icon = item.icon;
                  const isActive = isAdminNavItemActive(
                    pathname,
                    item.href,
                    item.exactMatch,
                    allNavHrefs
                  );
                  if (item.href === "/admin/articles") {
                    const allArticlesActive =
                      pathname === "/admin/articles" &&
                      !selectedCategoryId &&
                      !selectedAuRegion &&
                      !categoriesOpen &&
                      !australiaOpen;
                    return (
                      <div key={item.href}>
                        <Link href={item.href} title={collapsed ? item.label : undefined}
                          className={`group flex min-h-8 items-center rounded-sm transition-colors duration-150 ${adminSidebarNavLink} ${collapsed ? "justify-center px-1" : "gap-2.5 px-2"} py-1 ${allArticlesActive ? adminSidebarNavLinkActive : adminSidebarNavLinkInactive}`}>
                          <Icon className={`${adminSidebarNavIcon} ${allArticlesActive ? "text-white" : "text-white/80 group-hover:text-white"}`} />
                          {!collapsed ? <span className="truncate text-left">All news</span> : null}
                        </Link>

                        {!collapsed ? (
                          <div className="space-y-0.5">
                            <button type="button" onClick={toggleCategories}
                              aria-expanded={categoriesOpen}
                              className={`group flex min-h-9 w-full items-center gap-2.5 rounded-sm px-2 py-1 text-left text-xs font-medium transition-colors ${adminSidebarNavLink} ${categoriesOpen ? adminSidebarNavLinkActive : adminSidebarNavLinkInactive}`}>
                              <FolderTree className={`${adminSidebarNavIcon} ${categoriesOpen ? "text-white" : "text-white/80 group-hover:text-white"}`} />
                              <span className="min-w-0 flex-1 truncate">News</span>
                              <ChevronRight className={`h-4 w-4 shrink-0 text-white/75 transition-transform ${categoriesOpen ? "rotate-90" : ""}`} />
                            </button>
                            {categoriesOpen ? (
                              <div className="ml-0.5 space-y-0 pl-0.5">
                                {articleCategories.map((category) => {
                                  const href = `/admin/articles?categoryId=${encodeURIComponent(category.id)}${selectedAuRegion ? `&auRegion=${encodeURIComponent(selectedAuRegion)}` : ""}`;
                                  const selected = selectedCategoryId === category.id;
                                  return (
                                    <Link key={category.id} href={href}
                                      className={`flex min-h-8 items-center gap-2 border-b border-white/15 px-1 py-1 text-xs transition-colors last:border-b-0 ${selected ? "bg-white/15 font-semibold text-white" : "text-white/85 hover:bg-white/10 hover:text-white"}`}
                                      title={category.nameNp ? `${category.nameNp} · ${category.name}` : category.name}>
                                      <ChevronRight className="h-3.5 w-3.5 shrink-0 text-white/55" />
                                      <span className="truncate">{category.name}</span>
                                    </Link>
                                  );
                                })}
                              </div>
                            ) : null}

                            <button type="button" onClick={toggleAustralia}
                              aria-expanded={australiaOpen}
                              className={`group flex min-h-9 w-full items-center gap-2.5 rounded-sm px-2 py-1 text-left text-xs font-medium transition-colors ${adminSidebarNavLink} ${australiaOpen ? adminSidebarNavLinkActive : adminSidebarNavLinkInactive}`}>
                              <MapPin className={`${adminSidebarNavIcon} ${australiaOpen ? "text-white" : "text-white/80 group-hover:text-white"}`} />
                              <span className="min-w-0 flex-1 truncate">Australia News</span>
                              <ChevronRight className={`h-4 w-4 shrink-0 text-white/75 transition-transform ${australiaOpen ? "rotate-90" : ""}`} />
                            </button>
                            {australiaOpen ? (
                              <div className="ml-0.5 space-y-0 pl-0.5">
                                {AU_REGIONS.map((region) => {
                                  const href = `/admin/articles?auRegion=${encodeURIComponent(region.code)}${selectedCategoryId ? `&categoryId=${encodeURIComponent(selectedCategoryId)}` : ""}`;
                                  const selected = selectedAuRegion === region.code;
                                  return (
                                    <Link key={region.code} href={href}
                                      className={`flex min-h-8 items-center gap-2 border-b border-white/15 px-1 py-1 text-xs transition-colors last:border-b-0 ${selected ? "bg-white/15 font-semibold text-white" : "text-white/85 hover:bg-white/10 hover:text-white"}`}
                                      title={region.name}>
                                      <ChevronRight className="h-3.5 w-3.5 shrink-0 text-white/55" />
                                      <span className="truncate">{region.name}</span>
                                    </Link>
                                  );
                                })}
                              </div>
                            ) : null}
                          </div>
                        ) : null}
                      </div>
                    );
                  }

                  return (
                    <Link key={item.href} href={item.href} title={collapsed ? item.label : undefined}
                      className={`group flex min-h-8 items-center rounded-sm transition-colors duration-150 ${adminSidebarNavLink} ${collapsed ? "justify-center px-1" : "gap-2.5 px-2"} py-1 ${isActive ? adminSidebarNavLinkActive : adminSidebarNavLinkInactive}`}>
                      <Icon className={`${adminSidebarNavIcon} ${isActive ? "text-white" : "text-white/80 group-hover:text-white"}`} />
                      {!collapsed ? <span className="truncate text-left">{item.label}</span> : null}
                    </Link>
                  );
                })}
              </nav>
            </div>
          ))}
        </div>
      </div>
    </aside>
  );
}
