"use client";

import React, { useState } from "react";
import { CrmShell } from "@/components/layout/crm-shell";
import {
  useInvoices,
  useUpdateInvoiceStatus,
  useDeleteInvoice,
  type Invoice,
  type InvoiceStatus,
} from "@/hooks/use-invoices";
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
import { CreateInvoiceDialog } from "./create-invoice-dialog";
import { RecordPaymentDialog } from "./record-payment-dialog";
import { downloadInvoicePdf } from "@/lib/invoice-pdf";
import { DollarSign, FileDown, Plus, Search, Trash2 } from "lucide-react";

const STATUS_FILTERS: { label: string; value: string }[] = [
  { label: "All", value: "all" },
  { label: "Unpaid", value: "unpaid" },
  { label: "Partially Paid", value: "partially_paid" },
  { label: "Paid", value: "paid" },
  { label: "Overdue", value: "overdue" },
  { label: "Cancelled", value: "cancelled" },
];

const INVOICE_STATUS_OPTIONS: StatusOption[] = [
  { value: "unpaid", label: "Unpaid", tone: "amber" },
  { value: "partially_paid", label: "Partially Paid", tone: "orange" },
  { value: "paid", label: "Paid", tone: "emerald" },
  { value: "overdue", label: "Overdue", tone: "red" },
  { value: "cancelled", label: "Cancelled", tone: "neutral" },
];

export function InvoicesClient() {
  const { can } = usePermissions();
  const canCreate = can("invoices", "create");
  const canEdit = can("invoices", "edit");
  const canDelete = can("invoices", "delete");

  const [statusFilter, setStatusFilter] = useState("all");
  const [search, setSearch] = useState("");
  const [showCreate, setShowCreate] = useState(false);
  const [paymentTarget, setPaymentTarget] = useState<Invoice | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Invoice | null>(null);

  const { data: allInvoices = [] } = useInvoices("all");
  const { data: invoices = [], isLoading, error } = useInvoices(statusFilter);
  const updateStatus = useUpdateInvoiceStatus();
  const deleteInvoice = useDeleteInvoice();

  const today = new Date().toISOString().slice(0, 10);

  const filtered = invoices.filter((inv) => {
    if (!search.trim()) return true;
    const q = search.toLowerCase();
    return (
      inv.invoice_number.toLowerCase().includes(q) ||
      (inv.client?.company_name ?? "").toLowerCase().includes(q)
    );
  });

  const totalInvoiced = allInvoices
    .filter((i) => i.status !== "cancelled")
    .reduce((sum, i) => sum + Number(i.total || 0), 0);
  const totalCollected = allInvoices.reduce(
    (sum, i) => sum + Number(i.amount_paid || 0),
    0
  );
  const totalOutstanding = allInvoices
    .filter((i) => i.status !== "paid" && i.status !== "cancelled")
    .reduce(
      (sum, i) => sum + Math.max(0, Number(i.total) - Number(i.amount_paid || 0)),
      0
    );
  const overdueCount = allInvoices.filter(
    (i) =>
      i.status !== "paid" &&
      i.status !== "cancelled" &&
      (i.status === "overdue" || i.due_date < today)
  ).length;

  return (
    <CrmShell
      title="Invoices"
      count={allInvoices.length}
      fullBleed
      headerActions={
        canCreate ? (
          <Button onClick={() => setShowCreate(true)}>
            <Plus className="h-3.5 w-3.5" />
            <span>New Invoice</span>
          </Button>
        ) : undefined
      }
    >
      {/* Metric Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 divide-y sm:divide-y-0 sm:divide-x divide-slate-200/80 dark:divide-slate-800 border-b border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-950">
        <div className="px-5 py-4">
          <p className="text-xs text-slate-500">Total Invoiced</p>
          <p className="text-2xl font-bold text-slate-900 dark:text-white mt-1 tabular-nums">
            ${totalInvoiced.toLocaleString()}
          </p>
        </div>
        <div className="px-5 py-4">
          <p className="text-xs text-slate-500">Collected</p>
          <p className="text-2xl font-bold text-emerald-600 dark:text-emerald-400 mt-1 tabular-nums">
            ${totalCollected.toLocaleString()}
          </p>
        </div>
        <div className="px-5 py-4">
          <p className="text-xs text-slate-500">Outstanding</p>
          <p className="text-2xl font-bold text-[#ea580c] dark:text-orange-400 mt-1 tabular-nums">
            ${totalOutstanding.toLocaleString()}
          </p>
        </div>
        <div className="px-5 py-4">
          <p className="text-xs text-slate-500">Overdue Invoices</p>
          <p
            className={`text-2xl font-bold mt-1 tabular-nums ${
              overdueCount > 0
                ? "text-red-600 dark:text-red-400"
                : "text-slate-900 dark:text-white"
            }`}
          >
            {overdueCount}
          </p>
        </div>
      </div>

      {/* Underline Status Tabs */}
      <div
        role="tablist"
        aria-label="Filter invoices by status"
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
            placeholder="Search invoice number or client..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="pl-8 h-8 text-xs bg-slate-50 dark:bg-slate-900"
          />
        </div>
        {canCreate && (
          <Button variant="soft" size="sm" onClick={() => setShowCreate(true)}>
            <Plus className="h-3.5 w-3.5" />
            <span>Create Invoice</span>
          </Button>
        )}
      </div>

      {/* Table */}
      {isLoading ? (
        <p className="text-xs text-slate-500 py-14 text-center">
          Loading invoices...
        </p>
      ) : error ? (
        <p className="text-xs text-red-500 py-14 text-center">
          Could not load invoices. Make sure you ran{" "}
          <code className="font-mono">0009_invoices_payments_rls.sql</code>.
        </p>
      ) : filtered.length === 0 ? (
        <p className="text-xs text-slate-500 py-14 text-center">
          No invoices found.
        </p>
      ) : (
        <>
          <div
            tabIndex={0}
            role="region"
            aria-label="Invoices table"
            className="crm-table-wrapper"
          >
            <table className="crm-table">
              <thead>
                <tr>
                  <th>Invoice #</th>
                  <th>Client</th>
                  <th>Total</th>
                  <th>Paid / Balance</th>
                  <th>Due Date</th>
                  <th>Status</th>
                  <th className="text-right">Actions</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((inv) => {
                  const isPastDue =
                    inv.due_date < today &&
                    inv.status !== "paid" &&
                    inv.status !== "cancelled";
                  const totalNum = Number(inv.total || 0);
                  const paidNum = Number(inv.amount_paid || 0);
                  const balance = Math.max(0, totalNum - paidNum);
                  const pct =
                    totalNum > 0
                      ? Math.min(100, Math.round((paidNum / totalNum) * 100))
                      : 0;
                  const clientName = inv.client?.company_name ?? "Client";

                  return (
                    <tr key={inv.id}>
                      <td>
                        <div className="flex items-center gap-2 whitespace-nowrap">
                          <span className="font-mono text-xs font-semibold px-2 py-0.5 rounded bg-slate-100/90 dark:bg-slate-800/80 text-slate-800 dark:text-slate-200">
                            {inv.invoice_number}
                          </span>
                          {isPastDue && (
                            <span className="px-1.5 py-0.5 rounded border border-red-200/80 dark:border-red-500/30 text-[10px] font-semibold bg-red-50 dark:bg-red-500/15 text-red-600 dark:text-red-400">
                              Overdue
                            </span>
                          )}
                        </div>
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
                        ${totalNum.toLocaleString()}
                      </td>
                      <td className="whitespace-nowrap">
                        <div className="w-36 space-y-1">
                          <div className="flex items-center justify-between text-[11px] tabular-nums">
                            <span className="font-semibold text-emerald-600 dark:text-emerald-400">
                              ${paidNum.toLocaleString()} paid
                            </span>
                            {balance > 0 ? (
                              <span className="font-medium text-[#ea580c] dark:text-orange-400">
                                ${balance.toLocaleString()} due
                              </span>
                            ) : (
                              <span className="text-slate-400 font-medium">
                                Settled
                              </span>
                            )}
                          </div>
                          <div className="h-1.5 w-full rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                            <div
                              className={`h-full rounded-full transition-all ${
                                pct >= 100
                                  ? "bg-emerald-500"
                                  : pct > 0
                                    ? "bg-[#f97316]"
                                    : "bg-slate-300 dark:bg-slate-700"
                              }`}
                              style={{ width: `${pct}%` }}
                            />
                          </div>
                        </div>
                      </td>
                      <td className="text-slate-500 dark:text-slate-400 whitespace-nowrap tabular-nums">
                        {inv.due_date}
                      </td>
                      <td>
                        <StatusPillSelect
                          value={inv.status}
                          options={INVOICE_STATUS_OPTIONS}
                          canEdit={canEdit}
                          onChange={(val) =>
                            updateStatus.mutate({
                              id: inv.id,
                              status: val as InvoiceStatus,
                            })
                          }
                        />
                      </td>
                      <td>
                        <div className="flex items-center justify-end gap-1">
                          {canEdit && inv.status !== "paid" && (
                            <Button
                              variant="soft"
                              size="sm"
                              onClick={() => setPaymentTarget(inv)}
                            >
                              <DollarSign className="h-3.5 w-3.5" />
                              <span>Payment</span>
                            </Button>
                          )}
                          <RowIconAction
                            label={`Download ${inv.invoice_number} PDF`}
                            onClick={() => downloadInvoicePdf(inv)}
                          >
                            <FileDown className="h-3.5 w-3.5" />
                          </RowIconAction>
                          {canDelete && (
                            <RowIconAction
                              label={`Delete ${inv.invoice_number}`}
                              danger
                              onClick={() => setDeleteTarget(inv)}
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
            total={allInvoices.length}
            noun="invoices"
          />
        </>
      )}

      <CreateInvoiceDialog
        open={showCreate}
        onClose={() => setShowCreate(false)}
      />

      <RecordPaymentDialog
        invoice={paymentTarget}
        onClose={() => setPaymentTarget(null)}
      />

      <ConfirmDeleteModal
        open={Boolean(deleteTarget)}
        title="Delete Invoice"
        description={`Are you sure you want to delete "${deleteTarget?.invoice_number ?? ""}"?`}
        isPending={deleteInvoice.isPending}
        onConfirm={async () => {
          if (!deleteTarget) return;
          await deleteInvoice.mutateAsync(deleteTarget.id);
          setDeleteTarget(null);
        }}
        onCancel={() => setDeleteTarget(null)}
      />
    </CrmShell>
  );
}
