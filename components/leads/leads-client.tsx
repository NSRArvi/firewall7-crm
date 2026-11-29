"use client";

import React, { useState } from "react";
import { CrmShell } from "@/components/layout/crm-shell";
import {
  useLeads,
  useUpdateLead,
  useDeleteLead,
  type Lead,
  type LeadStatus,
} from "@/hooks/use-leads";
import { usePermissions } from "@/hooks/use-permissions";
import { useQuery } from "@tanstack/react-query";
import {
  Plus,
  Calendar,
  Trash2,
  Search,
  Download,
  Eye,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Checkbox } from "@/components/ui/checkbox";
import { ConfirmDeleteModal } from "@/components/ui/confirm-delete-modal";
import {
  AvatarBadge,
  RowIconAction,
  StatusPillSelect,
  TableFooter,
  type StatusOption,
} from "@/components/ui/table-badges";
import { LeadDetailDialog } from "./lead-detail-dialog";
import { CreateLeadDialog } from "./create-lead-dialog";

const STATUS_FILTERS: { label: string; value: string }[] = [
  { label: "All", value: "all" },
  { label: "New", value: "new" },
  { label: "Contacted", value: "contacted" },
  { label: "Proposal Sent", value: "proposal_sent" },
  { label: "Won", value: "won" },
  { label: "Lost", value: "lost" },
];

const LEAD_STATUS_OPTIONS: StatusOption[] = [
  { value: "new", label: "New", tone: "blue" },
  { value: "contacted", label: "Contacted", tone: "amber" },
  { value: "proposal_sent", label: "Proposal Sent", tone: "purple" },
  { value: "won", label: "Won", tone: "emerald" },
  { value: "lost", label: "Lost", tone: "neutral" },
];

function MiniSparkline({ points }: { points: string }) {
  return (
    <svg
      viewBox="0 0 80 28"
      className="w-20 h-7 shrink-0 text-[#f97316]"
      fill="none"
      aria-hidden="true"
    >
      <polyline
        points={points}
        stroke="currentColor"
        strokeWidth="1.75"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function LeadsClient() {
  const { can } = usePermissions();
  const canCreate = can("leads", "create");
  const canEdit = can("leads", "edit");
  const canDelete = can("leads", "delete");

  const [statusFilter, setStatusFilter] = useState("all");
  const [search, setSearch] = useState("");
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [selectedLeadId, setSelectedLeadId] = useState<string | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Lead | null>(null);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [confirmBulkDelete, setConfirmBulkDelete] = useState(false);

  const { data: allLeads = [] } = useLeads("all");
  const { data: leads = [], isLoading, error } = useLeads(statusFilter);
  const selectedLead = leads.find((l) => l.id === selectedLeadId) ?? null;
  const updateLead = useUpdateLead();
  const deleteLead = useDeleteLead();

  const { data: teamMembers = [] } = useQuery<
    { id: string; full_name: string }[]
  >({
    queryKey: ["team-basic"],
    queryFn: async () => {
      const res = await fetch("/api/team");
      if (!res.ok) return [];
      const json = await res.json();
      return json.members ?? [];
    },
  });

  const filteredLeads = leads.filter((l) => {
    if (!search.trim()) return true;
    const q = search.toLowerCase();
    return (
      l.full_name.toLowerCase().includes(q) ||
      l.email.toLowerCase().includes(q) ||
      (l.company_name ?? "").toLowerCase().includes(q) ||
      (l.topic ?? "").toLowerCase().includes(q)
    );
  });

  const allSelected =
    filteredLeads.length > 0 &&
    filteredLeads.every((l) => selectedIds.includes(l.id));

  const toggleAll = () => {
    if (allSelected) {
      setSelectedIds([]);
    } else {
      setSelectedIds(filteredLeads.map((l) => l.id));
    }
  };

  const toggleOne = (id: string) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const exportCsv = () => {
    const header = ["Name", "Company", "Email", "Status", "Source", "Created"];
    const rows = filteredLeads.map((l) => [
      `"${l.full_name.replace(/"/g, '""')}"`,
      `"${(l.company_name ?? "").replace(/"/g, '""')}"`,
      l.email,
      l.status,
      l.source,
      l.created_at.slice(0, 10),
    ]);
    const csv = [header.join(","), ...rows.map((r) => r.join(","))].join("\n");
    const blob = new Blob([csv], { type: "text/csv" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `firewall7-leads-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const newCount = allLeads.filter((l) => l.status === "new").length;
  const contactedCount = allLeads.filter((l) => l.status === "contacted").length;
  const proposalCount = allLeads.filter((l) => l.status === "proposal_sent").length;
  const wonCount = allLeads.filter((l) => l.status === "won").length;
  const winRate =
    allLeads.length > 0 ? Math.round((wonCount / allLeads.length) * 100) : 0;

  return (
    <CrmShell
      title="Leads"
      count={allLeads.length}
      fullBleed
      headerActions={
        canCreate ? (
          <Button onClick={() => setShowCreateModal(true)}>
            <Plus className="h-3.5 w-3.5" />
            <span>Add Lead</span>
          </Button>
        ) : undefined
      }
    >
      {/* Top 4-Column KPI Metric Strip (Image 1 layout) */}
      <div className="grid grid-cols-2 lg:grid-cols-4 divide-y sm:divide-y-0 sm:divide-x divide-slate-200/80 dark:divide-slate-800 border-b border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-950">
        <div className="px-5 py-4 flex items-center justify-between gap-3">
          <div>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              New Leads
            </p>
            <div className="flex items-baseline gap-2 mt-1">
              <span className="text-2xl font-bold text-slate-900 dark:text-white tabular-nums">
                {newCount}
              </span>
              <span className="text-[11px] font-semibold text-emerald-600 dark:text-emerald-400">
                Active
              </span>
            </div>
          </div>
          <MiniSparkline points="2,22 14,16 26,18 40,10 54,14 68,6 78,8" />
        </div>

        <div className="px-5 py-4 flex items-center justify-between gap-3">
          <div>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Contacted
            </p>
            <div className="flex items-baseline gap-2 mt-1">
              <span className="text-2xl font-bold text-slate-900 dark:text-white tabular-nums">
                {contactedCount}
              </span>
              <span className="text-[11px] font-semibold text-blue-600 dark:text-blue-400">
                In Progress
              </span>
            </div>
          </div>
          <MiniSparkline points="2,20 16,18 30,12 44,15 58,9 70,11 78,7" />
        </div>

        <div className="px-5 py-4 flex items-center justify-between gap-3">
          <div>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Proposal Sent
            </p>
            <div className="flex items-baseline gap-2 mt-1">
              <span className="text-2xl font-bold text-slate-900 dark:text-white tabular-nums">
                {proposalCount}
              </span>
              <span className="text-[11px] font-semibold text-amber-600 dark:text-amber-400">
                Pending
              </span>
            </div>
          </div>
          <MiniSparkline points="2,22 18,14 32,17 48,12 62,15 78,5" />
        </div>

        <div className="px-5 py-4 flex items-center justify-between gap-3">
          <div>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Won Leads
            </p>
            <div className="flex items-baseline gap-2 mt-1">
              <span className="text-2xl font-bold text-slate-900 dark:text-white tabular-nums">
                {wonCount}
              </span>
              <span className="text-[11px] font-semibold text-emerald-600 dark:text-emerald-400 tabular-nums">
                {winRate}% win rate
              </span>
            </div>
          </div>
          <MiniSparkline points="2,24 16,19 30,20 44,12 58,14 70,8 78,4" />
        </div>
      </div>

      {/* Underline Status Filter Tabs (Image 1 layout) */}
      <div
        role="tablist"
        aria-label="Filter leads by status"
        className="crm-tablist px-4 sm:px-6 bg-white dark:bg-slate-950"
      >
        {STATUS_FILTERS.map((f) => (
          <button
            key={f.value}
            type="button"
            role="tab"
            aria-selected={statusFilter === f.value}
            onClick={() => {
              setStatusFilter(f.value);
              setSelectedIds([]);
            }}
            className="crm-tab"
          >
            {f.label}
          </button>
        ))}
      </div>

      {/* Toolbar Row */}
      <div className="px-4 sm:px-6 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-950">
        <div className="relative w-full sm:w-72">
          <Search className="h-3.5 w-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <Input
            placeholder="Search leads, company, email..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="pl-8 h-8 text-xs bg-slate-50 dark:bg-slate-900"
          />
        </div>

        <div className="flex items-center gap-2">
          <Button variant="outline" size="sm" onClick={exportCsv}>
            <Download className="h-3.5 w-3.5" />
            <span>Export</span>
          </Button>
          {canCreate && (
            <Button
              variant="soft"
              size="sm"
              onClick={() => setShowCreateModal(true)}
            >
              <Plus className="h-3.5 w-3.5" />
              <span>Add Lead</span>
            </Button>
          )}
        </div>
      </div>

      {/* Full-Width Semantic Data Table */}
      {isLoading ? (
        <p className="text-xs text-slate-500 py-14 text-center">
          Loading leads...
        </p>
      ) : error ? (
        <div className="text-xs text-red-500 py-14 text-center">
          Could not load leads. Make sure you ran{" "}
          <code className="font-mono">0001_initial_schema.sql</code> in Supabase.
        </div>
      ) : filteredLeads.length === 0 ? (
        <p className="text-xs text-slate-500 py-14 text-center">
          No leads found for this filter.
        </p>
      ) : (
        <>
          <div
            tabIndex={0}
            role="region"
            aria-label="Leads directory table"
            className="crm-table-wrapper"
          >
            <table className="crm-table">
              <thead>
                <tr>
                  {canDelete && (
                    <th className="w-10">
                      <Checkbox
                        checked={allSelected}
                        onCheckedChange={toggleAll}
                        aria-label="Select all leads"
                      />
                    </th>
                  )}
                  <th>Lead</th>
                  <th>Company</th>
                  <th>Email</th>
                  <th>Status</th>
                  <th>Assignee</th>
                  <th>Source</th>
                  <th>Consultation</th>
                  <th>Created</th>
                  <th className="text-right">Actions</th>
                </tr>
              </thead>
              <tbody>
                {filteredLeads.map((lead) => {
                  const isSelected = selectedIds.includes(lead.id);
                  return (
                    <tr
                      key={lead.id}
                      data-selected={isSelected ? "true" : undefined}
                    >
                      {canDelete && (
                        <td>
                          <Checkbox
                            checked={isSelected}
                            onCheckedChange={() => toggleOne(lead.id)}
                            aria-label={`Select ${lead.full_name}`}
                          />
                        </td>
                      )}
                      <td>
                        <button
                          type="button"
                          onClick={() => setSelectedLeadId(lead.id)}
                          className="inline-flex items-center gap-2.5 text-left cursor-pointer group min-w-0 max-w-[230px]"
                        >
                          <AvatarBadge name={lead.full_name} />
                          <span className="min-w-0 flex flex-col">
                            <span className="crm-cell-truncate font-semibold text-slate-900 dark:text-white group-hover:text-[#f97316] transition-colors">
                              {lead.full_name}
                            </span>
                            {lead.job_title && (
                              <span className="crm-cell-truncate text-[11px] text-slate-500 dark:text-slate-400">
                                {lead.job_title}
                              </span>
                            )}
                          </span>
                        </button>
                      </td>
                      <td className="text-slate-700 dark:text-slate-300">
                        <span className="crm-cell-truncate max-w-[160px]">
                          {lead.company_name || (
                            <span className="text-slate-400">—</span>
                          )}
                        </span>
                      </td>
                      <td className="text-slate-500 dark:text-slate-400">
                        <span className="crm-cell-truncate max-w-[200px]">
                          {lead.email}
                        </span>
                      </td>
                      <td>
                        <StatusPillSelect
                          value={lead.status}
                          options={LEAD_STATUS_OPTIONS}
                          canEdit={canEdit}
                          onChange={(val) =>
                            updateLead.mutate({
                              id: lead.id,
                              status: val as LeadStatus,
                            })
                          }
                        />
                      </td>
                      <td>
                        {lead.assignee?.full_name ? (
                          <div className="inline-flex items-center gap-2 min-w-0 max-w-[160px]">
                            <AvatarBadge
                              name={lead.assignee.full_name}
                              size="sm"
                            />
                            <span className="crm-cell-truncate text-slate-700 dark:text-slate-300 font-medium">
                              {lead.assignee.full_name}
                            </span>
                          </div>
                        ) : (
                          <span className="text-xs text-slate-400">
                            Unassigned
                          </span>
                        )}
                      </td>
                      <td>
                        <span className="inline-flex px-2 py-0.5 rounded bg-slate-100/80 dark:bg-slate-800/80 text-slate-600 dark:text-slate-300 text-[11px] font-medium capitalize whitespace-nowrap">
                          {lead.source.replace("_", " ")}
                        </span>
                      </td>
                      <td className="whitespace-nowrap">
                        {lead.consultation_date ? (
                          <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded bg-orange-50/90 dark:bg-orange-500/15 text-[#ea580c] dark:text-orange-400 text-[11px] font-medium tabular-nums">
                            <Calendar className="h-3 w-3 shrink-0" />
                            <span>
                              {lead.consultation_date}{" "}
                              {lead.consultation_slot ?? ""}
                            </span>
                          </span>
                        ) : (
                          <span className="text-slate-400">—</span>
                        )}
                      </td>
                      <td className="text-slate-500 dark:text-slate-400 whitespace-nowrap tabular-nums">
                        {new Date(lead.created_at).toLocaleDateString("en-US", {
                          month: "short",
                          day: "2-digit",
                          year: "numeric",
                        })}
                      </td>
                      <td>
                        <div className="flex items-center justify-end gap-1">
                          <RowIconAction
                            label={`View ${lead.full_name} details`}
                            onClick={() => setSelectedLeadId(lead.id)}
                          >
                            <Eye className="h-3.5 w-3.5" />
                          </RowIconAction>
                          {canDelete && (
                            <RowIconAction
                              label={`Delete ${lead.full_name}`}
                              danger
                              onClick={() => setDeleteTarget(lead)}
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
            showing={filteredLeads.length}
            total={allLeads.length}
            noun="leads"
          />
        </>
      )}

      {/* Floating Bulk Action Bar (Image 1 style) */}
      {selectedIds.length > 0 && canDelete && (
        <div className="fixed bottom-5 left-1/2 -translate-x-1/2 z-40 flex items-center gap-3 px-4 py-2 rounded bg-slate-900 dark:bg-slate-800 text-white shadow-xl border border-slate-700 text-xs">
          <span className="font-medium tabular-nums">
            Selected: {selectedIds.length}
          </span>
          <span className="h-3.5 w-px bg-slate-700" />
          <button
            type="button"
            onClick={() => setConfirmBulkDelete(true)}
            className="inline-flex items-center gap-1.5 text-red-400 hover:text-red-300 font-medium cursor-pointer"
          >
            <Trash2 className="h-3.5 w-3.5" />
            <span>Delete</span>
          </button>
          <button
            type="button"
            onClick={() => setSelectedIds([])}
            className="px-2.5 py-1 rounded bg-white text-slate-900 font-semibold hover:bg-slate-100 cursor-pointer"
          >
            Discard
          </button>
        </div>
      )}

      <CreateLeadDialog
        open={showCreateModal}
        onClose={() => setShowCreateModal(false)}
      />

      <LeadDetailDialog
        lead={selectedLead}
        teamMembers={teamMembers}
        canEdit={canEdit}
        onClose={() => setSelectedLeadId(null)}
      />

      <ConfirmDeleteModal
        open={Boolean(deleteTarget)}
        title="Delete Lead"
        description={`Are you sure you want to delete "${deleteTarget?.full_name ?? ""}"? All associated activity logs will also be removed.`}
        isPending={deleteLead.isPending}
        onConfirm={async () => {
          if (!deleteTarget) return;
          await deleteLead.mutateAsync(deleteTarget.id);
          setSelectedIds((prev) => prev.filter((id) => id !== deleteTarget.id));
          setDeleteTarget(null);
        }}
        onCancel={() => setDeleteTarget(null)}
      />

      <ConfirmDeleteModal
        open={confirmBulkDelete}
        title={`Delete ${selectedIds.length} Leads`}
        description="Are you sure you want to delete the selected leads? This action cannot be undone."
        isPending={deleteLead.isPending}
        onConfirm={async () => {
          for (const id of selectedIds) {
            await deleteLead.mutateAsync(id);
          }
          setSelectedIds([]);
          setConfirmBulkDelete(false);
        }}
        onCancel={() => setConfirmBulkDelete(false)}
      />
    </CrmShell>
  );
}
