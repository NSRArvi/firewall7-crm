"use client";

import React, { useMemo, useState } from "react";
import { CrmShell } from "@/components/layout/crm-shell";
import {
  getCvSignedUrl,
  useCareerApplications,
  useCareerDepartments,
  useCareerEmploymentTypes,
  useCareers,
  useDeleteApplication,
  useDeleteCareer,
  useDeleteCareerDepartment,
  useDeleteCareerEmploymentType,
  useUpdateApplicationStatus,
  useUpdateCareer,
  useUpdateCareerDepartment,
  useUpdateCareerEmploymentType,
  type ApplicationStatus,
  type CareerApplication,
  type CareerDepartment,
  type CareerEmploymentType,
  type CareerPost,
  type CareerStatus,
} from "@/hooks/use-careers";
import { usePermissions } from "@/hooks/use-permissions";
import { useToast } from "@/components/providers/toast-provider";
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
  AvatarBadge,
  RowIconAction,
  StatusPillSelect,
  TableFooter,
  type StatusOption,
} from "@/components/ui/table-badges";
import { CareerDialog } from "./career-dialog";
import { LookupDialog } from "./lookup-dialog";
import {
  ApplicantsDialog,
  APPLICATION_STATUS_OPTIONS,
} from "./applicants-dialog";
import {
  Building2,
  Clock,
  FileDown,
  MapPin,
  Pencil,
  Plus,
  Search,
  Trash2,
  Users,
} from "lucide-react";

const CAREER_STATUS_OPTIONS: StatusOption[] = [
  { value: "open", label: "Open", tone: "emerald" },
  { value: "draft", label: "Draft", tone: "neutral" },
  { value: "closed", label: "Closed", tone: "red" },
];

const ACTIVE_STATUS_OPTIONS: StatusOption[] = [
  { value: "active", label: "Active", tone: "emerald" },
  { value: "inactive", label: "Inactive", tone: "neutral" },
];

type CareerTab = "posts" | "applicants" | "departments" | "types";

export function CareersClient() {
  const { can } = usePermissions();
  const toast = useToast();
  const canCreate = can("careers", "create");
  const canEdit = can("careers", "edit");
  const canDelete = can("careers", "delete");

  const { data: careers = [], isLoading: careersLoading } = useCareers();
  const { data: departments = [], isLoading: deptLoading } =
    useCareerDepartments();
  const { data: employmentTypes = [], isLoading: typesLoading } =
    useCareerEmploymentTypes();
  const { data: applications = [], isLoading: appsLoading } =
    useCareerApplications();

  const updateCareer = useUpdateCareer();
  const deleteCareer = useDeleteCareer();
  const updateDept = useUpdateCareerDepartment();
  const deleteDept = useDeleteCareerDepartment();
  const updateType = useUpdateCareerEmploymentType();
  const deleteType = useDeleteCareerEmploymentType();
  const updateAppStatus = useUpdateApplicationStatus();
  const deleteApp = useDeleteApplication();

  const [tab, setTab] = useState<CareerTab>("posts");
  const [search, setSearch] = useState("");
  const [applicantCareerFilter, setApplicantCareerFilter] = useState("all");

  const [showCareerDialog, setShowCareerDialog] = useState(false);
  const [editingCareer, setEditingCareer] = useState<CareerPost | null>(null);
  const [deleteCareerTarget, setDeleteCareerTarget] =
    useState<CareerPost | null>(null);
  const [applicantsCareer, setApplicantsCareer] = useState<CareerPost | null>(
    null
  );

  const [lookupModal, setLookupModal] = useState<{
    open: boolean;
    kind: "department" | "employment_type";
    item: CareerDepartment | CareerEmploymentType | null;
  }>({ open: false, kind: "department", item: null });

  const [deleteDeptTarget, setDeleteDeptTarget] =
    useState<CareerDepartment | null>(null);
  const [deleteTypeTarget, setDeleteTypeTarget] =
    useState<CareerEmploymentType | null>(null);
  const [deleteAppTarget, setDeleteAppTarget] =
    useState<CareerApplication | null>(null);

  const applicantsCountByCareer = useMemo(() => {
    const map = new Map<string, number>();
    for (const app of applications) {
      map.set(app.career_id, (map.get(app.career_id) ?? 0) + 1);
    }
    return map;
  }, [applications]);

  const postsCountByDept = useMemo(() => {
    const map = new Map<string, number>();
    for (const c of careers) {
      if (c.department_id) {
        map.set(c.department_id, (map.get(c.department_id) ?? 0) + 1);
      }
    }
    return map;
  }, [careers]);

  const postsCountByType = useMemo(() => {
    const map = new Map<string, number>();
    for (const c of careers) {
      if (c.employment_type_id) {
        map.set(c.employment_type_id, (map.get(c.employment_type_id) ?? 0) + 1);
      }
    }
    return map;
  }, [careers]);

  const q = search.trim().toLowerCase();

  const filteredCareers = careers.filter((c) => {
    if (!q) return true;
    return (
      c.title.toLowerCase().includes(q) ||
      c.slug.toLowerCase().includes(q) ||
      c.location.toLowerCase().includes(q) ||
      (c.department?.name ?? "").toLowerCase().includes(q) ||
      (c.employment_type?.name ?? "").toLowerCase().includes(q)
    );
  });

  const filteredApplications = applications.filter((a) => {
    if (applicantCareerFilter !== "all" && a.career_id !== applicantCareerFilter) {
      return false;
    }
    if (!q) return true;
    const fullName = `${a.first_name} ${a.last_name}`.toLowerCase();
    return (
      fullName.includes(q) ||
      a.email.toLowerCase().includes(q) ||
      (a.career?.title ?? "").toLowerCase().includes(q) ||
      a.working_rights.toLowerCase().includes(q)
    );
  });

  const openRolesCount = careers.filter((c) => c.status === "open").length;

  const handleDownloadCv = async (app: CareerApplication) => {
    try {
      const url = await getCvSignedUrl(app.cv_file_path);
      window.open(url, "_blank", "noopener,noreferrer");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to open CV");
    }
  };

  return (
    <CrmShell
      title="Careers"
      count={careers.length}
      fullBleed
      headerActions={
        canCreate ? (
          <Button
            onClick={() => {
              setEditingCareer(null);
              setShowCareerDialog(true);
            }}
          >
            <Plus className="h-3.5 w-3.5" />
            <span>New Career Post</span>
          </Button>
        ) : undefined
      }
    >
      {/* Top Metric Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 divide-y sm:divide-y-0 sm:divide-x divide-slate-200/80 dark:divide-slate-800 border-b border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-950">
        <div className="px-5 py-4">
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Total Career Posts
          </p>
          <p className="text-2xl font-bold text-slate-900 dark:text-white mt-1 tabular-nums">
            {careers.length}
          </p>
        </div>
        <div className="px-5 py-4">
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Open Roles
          </p>
          <p className="text-2xl font-bold text-emerald-600 dark:text-emerald-400 mt-1 tabular-nums">
            {openRolesCount}
          </p>
        </div>
        <button
          type="button"
          onClick={() => setTab("applicants")}
          className="px-5 py-4 text-left hover:bg-slate-50/70 dark:hover:bg-slate-900/40 transition-colors cursor-pointer"
        >
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Total Applicants
          </p>
          <p className="text-2xl font-bold text-[#ea580c] dark:text-orange-400 mt-1 tabular-nums">
            {applications.length}
          </p>
        </button>
        <button
          type="button"
          onClick={() => setTab("departments")}
          className="px-5 py-4 text-left hover:bg-slate-50/70 dark:hover:bg-slate-900/40 transition-colors cursor-pointer"
        >
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Departments / Types
          </p>
          <p className="text-2xl font-bold text-slate-900 dark:text-white mt-1 tabular-nums">
            {departments.length} / {employmentTypes.length}
          </p>
        </button>
      </div>

      {/* Underline Tabs */}
      <div
        role="tablist"
        aria-label="Careers workspace tabs"
        className="crm-tablist px-4 sm:px-6 bg-white dark:bg-slate-950"
      >
        {(
          [
            { key: "posts", label: "Career Posts", count: careers.length },
            {
              key: "applicants",
              label: "All Applicants",
              count: applications.length,
            },
            {
              key: "departments",
              label: "Departments",
              count: departments.length,
            },
            {
              key: "types",
              label: "Employment Types",
              count: employmentTypes.length,
            },
          ] as const
        ).map((t) => (
          <button
            key={t.key}
            type="button"
            role="tab"
            aria-selected={tab === t.key}
            onClick={() => setTab(t.key)}
            className="crm-tab inline-flex items-center gap-1.5"
          >
            <span>{t.label}</span>
            <span className="px-1.5 py-0.5 rounded bg-slate-100 dark:bg-slate-800 text-[10px] font-semibold text-slate-600 dark:text-slate-300 tabular-nums">
              {t.count}
            </span>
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
                tab === "applicants"
                  ? "Search applicants, role, email..."
                  : tab === "posts"
                    ? "Search title, slug, department, location..."
                    : "Search..."
              }
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="pl-8 h-8 text-xs bg-slate-50 dark:bg-slate-900"
            />
          </div>

          {tab === "applicants" && (
            <Select
              value={applicantCareerFilter}
              onValueChange={setApplicantCareerFilter}
            >
              <SelectTrigger className="w-[220px] h-8 text-xs bg-slate-50 dark:bg-slate-900">
                <SelectValue placeholder="Filter by role" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Career Posts</SelectItem>
                {careers.map((c) => (
                  <SelectItem key={c.id} value={c.id}>
                    {c.title}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          )}
        </div>

        {canCreate && (
          <div className="flex flex-wrap items-center gap-2">
            {tab === "departments" ? (
              <Button
                variant="soft"
                size="sm"
                onClick={() =>
                  setLookupModal({ open: true, kind: "department", item: null })
                }
              >
                <Plus className="h-3.5 w-3.5" />
                <span>Add Department</span>
              </Button>
            ) : tab === "types" ? (
              <Button
                variant="soft"
                size="sm"
                onClick={() =>
                  setLookupModal({
                    open: true,
                    kind: "employment_type",
                    item: null,
                  })
                }
              >
                <Plus className="h-3.5 w-3.5" />
                <span>Add Employment Type</span>
              </Button>
            ) : (
              <>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() =>
                    setLookupModal({
                      open: true,
                      kind: "department",
                      item: null,
                    })
                  }
                >
                  <Building2 className="h-3.5 w-3.5" />
                  <span>Add Department</span>
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() =>
                    setLookupModal({
                      open: true,
                      kind: "employment_type",
                      item: null,
                    })
                  }
                >
                  <Clock className="h-3.5 w-3.5" />
                  <span>Add Type</span>
                </Button>
                <Button
                  variant="soft"
                  size="sm"
                  onClick={() => {
                    setEditingCareer(null);
                    setShowCareerDialog(true);
                  }}
                >
                  <Plus className="h-3.5 w-3.5" />
                  <span>Add Career</span>
                </Button>
              </>
            )}
          </div>
        )}
      </div>

      {/* Tab 1: Career Posts */}
      {tab === "posts" &&
        (careersLoading ? (
          <p className="text-xs text-slate-500 py-14 text-center">
            Loading career posts...
          </p>
        ) : filteredCareers.length === 0 ? (
          <p className="text-xs text-slate-500 py-14 text-center">
            No career posts yet. Create your first open role.
          </p>
        ) : (
          <>
            <div
              tabIndex={0}
              role="region"
              aria-label="Career posts table"
              className="crm-table-wrapper"
            >
              <table className="crm-table">
                <thead>
                  <tr>
                    <th>Role & Slug</th>
                    <th>Department</th>
                    <th>Location & Place</th>
                    <th>Type</th>
                    <th>Applicants</th>
                    <th>Status</th>
                    <th className="text-right">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredCareers.map((c) => {
                    const appCount = applicantsCountByCareer.get(c.id) ?? 0;
                    return (
                      <tr key={c.id}>
                        <td>
                          <div className="min-w-0 max-w-[290px] flex flex-col">
                            <span className="crm-cell-truncate font-semibold text-slate-900 dark:text-white">
                              {c.title}
                            </span>
                            <span className="crm-cell-truncate font-mono text-[11px] text-slate-400">
                              /careers/{c.slug}
                            </span>
                          </div>
                        </td>
                        <td>
                          {c.department?.name ? (
                            <span className="inline-flex px-2 py-0.5 rounded border border-orange-200/80 dark:border-orange-500/30 bg-orange-50/90 dark:bg-orange-500/15 text-[#ea580c] dark:text-orange-400 text-[11px] font-medium whitespace-nowrap">
                              {c.department.name}
                            </span>
                          ) : (
                            <span className="text-slate-400">—</span>
                          )}
                        </td>
                        <td className="whitespace-nowrap text-slate-600 dark:text-slate-300">
                          <span className="inline-flex items-center gap-1">
                            <MapPin className="h-3 w-3 text-slate-400" />
                            <span>
                              {c.location} · {c.work_place}
                            </span>
                          </span>
                        </td>
                        <td className="whitespace-nowrap text-slate-700 dark:text-slate-300">
                          {c.employment_type?.name || "—"}
                        </td>
                        <td>
                          <button
                            type="button"
                            onClick={() => setApplicantsCareer(c)}
                            className="inline-flex items-center gap-1.5 h-7 px-2.5 rounded border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:border-[#f97316] hover:text-[#ea580c] transition-colors cursor-pointer tabular-nums"
                          >
                            <Users className="h-3 w-3" />
                            <span>{appCount}</span>
                          </button>
                        </td>
                        <td>
                          <StatusPillSelect
                            value={c.status}
                            options={CAREER_STATUS_OPTIONS}
                            canEdit={canEdit}
                            onChange={(val) =>
                              updateCareer.mutate({
                                id: c.id,
                                status: val as CareerStatus,
                              })
                            }
                          />
                        </td>
                        <td>
                          <div className="flex items-center justify-end gap-0.5">
                            {canEdit && (
                              <RowIconAction
                                label={`Edit ${c.title}`}
                                onClick={() => {
                                  setEditingCareer(c);
                                  setShowCareerDialog(true);
                                }}
                              >
                                <Pencil className="h-3.5 w-3.5" />
                              </RowIconAction>
                            )}
                            {canDelete && (
                              <RowIconAction
                                label={`Delete ${c.title}`}
                                danger
                                onClick={() => setDeleteCareerTarget(c)}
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
              showing={filteredCareers.length}
              total={careers.length}
              noun="career posts"
            />
          </>
        ))}

      {/* Tab 2: All Applicants */}
      {tab === "applicants" &&
        (appsLoading ? (
          <p className="text-xs text-slate-500 py-14 text-center">
            Loading applicants...
          </p>
        ) : filteredApplications.length === 0 ? (
          <p className="text-xs text-slate-500 py-14 text-center">
            No applications found.
          </p>
        ) : (
          <>
            <div
              tabIndex={0}
              role="region"
              aria-label="Job applicants table"
              className="crm-table-wrapper"
            >
              <table className="crm-table">
                <thead>
                  <tr>
                    <th>Applicant</th>
                    <th>Applied Role</th>
                    <th>Working Rights</th>
                    <th>Clearance</th>
                    <th>Applied</th>
                    <th>Status</th>
                    <th className="text-right">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredApplications.map((app) => {
                    const fullName = `${app.first_name} ${app.last_name}`.trim();
                    return (
                      <tr key={app.id}>
                        <td>
                          <div className="flex items-center gap-2.5 min-w-0 max-w-[230px]">
                            <AvatarBadge name={fullName} />
                            <div className="min-w-0 flex flex-col">
                              <span className="crm-cell-truncate font-semibold text-slate-900 dark:text-white">
                                {fullName}
                              </span>
                              <span className="crm-cell-truncate text-[11px] text-slate-500 dark:text-slate-400">
                                {app.email}
                              </span>
                            </div>
                          </div>
                        </td>
                        <td>
                          <span className="crm-cell-truncate max-w-[210px] font-medium text-slate-800 dark:text-slate-200">
                            {app.career?.title ?? "—"}
                          </span>
                        </td>
                        <td className="text-slate-600 dark:text-slate-300">
                          <span className="crm-cell-truncate max-w-[160px]">
                            {app.working_rights}
                          </span>
                        </td>
                        <td className="text-slate-500 dark:text-slate-400">
                          {app.security_clearance || "—"}
                        </td>
                        <td className="text-slate-500 whitespace-nowrap tabular-nums">
                          {new Date(app.created_at).toLocaleDateString("en-US", {
                            month: "short",
                            day: "2-digit",
                            year: "numeric",
                          })}
                        </td>
                        <td>
                          <StatusPillSelect
                            value={app.status}
                            options={APPLICATION_STATUS_OPTIONS}
                            canEdit={canEdit}
                            onChange={(val) =>
                              updateAppStatus.mutate({
                                id: app.id,
                                status: val as ApplicationStatus,
                              })
                            }
                          />
                        </td>
                        <td>
                          <div className="flex items-center justify-end gap-0.5">
                            <RowIconAction
                              label={`Download ${fullName}'s CV`}
                              onClick={() => handleDownloadCv(app)}
                            >
                              <FileDown className="h-3.5 w-3.5" />
                            </RowIconAction>
                            {canDelete && (
                              <RowIconAction
                                label={`Delete ${fullName}'s application`}
                                danger
                                onClick={() => setDeleteAppTarget(app)}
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
              showing={filteredApplications.length}
              total={applications.length}
              noun="applicants"
            />
          </>
        ))}

      {/* Tab 3: Departments */}
      {tab === "departments" &&
        (deptLoading ? (
          <p className="text-xs text-slate-500 py-14 text-center">
            Loading departments...
          </p>
        ) : (
          <>
            <div
              tabIndex={0}
              role="region"
              aria-label="Career departments table"
              className="crm-table-wrapper"
            >
              <table className="crm-table">
                <thead>
                  <tr>
                    <th>Department</th>
                    <th>Slug</th>
                    <th>Career Posts</th>
                    <th>Status</th>
                    <th className="text-right">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {departments
                    .filter((d) => !q || d.name.toLowerCase().includes(q))
                    .map((d) => (
                      <tr key={d.id}>
                        <td className="font-semibold text-slate-900 dark:text-white">
                          {d.name}
                        </td>
                        <td className="font-mono text-xs text-slate-500">
                          {d.slug}
                        </td>
                        <td className="tabular-nums text-slate-600 dark:text-slate-300">
                          {postsCountByDept.get(d.id) ?? 0}
                        </td>
                        <td>
                          <StatusPillSelect
                            value={d.is_active ? "active" : "inactive"}
                            options={ACTIVE_STATUS_OPTIONS}
                            canEdit={canEdit}
                            onChange={(val) =>
                              updateDept.mutate({
                                id: d.id,
                                is_active: val === "active",
                              })
                            }
                          />
                        </td>
                        <td>
                          <div className="flex items-center justify-end gap-0.5">
                            {canEdit && (
                              <RowIconAction
                                label={`Edit ${d.name}`}
                                onClick={() =>
                                  setLookupModal({
                                    open: true,
                                    kind: "department",
                                    item: d,
                                  })
                                }
                              >
                                <Pencil className="h-3.5 w-3.5" />
                              </RowIconAction>
                            )}
                            {canDelete && (
                              <RowIconAction
                                label={`Delete ${d.name}`}
                                danger
                                onClick={() => setDeleteDeptTarget(d)}
                              >
                                <Trash2 className="h-3.5 w-3.5" />
                              </RowIconAction>
                            )}
                          </div>
                        </td>
                      </tr>
                    ))}
                </tbody>
              </table>
            </div>
            <TableFooter
              showing={departments.length}
              total={departments.length}
              noun="departments"
            />
          </>
        ))}

      {/* Tab 4: Employment Types */}
      {tab === "types" &&
        (typesLoading ? (
          <p className="text-xs text-slate-500 py-14 text-center">
            Loading employment types...
          </p>
        ) : (
          <>
            <div
              tabIndex={0}
              role="region"
              aria-label="Employment types table"
              className="crm-table-wrapper"
            >
              <table className="crm-table">
                <thead>
                  <tr>
                    <th>Employment Type</th>
                    <th>Slug</th>
                    <th>Career Posts</th>
                    <th>Status</th>
                    <th className="text-right">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {employmentTypes
                    .filter((t) => !q || t.name.toLowerCase().includes(q))
                    .map((t) => (
                      <tr key={t.id}>
                        <td className="font-semibold text-slate-900 dark:text-white">
                          {t.name}
                        </td>
                        <td className="font-mono text-xs text-slate-500">
                          {t.slug}
                        </td>
                        <td className="tabular-nums text-slate-600 dark:text-slate-300">
                          {postsCountByType.get(t.id) ?? 0}
                        </td>
                        <td>
                          <StatusPillSelect
                            value={t.is_active ? "active" : "inactive"}
                            options={ACTIVE_STATUS_OPTIONS}
                            canEdit={canEdit}
                            onChange={(val) =>
                              updateType.mutate({
                                id: t.id,
                                is_active: val === "active",
                              })
                            }
                          />
                        </td>
                        <td>
                          <div className="flex items-center justify-end gap-0.5">
                            {canEdit && (
                              <RowIconAction
                                label={`Edit ${t.name}`}
                                onClick={() =>
                                  setLookupModal({
                                    open: true,
                                    kind: "employment_type",
                                    item: t,
                                  })
                                }
                              >
                                <Pencil className="h-3.5 w-3.5" />
                              </RowIconAction>
                            )}
                            {canDelete && (
                              <RowIconAction
                                label={`Delete ${t.name}`}
                                danger
                                onClick={() => setDeleteTypeTarget(t)}
                              >
                                <Trash2 className="h-3.5 w-3.5" />
                              </RowIconAction>
                            )}
                          </div>
                        </td>
                      </tr>
                    ))}
                </tbody>
              </table>
            </div>
            <TableFooter
              showing={employmentTypes.length}
              total={employmentTypes.length}
              noun="employment types"
            />
          </>
        ))}

      {/* Dialogs */}
      <CareerDialog
        open={showCareerDialog}
        career={editingCareer}
        departments={departments}
        employmentTypes={employmentTypes}
        onClose={() => {
          setShowCareerDialog(false);
          setEditingCareer(null);
        }}
      />

      <LookupDialog
        open={lookupModal.open}
        kind={lookupModal.kind}
        item={lookupModal.item}
        nextOrder={
          lookupModal.kind === "department"
            ? departments.length + 1
            : employmentTypes.length + 1
        }
        onClose={() =>
          setLookupModal((prev) => ({ ...prev, open: false, item: null }))
        }
      />

      <ApplicantsDialog
        career={applicantsCareer}
        canEdit={canEdit}
        canDelete={canDelete}
        onClose={() => setApplicantsCareer(null)}
      />

      <ConfirmDeleteModal
        open={Boolean(deleteCareerTarget)}
        title="Delete Career Post"
        description={`Are you sure you want to delete "${deleteCareerTarget?.title ?? ""}" and all associated applications?`}
        isPending={deleteCareer.isPending}
        onConfirm={async () => {
          if (!deleteCareerTarget) return;
          await deleteCareer.mutateAsync(deleteCareerTarget.id);
          setDeleteCareerTarget(null);
        }}
        onCancel={() => setDeleteCareerTarget(null)}
      />

      <ConfirmDeleteModal
        open={Boolean(deleteDeptTarget)}
        title="Delete Department"
        description={`Delete department "${deleteDeptTarget?.name ?? ""}"? Career posts in this department will remain unassigned.`}
        isPending={deleteDept.isPending}
        onConfirm={async () => {
          if (!deleteDeptTarget) return;
          await deleteDept.mutateAsync(deleteDeptTarget.id);
          setDeleteDeptTarget(null);
        }}
        onCancel={() => setDeleteDeptTarget(null)}
      />

      <ConfirmDeleteModal
        open={Boolean(deleteTypeTarget)}
        title="Delete Employment Type"
        description={`Delete employment type "${deleteTypeTarget?.name ?? ""}"? Career posts with this type will remain unassigned.`}
        isPending={deleteType.isPending}
        onConfirm={async () => {
          if (!deleteTypeTarget) return;
          await deleteType.mutateAsync(deleteTypeTarget.id);
          setDeleteTypeTarget(null);
        }}
        onCancel={() => setDeleteTypeTarget(null)}
      />

      <ConfirmDeleteModal
        open={Boolean(deleteAppTarget)}
        title="Delete Application"
        description={`Delete application from "${deleteAppTarget ? `${deleteAppTarget.first_name} ${deleteAppTarget.last_name}` : ""}" and remove their uploaded CV?`}
        isPending={deleteApp.isPending}
        onConfirm={async () => {
          if (!deleteAppTarget) return;
          await deleteApp.mutateAsync(deleteAppTarget);
          setDeleteAppTarget(null);
        }}
        onCancel={() => setDeleteAppTarget(null)}
      />
    </CrmShell>
  );
}
