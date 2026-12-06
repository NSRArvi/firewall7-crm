"use client";

import React, { useMemo, useState } from "react";
import { CrmShell } from "@/components/layout/crm-shell";
import {
  useDeleteService,
  useDeleteServiceCategory,
  useServiceCategories,
  useServices,
  useUpdateService,
  useUpdateServiceCategory,
  type BillingCycle,
  type ServiceCategory,
  type ServiceRecord,
} from "@/hooks/use-services";
import { usePermissions } from "@/hooks/use-permissions";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { ConfirmDeleteModal } from "@/components/ui/confirm-delete-modal";
import {
  RowIconAction,
  StatusPill,
  StatusPillSelect,
  TableFooter,
  type StatusOption,
  type StatusTone,
} from "@/components/ui/table-badges";
import { ServiceDialog } from "./service-dialog";
import { CategoryDialog } from "./category-dialog";
import {
  FolderPlus,
  LayoutGrid,
  List,
  Pencil,
  Plus,
  Search,
  Shield,
  Trash2,
} from "lucide-react";

const ACTIVE_STATUS_OPTIONS: StatusOption[] = [
  { value: "active", label: "Active", tone: "emerald" },
  { value: "inactive", label: "Inactive", tone: "neutral" },
];

const BILLING_META: Record<BillingCycle, { label: string; tone: StatusTone }> =
  {
    one_time: { label: "One-time", tone: "neutral" },
    monthly: { label: "Monthly", tone: "blue" },
    annual: { label: "Annual", tone: "purple" },
  };

export function ServicesClient() {
  const { can } = usePermissions();
  const canCreate = can("services", "create");
  const canEdit = can("services", "edit");
  const canDelete = can("services", "delete");

  const {
    data: categories = [],
    isLoading: categoriesLoading,
    error: categoriesError,
  } = useServiceCategories();
  const {
    data: services = [],
    isLoading: servicesLoading,
    error: servicesError,
  } = useServices();

  const updateService = useUpdateService();
  const deleteService = useDeleteService();
  const updateCategory = useUpdateServiceCategory();
  const deleteCategory = useDeleteServiceCategory();

  const [activeTab, setActiveTab] = useState<string>("all");
  const [billingFilter, setBillingFilter] = useState<string>("all");
  const [viewMode, setViewMode] = useState<"table" | "catalog">("table");
  const [search, setSearch] = useState("");

  const [showServiceDialog, setShowServiceDialog] = useState(false);
  const [editingService, setEditingService] = useState<ServiceRecord | null>(
    null
  );
  const [defaultServiceCategoryId, setDefaultServiceCategoryId] = useState<
    string | undefined
  >(undefined);
  const [deleteServiceTarget, setDeleteServiceTarget] =
    useState<ServiceRecord | null>(null);

  const [showCategoryDialog, setShowCategoryDialog] = useState(false);
  const [editingCategory, setEditingCategory] =
    useState<ServiceCategory | null>(null);
  const [deleteCategoryTarget, setDeleteCategoryTarget] =
    useState<ServiceCategory | null>(null);

  const serviceCountByCategory = useMemo(() => {
    const map = new Map<string, number>();
    for (const svc of services) {
      if (svc.category_id) {
        map.set(svc.category_id, (map.get(svc.category_id) ?? 0) + 1);
      }
    }
    return map;
  }, [services]);

  const filteredServices = useMemo(() => {
    const q = search.trim().toLowerCase();
    return services.filter((s) => {
      if (
        activeTab !== "all" &&
        activeTab !== "manage_categories" &&
        s.category_id !== activeTab
      ) {
        return false;
      }
      if (billingFilter !== "all" && s.billing_cycle !== billingFilter) {
        return false;
      }
      if (!q) return true;
      return (
        s.name.toLowerCase().includes(q) ||
        s.category.toLowerCase().includes(q) ||
        (s.description ?? "").toLowerCase().includes(q) ||
        (s.category_info?.code ?? "").toLowerCase().includes(q)
      );
    });
  }, [services, activeTab, billingFilter, search]);

  const filteredCategories = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return categories;
    return categories.filter(
      (c) =>
        c.name.toLowerCase().includes(q) ||
        c.code.toLowerCase().includes(q) ||
        (c.description ?? "").toLowerCase().includes(q)
    );
  }, [categories, search]);

  const catalogGroups = useMemo(() => {
    const visibleCategories =
      activeTab !== "all" && activeTab !== "manage_categories"
        ? categories.filter((c) => c.id === activeTab)
        : categories;

    return visibleCategories
      .map((cat) => ({
        category: cat,
        items: filteredServices.filter((s) => s.category_id === cat.id),
      }))
      .filter((group) => group.items.length > 0 || !search.trim());
  }, [categories, filteredServices, activeTab, search]);

  const activeCount = services.filter((s) => s.is_active).length;
  const recurringCount = services.filter(
    (s) => s.billing_cycle !== "one_time"
  ).length;
  const isManagingCategories = activeTab === "manage_categories";
  const selectedCategory =
    categories.find((c) => c.id === activeTab) ?? null;

  const openCreateService = (categoryId?: string) => {
    setEditingService(null);
    setDefaultServiceCategoryId(
      categoryId ??
        (activeTab !== "all" && activeTab !== "manage_categories"
          ? activeTab
          : undefined)
    );
    setShowServiceDialog(true);
  };

  const openEditService = (svc: ServiceRecord) => {
    setEditingService(svc);
    setDefaultServiceCategoryId(undefined);
    setShowServiceDialog(true);
  };

  const openCreateCategory = () => {
    setEditingCategory(null);
    setShowCategoryDialog(true);
  };

  const openEditCategory = (cat: ServiceCategory) => {
    setEditingCategory(cat);
    setShowCategoryDialog(true);
  };

  return (
    <CrmShell
      title="Services"
      count={services.length}
      fullBleed
      headerActions={
        canCreate ? (
          <Button onClick={() => openCreateService()}>
            <Plus className="h-3.5 w-3.5" />
            <span>New Service</span>
          </Button>
        ) : undefined
      }
    >
      {/* Top Metric Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 divide-y sm:divide-y-0 sm:divide-x divide-slate-200/80 dark:divide-slate-800 border-b border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-950">
        <div className="px-5 py-4">
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Total Services
          </p>
          <p className="text-2xl font-bold text-slate-900 dark:text-white mt-1 tabular-nums">
            {services.length}
          </p>
        </div>
        <button
          type="button"
          onClick={() => setActiveTab("manage_categories")}
          className="px-5 py-4 text-left hover:bg-slate-50/70 dark:hover:bg-slate-900/40 transition-colors cursor-pointer"
        >
          <p className="text-xs text-slate-500 dark:text-slate-400 flex items-center justify-between gap-2">
            <span>Categories</span>
            <span className="text-[11px] font-medium text-[#ea580c] dark:text-orange-400">
              Manage
            </span>
          </p>
          <p className="text-2xl font-bold text-slate-900 dark:text-white mt-1 tabular-nums">
            {categories.length}
          </p>
        </button>
        <div className="px-5 py-4">
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Active Offerings
          </p>
          <p className="text-2xl font-bold text-emerald-600 dark:text-emerald-400 mt-1 tabular-nums">
            {activeCount}
          </p>
        </div>
        <div className="px-5 py-4">
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Recurring / Retainer
          </p>
          <p className="text-2xl font-bold text-[#ea580c] dark:text-orange-400 mt-1 tabular-nums">
            {recurringCount}
          </p>
        </div>
      </div>

      {/* Underline Category Tabs */}
      <div
        role="tablist"
        aria-label="Filter services by category"
        className="crm-tablist px-4 sm:px-6 bg-white dark:bg-slate-950"
      >
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === "all"}
          onClick={() => setActiveTab("all")}
          className="crm-tab"
        >
          All Services
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === "manage_categories"}
          onClick={() => setActiveTab("manage_categories")}
          className="crm-tab inline-flex items-center gap-1.5"
        >
          <span>Categories</span>
          <span className="px-1.5 py-0.5 rounded bg-slate-100 dark:bg-slate-800 text-[10px] font-semibold text-slate-600 dark:text-slate-300 tabular-nums">
            {categories.length}
          </span>
        </button>
        {categories.map((cat) => (
          <button
            key={cat.id}
            type="button"
            role="tab"
            aria-selected={activeTab === cat.id}
            onClick={() => setActiveTab(cat.id)}
            className="crm-tab"
          >
            <span className="font-mono text-[11px] text-[#ea580c] dark:text-orange-400 mr-1.5">
              {cat.code}
            </span>
            <span>{cat.name}</span>
          </button>
        ))}
      </div>

      {/* Toolbar */}
      <div className="px-4 sm:px-6 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-950">
        <div className="flex flex-wrap items-center gap-2.5">
          <div className="relative w-full sm:w-72">
            <Search className="h-3.5 w-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <Input
              placeholder={
                isManagingCategories
                  ? "Search categories..."
                  : "Search services, categories..."
              }
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="pl-8 h-8 text-xs bg-slate-50 dark:bg-slate-900"
            />
          </div>

          {!isManagingCategories && (
            <>
              <Select value={billingFilter} onValueChange={setBillingFilter}>
                <SelectTrigger className="w-[140px] h-8 text-xs bg-slate-50 dark:bg-slate-900">
                  <SelectValue placeholder="Billing Cycle" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Cycles</SelectItem>
                  <SelectItem value="one_time">One-time</SelectItem>
                  <SelectItem value="monthly">Monthly</SelectItem>
                  <SelectItem value="annual">Annual</SelectItem>
                </SelectContent>
              </Select>

              <div
                role="group"
                aria-label="View mode"
                className="inline-flex rounded border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900 p-0.5"
              >
                <button
                  type="button"
                  onClick={() => setViewMode("table")}
                  aria-pressed={viewMode === "table"}
                  title="Table view"
                  className={`inline-flex items-center gap-1.5 h-7 px-2.5 rounded text-xs font-medium cursor-pointer transition-colors ${
                    viewMode === "table"
                      ? "bg-white dark:bg-slate-800 text-slate-900 dark:text-white shadow-xs"
                      : "text-slate-500 hover:text-slate-800 dark:hover:text-slate-200"
                  }`}
                >
                  <List className="h-3.5 w-3.5" />
                  <span>Table</span>
                </button>
                <button
                  type="button"
                  onClick={() => setViewMode("catalog")}
                  aria-pressed={viewMode === "catalog"}
                  title="Catalog overview"
                  className={`inline-flex items-center gap-1.5 h-7 px-2.5 rounded text-xs font-medium cursor-pointer transition-colors ${
                    viewMode === "catalog"
                      ? "bg-white dark:bg-slate-800 text-slate-900 dark:text-white shadow-xs"
                      : "text-slate-500 hover:text-slate-800 dark:hover:text-slate-200"
                  }`}
                >
                  <LayoutGrid className="h-3.5 w-3.5" />
                  <span>Catalog</span>
                </button>
              </div>
            </>
          )}
        </div>

        {(canCreate || (selectedCategory && (canEdit || canDelete))) && (
          <div className="flex flex-wrap items-center gap-2">
            {selectedCategory && canEdit && (
              <Button
                variant="outline"
                size="sm"
                onClick={() => openEditCategory(selectedCategory)}
              >
                <Pencil className="h-3.5 w-3.5" />
                <span>Edit Category</span>
              </Button>
            )}
            {selectedCategory && canDelete && (
              <Button
                variant="outline"
                size="sm"
                onClick={() => setDeleteCategoryTarget(selectedCategory)}
                className="text-red-600 hover:text-red-700 hover:bg-red-50 dark:text-red-400 dark:hover:bg-red-500/10 border-red-200/80 dark:border-red-500/30"
              >
                <Trash2 className="h-3.5 w-3.5" />
                <span>Delete Category</span>
              </Button>
            )}
            {canCreate && (
              <Button variant="outline" size="sm" onClick={openCreateCategory}>
                <FolderPlus className="h-3.5 w-3.5" />
                <span>Add Category</span>
              </Button>
            )}
            {canCreate && !isManagingCategories && (
              <Button
                variant="soft"
                size="sm"
                onClick={() => openCreateService()}
              >
                <Plus className="h-3.5 w-3.5" />
                <span>Add Service</span>
              </Button>
            )}
          </div>
        )}
      </div>

      {/* Main Content */}
      {servicesLoading || categoriesLoading ? (
        <p className="text-xs text-slate-500 py-14 text-center">
          Loading cybersecurity services catalog...
        </p>
      ) : servicesError || categoriesError ? (
        <p className="text-xs text-red-500 py-14 text-center">
          Could not load services catalog. Make sure you ran the Services SQL in{" "}
          <code className="font-mono">supabase/full_setup.sql</code>.
        </p>
      ) : isManagingCategories ? (
        filteredCategories.length === 0 ? (
          <p className="text-xs text-slate-500 py-14 text-center">
            No service categories found.
          </p>
        ) : (
          <>
            <div
              tabIndex={0}
              role="region"
              aria-label="Service categories table"
              className="crm-table-wrapper"
            >
              <table className="crm-table">
                <thead>
                  <tr>
                    <th>Code</th>
                    <th>Category Name</th>
                    <th>Services</th>
                    <th>Status</th>
                    <th className="text-right">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredCategories.map((cat) => {
                    const count = serviceCountByCategory.get(cat.id) ?? 0;
                    return (
                      <tr key={cat.id}>
                        <td>
                          <span className="font-mono text-xs font-semibold px-2 py-0.5 rounded bg-orange-50/90 dark:bg-orange-500/15 border border-orange-200/70 dark:border-orange-500/30 text-[#ea580c] dark:text-orange-400">
                            {cat.code}
                          </span>
                        </td>
                        <td>
                          <div className="min-w-0 max-w-[380px] flex flex-col">
                            <span className="crm-cell-truncate font-semibold text-slate-900 dark:text-white">
                              {cat.name}
                            </span>
                            {cat.description && (
                              <span className="crm-cell-truncate text-[11px] text-slate-500 dark:text-slate-400">
                                {cat.description}
                              </span>
                            )}
                          </div>
                        </td>
                        <td>
                          <span className="inline-flex px-2 py-0.5 rounded bg-slate-100/90 dark:bg-slate-800 text-slate-700 dark:text-slate-300 text-[11px] font-semibold tabular-nums">
                            {count} {count === 1 ? "service" : "services"}
                          </span>
                        </td>
                        <td>
                          <StatusPillSelect
                            value={cat.is_active ? "active" : "inactive"}
                            options={ACTIVE_STATUS_OPTIONS}
                            canEdit={canEdit}
                            onChange={(val) =>
                              updateCategory.mutate({
                                id: cat.id,
                                is_active: val === "active",
                              })
                            }
                          />
                        </td>
                        <td>
                          <div className="flex items-center justify-end gap-0.5">
                            {canEdit && (
                              <RowIconAction
                                label={`Edit ${cat.name}`}
                                onClick={() => openEditCategory(cat)}
                              >
                                <Pencil className="h-3.5 w-3.5" />
                              </RowIconAction>
                            )}
                            {canDelete && (
                              <RowIconAction
                                label={`Delete ${cat.name}`}
                                danger
                                onClick={() => setDeleteCategoryTarget(cat)}
                              >
                                <Trash2 className="h-3.5 w-3.5" />
                              </RowIconAction>
                            )}
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
            <TableFooter
              showing={filteredCategories.length}
              total={categories.length}
              noun="categories"
            />
          </>
        )
      ) : viewMode === "catalog" ? (
        catalogGroups.length === 0 ? (
          <p className="text-xs text-slate-500 py-14 text-center">
            No matching services in the catalog.
          </p>
        ) : (
          <div className="p-6 grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5 bg-white dark:bg-slate-950">
            {catalogGroups.map(({ category, items }) => (
              <section
                key={category.id}
                className="rounded border border-slate-200/80 dark:border-slate-800 bg-slate-50/40 dark:bg-slate-900/30 p-5 space-y-3"
              >
                <div className="flex items-center justify-between gap-2 pb-2 border-b border-slate-200/70 dark:border-slate-800">
                  <h2 className="text-xs font-bold uppercase tracking-wider text-[#ea580c] dark:text-orange-400">
                    {category.code} {category.name}
                  </h2>
                  <div className="flex items-center gap-0.5 shrink-0">
                    {canCreate && (
                      <RowIconAction
                        label={`Add service to ${category.name}`}
                        onClick={() => openCreateService(category.id)}
                      >
                        <Plus className="h-3.5 w-3.5" />
                      </RowIconAction>
                    )}
                    {canEdit && (
                      <RowIconAction
                        label={`Edit ${category.name}`}
                        onClick={() => openEditCategory(category)}
                      >
                        <Pencil className="h-3.5 w-3.5" />
                      </RowIconAction>
                    )}
                    {canDelete && (
                      <RowIconAction
                        label={`Delete ${category.name}`}
                        danger
                        onClick={() => setDeleteCategoryTarget(category)}
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </RowIconAction>
                    )}
                  </div>
                </div>

                {items.length === 0 ? (
                  <p className="text-xs text-slate-400 py-2">
                    No services in this category yet.
                  </p>
                ) : (
                  <ul className="space-y-1.5">
                    {items.map((svc) => {
                      const billing =
                        BILLING_META[svc.billing_cycle] ??
                        BILLING_META.one_time;
                      return (
                        <li
                          key={svc.id}
                          className="group flex items-center justify-between gap-2 px-2.5 py-2 rounded hover:bg-white dark:hover:bg-slate-900 border border-transparent hover:border-slate-200/80 dark:hover:border-slate-800 transition-colors"
                        >
                          <div className="min-w-0 flex-1">
                            <p
                              className={`text-[13px] font-medium crm-cell-truncate ${
                                svc.is_active
                                  ? "text-slate-800 dark:text-slate-100"
                                  : "text-slate-400 line-through"
                              }`}
                            >
                              {svc.name}
                            </p>
                          </div>

                          <div className="flex items-center gap-1.5 shrink-0">
                            <span className="text-[11px] font-semibold text-slate-500 dark:text-slate-400 tabular-nums">
                              {Number(svc.base_price) > 0
                                ? `$${Number(svc.base_price).toLocaleString()}`
                                : billing.label}
                            </span>
                            {canEdit && (
                              <div className="opacity-0 group-hover:opacity-100 focus-within:opacity-100 flex items-center transition-opacity">
                                <RowIconAction
                                  label={`Edit ${svc.name}`}
                                  onClick={() => openEditService(svc)}
                                >
                                  <Pencil className="h-3 w-3" />
                                </RowIconAction>
                                {canDelete && (
                                  <RowIconAction
                                    label={`Delete ${svc.name}`}
                                    danger
                                    onClick={() => setDeleteServiceTarget(svc)}
                                  >
                                    <Trash2 className="h-3 w-3" />
                                  </RowIconAction>
                                )}
                              </div>
                            )}
                          </div>
                        </li>
                      );
                    })}
                  </ul>
                )}
              </section>
            ))}
          </div>
        )
      ) : filteredServices.length === 0 ? (
        <p className="text-xs text-slate-500 py-14 text-center">
          No services found for this filter.
        </p>
      ) : (
        <>
          <div
            tabIndex={0}
            role="region"
            aria-label="Services catalog table"
            className="crm-table-wrapper"
          >
            <table className="crm-table">
              <thead>
                <tr>
                  <th>Service</th>
                  <th>Category</th>
                  <th>Billing</th>
                  <th>Base Price</th>
                  <th>Status</th>
                  <th className="text-right">Actions</th>
                </tr>
              </thead>
              <tbody>
                {filteredServices.map((svc) => {
                  const billing =
                    BILLING_META[svc.billing_cycle] ?? BILLING_META.one_time;
                  const code = svc.category_info?.code;
                  const categoryLabel =
                    svc.category_info?.name ?? svc.category;

                  return (
                    <tr key={svc.id}>
                      <td>
                        <div className="flex items-center gap-2.5 min-w-0 max-w-[320px]">
                          <span
                            aria-hidden="true"
                            className="h-7 w-7 rounded bg-orange-50 dark:bg-orange-500/15 border border-orange-200/70 dark:border-orange-500/30 text-[#ea580c] dark:text-orange-400 inline-flex items-center justify-center shrink-0"
                          >
                            <Shield className="h-3.5 w-3.5" />
                          </span>
                          <div className="min-w-0 flex flex-col">
                            <span className="crm-cell-truncate font-semibold text-slate-900 dark:text-white">
                              {svc.name}
                            </span>
                            {svc.description && (
                              <span className="crm-cell-truncate text-[11px] text-slate-500 dark:text-slate-400">
                                {svc.description}
                              </span>
                            )}
                          </div>
                        </div>
                      </td>
                      <td>
                        <div className="inline-flex items-center gap-1.5 min-w-0 max-w-[260px]">
                          {code && (
                            <span className="font-mono text-[10px] font-semibold px-1.5 py-0.5 rounded bg-orange-50/90 dark:bg-orange-500/15 border border-orange-200/70 dark:border-orange-500/30 text-[#ea580c] dark:text-orange-400 shrink-0">
                              {code}
                            </span>
                          )}
                          <span className="crm-cell-truncate text-slate-700 dark:text-slate-300 font-medium">
                            {categoryLabel}
                          </span>
                        </div>
                      </td>
                      <td>
                        <StatusPill label={billing.label} tone={billing.tone} />
                      </td>
                      <td className="font-semibold text-slate-900 dark:text-white tabular-nums whitespace-nowrap">
                        {Number(svc.base_price) > 0 ? (
                          `$${Number(svc.base_price).toLocaleString()}`
                        ) : (
                          <span className="text-slate-400 font-normal">
                            Custom
                          </span>
                        )}
                      </td>
                      <td>
                        <StatusPillSelect
                          value={svc.is_active ? "active" : "inactive"}
                          options={ACTIVE_STATUS_OPTIONS}
                          canEdit={canEdit}
                          onChange={(val) =>
                            updateService.mutate({
                              id: svc.id,
                              is_active: val === "active",
                            })
                          }
                        />
                      </td>
                      <td>
                        <div className="flex items-center justify-end gap-0.5">
                          {canEdit && (
                            <RowIconAction
                              label={`Edit ${svc.name}`}
                              onClick={() => openEditService(svc)}
                            >
                              <Pencil className="h-3.5 w-3.5" />
                            </RowIconAction>
                          )}
                          {canDelete && (
                            <RowIconAction
                              label={`Delete ${svc.name}`}
                              danger
                              onClick={() => setDeleteServiceTarget(svc)}
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </RowIconAction>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
          <TableFooter
            showing={filteredServices.length}
            total={services.length}
            noun="services"
          />
        </>
      )}

      <ServiceDialog
        open={showServiceDialog}
        service={editingService}
        categories={categories}
        defaultCategoryId={defaultServiceCategoryId}
        onClose={() => {
          setShowServiceDialog(false);
          setEditingService(null);
          setDefaultServiceCategoryId(undefined);
        }}
      />

      <CategoryDialog
        open={showCategoryDialog}
        category={editingCategory}
        nextOrder={categories.length + 1}
        onClose={() => {
          setShowCategoryDialog(false);
          setEditingCategory(null);
        }}
      />

      <ConfirmDeleteModal
        open={Boolean(deleteServiceTarget)}
        title="Delete Service"
        description={`Are you sure you want to delete "${deleteServiceTarget?.name ?? ""}"?`}
        isPending={deleteService.isPending}
        onConfirm={async () => {
          if (!deleteServiceTarget) return;
          await deleteService.mutateAsync(deleteServiceTarget.id);
          setDeleteServiceTarget(null);
        }}
        onCancel={() => setDeleteServiceTarget(null)}
      />

      <ConfirmDeleteModal
        open={Boolean(deleteCategoryTarget)}
        title="Delete Service Category"
        description={`Are you sure you want to delete "${deleteCategoryTarget?.name ?? ""}"? Services inside this category will be kept but unassigned from the category.`}
        isPending={deleteCategory.isPending}
        onConfirm={async () => {
          if (!deleteCategoryTarget) return;
          await deleteCategory.mutateAsync(deleteCategoryTarget.id);
          if (activeTab === deleteCategoryTarget.id) {
            setActiveTab("all");
          }
          setDeleteCategoryTarget(null);
        }}
        onCancel={() => setDeleteCategoryTarget(null)}
      />
    </CrmShell>
  );
}
