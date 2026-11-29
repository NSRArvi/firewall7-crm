"use client";

import React, { useState } from "react";
import { CrmShell } from "@/components/layout/crm-shell";
import {
  useQuotations,
  useUpdateQuotationStatus,
  useDeleteQuotation,
  useSendQuotationEmail,
  type Quotation,
  type QuotationStatus,
} from "@/hooks/use-quotations";
import { usePermissions } from "@/hooks/use-permissions";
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
import { CreateQuotationDialog } from "./create-quotation-dialog";
import { ViewQuotationDialog } from "./view-quotation-dialog";
import { downloadQuotationPdf } from "@/lib/quotation-pdf";
import { Eye, FileDown, Mail, Pencil, Plus, Search, Trash2 } from "lucide-react";

const STATUS_FILTERS: { label: string; value: string }[] = [
  { label: "All", value: "all" },
  { label: "Draft", value: "draft" },
  { label: "Sent", value: "sent" },
  { label: "Approved", value: "approved" },
  { label: "Rejected", value: "rejected" },
  { label: "Expired", value: "expired" },
];

const QUOTATION_STATUS_OPTIONS: StatusOption[] = [
  { value: "draft", label: "Draft", tone: "neutral" },
  { value: "sent", label: "Sent", tone: "blue" },
  { value: "approved", label: "Approved", tone: "emerald" },
  { value: "rejected", label: "Rejected", tone: "red" },
  { value: "expired", label: "Expired", tone: "amber" },
];

export function QuotationsClient() {
  const { can } = usePermissions();
  const canCreate = can("quotations", "create");
  const canEdit = can("quotations", "edit");
  const canDelete = can("quotations", "delete");

  const [statusFilter, setStatusFilter] = useState("all");
  const [search, setSearch] = useState("");
  const [showCreate, setShowCreate] = useState(false);
  const [editingQuotation, setEditingQuotation] = useState<Quotation | null>(
    null
  );
  const [viewingQuotation, setViewingQuotation] = useState<Quotation | null>(
    null
  );
  const [deleteTarget, setDeleteTarget] = useState<Quotation | null>(null);

  const { data: allQuotations = [] } = useQuotations("all");
  const {
    data: quotations = [],
    isLoading,
    error,
  } = useQuotations(statusFilter);
  const updateStatus = useUpdateQuotationStatus();
  const deleteQuotation = useDeleteQuotation();
  const sendEmail = useSendQuotationEmail();

  const filtered = quotations.filter((q) => {
    if (!search.trim()) return true;
    const term = search.toLowerCase();
    return (
      q.quote_number.toLowerCase().includes(term) ||
      (q.client?.company_name ?? "").toLowerCase().includes(term)
    );
  });

  const totalValue = allQuotations.reduce(
    (sum, q) => sum + Number(q.total || 0),
    0
  );
  const draftCount = allQuotations.filter((q) => q.status === "draft").length;
  const sentCount = allQuotations.filter((q) => q.status === "sent").length;
  const approvedCount = allQuotations.filter(
    (q) => q.status === "approved"
  ).length;

  return (
    <CrmShell
      title="Quotations"
      count={allQuotations.length}
      fullBleed
      headerActions={
        canCreate ? (
          <Button onClick={() => setShowCreate(true)}>
            <Plus className="h-3.5 w-3.5" />
            <span>New Quotation</span>
          </Button>
        ) : undefined
      }
    >
      {/* Top Metric Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 divide-y sm:divide-y-0 sm:divide-x divide-slate-200/80 dark:divide-slate-800 border-b border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-950">
        <div className="px-5 py-4">
          <p className="text-xs text-slate-500">Total Proposed</p>
          <p className="text-2xl font-bold text-slate-900 dark:text-white mt-1 tabular-nums">
            ${totalValue.toLocaleString()}
          </p>
        </div>
        <div className="px-5 py-4">
          <p className="text-xs text-slate-500">Drafts</p>
          <p className="text-2xl font-bold text-slate-900 dark:text-white mt-1 tabular-nums">
            {draftCount}
          </p>
        </div>
        <div className="px-5 py-4">
          <p className="text-xs text-slate-500">Sent to Clients</p>
          <p className="text-2xl font-bold text-slate-900 dark:text-white mt-1 tabular-nums">
            {sentCount}
          </p>
        </div>
        <div className="px-5 py-4">
          <p className="text-xs text-slate-500">Approved</p>
          <p className="text-2xl font-bold text-emerald-600 dark:text-emerald-400 mt-1 tabular-nums">
            {approvedCount}
          </p>
        </div>
      </div>

      {/* Underline Status Tabs */}
      <div
        role="tablist"
        aria-label="Filter quotations by status"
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
            placeholder="Search quote number or client..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="pl-8 h-8 text-xs bg-slate-50 dark:bg-slate-900"
          />
        </div>
        {canCreate && (
          <Button variant="soft" size="sm" onClick={() => setShowCreate(true)}>
            <Plus className="h-3.5 w-3.5" />
            <span>Create Quotation</span>
          </Button>
        )}
      </div>

      {/* Table */}
      {isLoading ? (
        <p className="text-xs text-slate-500 py-14 text-center">
          Loading quotations...
        </p>
      ) : error ? (
        <p className="text-xs text-red-500 py-14 text-center">
          Could not load quotations. Make sure you ran{" "}
          <code className="font-mono">0008_quotations_rls.sql</code>.
        </p>
      ) : filtered.length === 0 ? (
        <p className="text-xs text-slate-500 py-14 text-center">
          No quotations found.
        </p>
      ) : (
        <>
          <div
            tabIndex={0}
            role="region"
            aria-label="Quotations table"
            className="crm-table-wrapper"
          >
            <table className="crm-table">
              <thead>
                <tr>
                  <th>Quote #</th>
                  <th>Client</th>
                  <th>Total</th>
                  <th>Valid Until</th>
                  <th>Status</th>
                  <th className="text-right">Actions</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((q) => {
                  const clientName = q.client?.company_name ?? "Client";
                  return (
                    <tr key={q.id}>
                      <td>
                        <button
                          type="button"
                          onClick={() => setViewingQuotation(q)}
                          className="font-mono text-xs font-semibold px-2 py-0.5 rounded bg-slate-100/90 dark:bg-slate-800/80 text-slate-800 dark:text-slate-200 hover:bg-orange-50 hover:text-[#ea580c] dark:hover:bg-orange-500/15 dark:hover:text-orange-400 transition-colors cursor-pointer whitespace-nowrap"
                        >
                          {q.quote_number}
                        </button>
                      </td>
                      <td>
                        <div className="inline-flex items-center gap-2.5 min-w-0 max-w-[220px]">
                          <AvatarBadge name={clientName} size="sm" />
                          <span className="crm-cell-truncate font-medium text-slate-800 dark:text-slate-200">
                            {clientName}
                          </span>
                        </div>
                      </td>
                      <td className="font-semibold text-slate-900 dark:text-white tabular-nums whitespace-nowrap">
                        ${Number(q.total).toLocaleString()}
                      </td>
                      <td className="text-slate-500 dark:text-slate-400 whitespace-nowrap tabular-nums">
                        {q.valid_until || "—"}
                      </td>
                      <td>
                        <StatusPillSelect
                          value={q.status}
                          options={QUOTATION_STATUS_OPTIONS}
                          canEdit={canEdit}
                          onChange={(val) =>
                            updateStatus.mutate({
                              id: q.id,
                              status: val as QuotationStatus,
                            })
                          }
                        />
                      </td>
                      <td>
                        <div className="flex items-center justify-end gap-0.5">
                          <RowIconAction
                            label={`View ${q.quote_number}`}
                            onClick={() => setViewingQuotation(q)}
                          >
                            <Eye className="h-3.5 w-3.5" />
                          </RowIconAction>
                          {canEdit && (
                            <RowIconAction
                              label={`Edit ${q.quote_number}`}
                              onClick={() => {
                                setEditingQuotation(q);
                                setShowCreate(true);
                              }}
                            >
                              <Pencil className="h-3.5 w-3.5" />
                            </RowIconAction>
                          )}
                          {canEdit && (
                            <RowIconAction
                              label={`Email ${q.quote_number} to client`}
                              disabled={sendEmail.isPending}
                              onClick={() => sendEmail.mutate(q.id)}
                            >
                              <Mail className="h-3.5 w-3.5" />
                            </RowIconAction>
                          )}
                          <RowIconAction
                            label={`Download ${q.quote_number} PDF`}
                            onClick={() => downloadQuotationPdf(q)}
                          >
                            <FileDown className="h-3.5 w-3.5" />
                          </RowIconAction>
                          {canDelete && (
                            <RowIconAction
                              label={`Delete ${q.quote_number}`}
                              danger
                              onClick={() => setDeleteTarget(q)}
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
            total={allQuotations.length}
            noun="quotations"
          />
        </>
      )}

      <CreateQuotationDialog
        open={showCreate}
        quotation={editingQuotation}
        onClose={() => {
          setShowCreate(false);
          setEditingQuotation(null);
        }}
      />

      <ViewQuotationDialog
        quotation={viewingQuotation}
        canEdit={canEdit}
        onClose={() => setViewingQuotation(null)}
      />

      <ConfirmDeleteModal
        open={Boolean(deleteTarget)}
        title="Delete Quotation"
        description={`Are you sure you want to delete "${deleteTarget?.quote_number ?? ""}"?`}
        isPending={deleteQuotation.isPending}
        onConfirm={async () => {
          if (!deleteTarget) return;
          await deleteQuotation.mutateAsync(deleteTarget.id);
          setDeleteTarget(null);
        }}
        onCancel={() => setDeleteTarget(null)}
      />
    </CrmShell>
  );
}
