"use client";

import React, { useState } from "react";
import Link from "next/link";
import { CrmShell } from "@/components/layout/crm-shell";
import {
  useProjects,
  useUpdateProject,
  useDeleteProject,
  type Project,
  type ProjectStatus,
} from "@/hooks/use-projects";
import { usePermissions } from "@/hooks/use-permissions";
import { useQuery } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { ConfirmDeleteModal } from "@/components/ui/confirm-delete-modal";
import {
  AvatarBadge,
  RowIconAction,
  StatusPillSelect,
  TableFooter,
  type StatusOption,
} from "@/components/ui/table-badges";
import { CreateProjectDialog } from "./create-project-dialog";
import { ArrowUpRight, Calendar, Plus, Search, Trash2 } from "lucide-react";

const STATUS_FILTERS: { label: string; value: string }[] = [
  { label: "All", value: "all" },
  { label: "Planning", value: "planning" },
  { label: "In Progress", value: "in_progress" },
  { label: "Review", value: "review" },
  { label: "Completed", value: "completed" },
  { label: "On Hold", value: "on_hold" },
];

const PROJECT_STATUS_OPTIONS: StatusOption[] = [
  { value: "planning", label: "Planning", tone: "neutral" },
  { value: "in_progress", label: "In Progress", tone: "orange" },
  { value: "review", label: "Review", tone: "blue" },
  { value: "completed", label: "Completed", tone: "emerald" },
  { value: "on_hold", label: "On Hold", tone: "amber" },
];

function SegmentedProgress({ done, total }: { done: number; total: number }) {
  const segments = 10;
  const filled = total > 0 ? Math.round((done / total) * segments) : 0;
  return (
    <div className="flex items-center gap-2">
      <div className="flex items-center gap-0.5" aria-hidden="true">
        {Array.from({ length: segments }).map((_, i) => (
          <span
            key={i}
            className={`h-3 w-1 rounded-[1px] ${
              i < filled
                ? filled >= 8
                  ? "bg-emerald-500"
                  : "bg-[#f97316]"
                : "bg-slate-200 dark:bg-slate-700"
            }`}
          />
        ))}
      </div>
      <span className="px-1.5 py-0.5 rounded border border-slate-200 dark:border-slate-700 text-[10px] font-semibold text-slate-600 dark:text-slate-300 tabular-nums">
        {done}/{total}
      </span>
    </div>
  );
}

export function ProjectsClient() {
  const { can } = usePermissions();
  const canCreate = can("projects", "create");
  const canEdit = can("projects", "edit");
  const canDelete = can("projects", "delete");

  const [statusFilter, setStatusFilter] = useState("all");
  const [search, setSearch] = useState("");
  const [showCreate, setShowCreate] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<Project | null>(null);

  const { data: allProjects = [] } = useProjects("all");
  const { data: projects = [], isLoading, error } = useProjects(statusFilter);
  const updateProject = useUpdateProject();
  const deleteProject = useDeleteProject();

  const { data: teamMembers = [] } = useQuery<
    { id: string; full_name: string }[]
  >({
    queryKey: ["team-basic"],
    queryFn: async () => {
      const res = await fetch("/api/team");
      if (!res.ok) return [];
      return (await res.json()).members ?? [];
    },
  });

  const filtered = projects.filter((p) => {
    if (!search.trim()) return true;
    const q = search.toLowerCase();
    return (
      p.name.toLowerCase().includes(q) ||
      (p.client?.company_name ?? "").toLowerCase().includes(q)
    );
  });

  const inProgressCount = allProjects.filter(
    (p) => p.status === "in_progress"
  ).length;
  const reviewCount = allProjects.filter((p) => p.status === "review").length;
  const completedCount = allProjects.filter(
    (p) => p.status === "completed"
  ).length;

  return (
    <CrmShell
      title="Projects"
      count={allProjects.length}
      fullBleed
      headerActions={
        canCreate ? (
          <Button onClick={() => setShowCreate(true)}>
            <Plus className="h-3.5 w-3.5" />
            <span>New Project</span>
          </Button>
        ) : undefined
      }
    >
      {/* Top Metric Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 divide-y sm:divide-y-0 sm:divide-x divide-slate-200/80 dark:divide-slate-800 border-b border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-950">
        <div className="px-5 py-4">
          <p className="text-xs text-slate-500">Total Projects</p>
          <p className="text-2xl font-bold text-slate-900 dark:text-white mt-1 tabular-nums">
            {allProjects.length}
          </p>
        </div>
        <div className="px-5 py-4">
          <p className="text-xs text-slate-500">In Progress</p>
          <p className="text-2xl font-bold text-[#ea580c] dark:text-orange-400 mt-1 tabular-nums">
            {inProgressCount}
          </p>
        </div>
        <div className="px-5 py-4">
          <p className="text-xs text-slate-500">In Review</p>
          <p className="text-2xl font-bold text-blue-600 dark:text-blue-400 mt-1 tabular-nums">
            {reviewCount}
          </p>
        </div>
        <div className="px-5 py-4">
          <p className="text-xs text-slate-500">Completed</p>
          <p className="text-2xl font-bold text-emerald-600 dark:text-emerald-400 mt-1 tabular-nums">
            {completedCount}
          </p>
        </div>
      </div>

      {/* Underline Status Tabs */}
      <div
        role="tablist"
        aria-label="Filter projects by status"
        className="crm-tablist px-4 sm:px-6 bg-white dark:bg-slate-950"
      >
        {STATUS_FILTERS.map((f) => (
          <button
            key={f.value}
            type="button"
            role="tab"
            aria-selected={statusFilter === f.value}
            onClick={() => setStatusFilter(f.value)}
            className="crm-tab"
          >
            {f.label}
          </button>
        ))}
      </div>

      {/* Toolbar */}
      <div className="px-4 sm:px-6 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-950">
        <div className="relative w-full sm:w-72">
          <Search className="h-3.5 w-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <Input
            placeholder="Search projects or clients..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="pl-8 h-8 text-xs bg-slate-50 dark:bg-slate-900"
          />
        </div>
        {canCreate && (
          <Button variant="soft" size="sm" onClick={() => setShowCreate(true)}>
            <Plus className="h-3.5 w-3.5" />
            <span>Add Project</span>
          </Button>
        )}
      </div>

      {/* Table */}
      {isLoading ? (
        <p className="text-xs text-slate-500 py-14 text-center">
          Loading projects...
        </p>
      ) : error ? (
        <p className="text-xs text-red-500 py-14 text-center">
          Could not load projects. Make sure you ran{" "}
          <code className="font-mono">0010_projects_tasks_rls.sql</code>.
        </p>
      ) : filtered.length === 0 ? (
        <p className="text-xs text-slate-500 py-14 text-center">
          No projects found.
        </p>
      ) : (
        <>
          <div
            tabIndex={0}
            role="region"
            aria-label="Projects table"
            className="crm-table-wrapper"
          >
            <table className="crm-table">
              <thead>
                <tr>
                  <th>Project</th>
                  <th>Client</th>
                  <th>Manager</th>
                  <th>Progress</th>
                  <th>Deadline</th>
                  <th>Status</th>
                  <th className="text-right">Actions</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((p) => {
                  const totalTasks = p.tasks?.length ?? 0;
                  const doneTasks =
                    p.tasks?.filter((t) => t.status === "done").length ?? 0;

                  return (
                    <tr key={p.id}>
                      <td>
                        <Link
                          href={`/projects/${p.id}`}
                          className="inline-flex items-center gap-2.5 group min-w-0 max-w-[240px]"
                        >
                          <AvatarBadge name={p.name} />
                          <span className="crm-cell-truncate font-semibold text-slate-900 dark:text-white group-hover:text-[#f97316] transition-colors">
                            {p.name}
                          </span>
                        </Link>
                      </td>
                      <td className="text-slate-700 dark:text-slate-300 font-medium">
                        <span className="crm-cell-truncate max-w-[180px]">
                          {p.client?.company_name ?? "Client"}
                        </span>
                      </td>
                      <td>
                        {p.manager?.full_name ? (
                          <div className="inline-flex items-center gap-2 min-w-0 max-w-[160px]">
                            <AvatarBadge name={p.manager.full_name} size="sm" />
                            <span className="crm-cell-truncate text-slate-700 dark:text-slate-300 font-medium">
                              {p.manager.full_name}
                            </span>
                          </div>
                        ) : (
                          <span className="text-xs text-slate-400">
                            Unassigned
                          </span>
                        )}
                      </td>
                      <td>
                        <SegmentedProgress done={doneTasks} total={totalTasks} />
                      </td>
                      <td className="whitespace-nowrap tabular-nums">
                        {p.deadline ? (
                          <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded bg-orange-50/90 dark:bg-orange-500/15 text-[#ea580c] dark:text-orange-400 text-[11px] font-medium">
                            <Calendar className="h-3 w-3 shrink-0" />
                            <span>{p.deadline}</span>
                          </span>
                        ) : (
                          <span className="text-slate-400">—</span>
                        )}
                      </td>
                      <td>
                        <StatusPillSelect
                          value={p.status}
                          options={PROJECT_STATUS_OPTIONS}
                          canEdit={canEdit}
                          onChange={(val) =>
                            updateProject.mutate({
                              id: p.id,
                              status: val as ProjectStatus,
                            })
                          }
                        />
                      </td>
                      <td>
                        <div className="flex items-center justify-end gap-1">
                          <Link
                            href={`/projects/${p.id}`}
                            className="inline-flex items-center gap-1 h-7 px-2 rounded text-xs font-medium text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
                          >
                            <span>Board</span>
                            <ArrowUpRight className="h-3.5 w-3.5" />
                          </Link>
                          {canDelete && (
                            <RowIconAction
                              label={`Delete ${p.name}`}
                              danger
                              onClick={() => setDeleteTarget(p)}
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
            showing={filtered.length}
            total={allProjects.length}
            noun="projects"
          />
        </>
      )}

      <CreateProjectDialog
        open={showCreate}
        teamMembers={teamMembers}
        onClose={() => setShowCreate(false)}
      />

      <ConfirmDeleteModal
        open={Boolean(deleteTarget)}
        title="Delete Project"
        description={`Are you sure you want to delete "${deleteTarget?.name ?? ""}" and all its tasks?`}
        isPending={deleteProject.isPending}
        onConfirm={async () => {
          if (!deleteTarget) return;
          await deleteProject.mutateAsync(deleteTarget.id);
          setDeleteTarget(null);
        }}
        onCancel={() => setDeleteTarget(null)}
      />
    </CrmShell>
  );
}
