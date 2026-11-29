"use client";

import React, { useState } from "react";
import Link from "next/link";
import { CrmShell } from "@/components/layout/crm-shell";
import {
  useClients,
  useDeleteClient,
  type ClientRecord,
} from "@/hooks/use-clients";
import { usePermissions } from "@/hooks/use-permissions";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { ConfirmDeleteModal } from "@/components/ui/confirm-delete-modal";
import {
  AvatarBadge,
  RowIconAction,
  TableFooter,
} from "@/components/ui/table-badges";
import { CreateClientDialog } from "./create-client-dialog";
import { ArrowUpRight, Download, Plus, Search, Trash2 } from "lucide-react";

export function ClientsClient() {
  const { can } = usePermissions();
  const canCreate = can("clients", "create");
  const canDelete = can("clients", "delete");

  const { data: clients = [], isLoading, error } = useClients();
  const deleteClient = useDeleteClient();

  const [search, setSearch] = useState("");
  const [showCreate, setShowCreate] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<ClientRecord | null>(null);

  const filtered = clients.filter((c) => {
    if (!search.trim()) return true;
    const q = search.toLowerCase();
    return (
      c.company_name.toLowerCase().includes(q) ||
      c.contact_name.toLowerCase().includes(q) ||
      c.email.toLowerCase().includes(q) ||
      (c.industry ?? "").toLowerCase().includes(q)
    );
  });

  const exportCsv = () => {
    const header = ["Company", "Contact", "Email", "Phone", "Industry"];
    const rows = filtered.map((c) => [
      `"${c.company_name.replace(/"/g, '""')}"`,
      `"${c.contact_name.replace(/"/g, '""')}"`,
      c.email,
      c.phone ? `${c.country_code ?? ""} ${c.phone}`.trim() : "",
      `"${(c.industry ?? "").replace(/"/g, '""')}"`,
    ]);
    const csv = [header.join(","), ...rows.map((r) => r.join(","))].join("\n");
    const blob = new Blob([csv], { type: "text/csv" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `firewall7-clients-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <CrmShell
      title="Clients"
      count={clients.length}
      fullBleed
      headerActions={
        canCreate ? (
          <Button onClick={() => setShowCreate(true)}>
            <Plus className="h-3.5 w-3.5" />
            <span>New Client</span>
          </Button>
        ) : undefined
      }
    >
      {/* Toolbar */}
      <div className="px-4 sm:px-6 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-950">
        <div className="relative w-full sm:w-72">
          <Search className="h-3.5 w-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <Input
            placeholder="Search company, contact, industry..."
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
              onClick={() => setShowCreate(true)}
            >
              <Plus className="h-3.5 w-3.5" />
              <span>Add Client</span>
            </Button>
          )}
        </div>
      </div>

      {/* Table */}
      {isLoading ? (
        <p className="text-xs text-slate-500 py-14 text-center">
          Loading clients...
        </p>
      ) : error ? (
        <p className="text-xs text-red-500 py-14 text-center">
          Could not load clients. Make sure you ran{" "}
          <code className="font-mono">
            0006_clients_storage_communications.sql
          </code>
          .
        </p>
      ) : filtered.length === 0 ? (
        <p className="text-xs text-slate-500 py-14 text-center">
          No clients found.
        </p>
      ) : (
        <>
          <div
            tabIndex={0}
            role="region"
            aria-label="Clients directory table"
            className="crm-table-wrapper"
          >
            <table className="crm-table">
              <thead>
                <tr>
                  <th>Company</th>
                  <th>Contact</th>
                  <th>Email</th>
                  <th>Phone</th>
                  <th>Industry</th>
                  <th>Created</th>
                  <th className="text-right">Actions</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((c) => (
                  <tr key={c.id}>
                    <td>
                      <Link
                        href={`/clients/${c.id}`}
                        className="inline-flex items-center gap-2.5 group min-w-0 max-w-[240px]"
                      >
                        <AvatarBadge name={c.company_name} />
                        <span className="crm-cell-truncate font-semibold text-slate-900 dark:text-white group-hover:text-[#f97316] transition-colors">
                          {c.company_name}
                        </span>
                      </Link>
                    </td>
                    <td className="text-slate-700 dark:text-slate-300 font-medium">
                      <span className="crm-cell-truncate max-w-[160px]">
                        {c.contact_name}
                      </span>
                    </td>
                    <td className="text-slate-500 dark:text-slate-400">
                      <span className="crm-cell-truncate max-w-[210px]">
                        {c.email}
                      </span>
                    </td>
                    <td className="text-slate-600 dark:text-slate-400 whitespace-nowrap tabular-nums">
                      {c.phone
                        ? `${c.country_code ? `${c.country_code} ` : ""}${c.phone}`
                        : "—"}
                    </td>
                    <td>
                      {c.industry ? (
                        <span className="inline-flex px-2 py-0.5 rounded bg-orange-50/90 dark:bg-orange-500/15 border border-orange-200/70 dark:border-orange-500/30 text-[#ea580c] dark:text-orange-400 text-[11px] font-medium whitespace-nowrap">
                          {c.industry}
                        </span>
                      ) : (
                        <span className="text-slate-400">—</span>
                      )}
                    </td>
                    <td className="text-slate-500 dark:text-slate-400 whitespace-nowrap tabular-nums">
                      {new Date(c.created_at).toLocaleDateString("en-US", {
                        month: "short",
                        day: "2-digit",
                        year: "numeric",
                      })}
                    </td>
                    <td>
                      <div className="flex items-center justify-end gap-1">
                        <Link
                          href={`/clients/${c.id}`}
                          className="inline-flex items-center gap-1 h-7 px-2 rounded text-xs font-medium text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
                        >
                          <span>Profile</span>
                          <ArrowUpRight className="h-3.5 w-3.5" />
                        </Link>
                        {canDelete && (
                          <RowIconAction
                            label={`Delete ${c.company_name}`}
                            danger
                            onClick={() => setDeleteTarget(c)}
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
            showing={filtered.length}
            total={clients.length}
            noun="clients"
          />
        </>
      )}

      <CreateClientDialog
        open={showCreate}
        onClose={() => setShowCreate(false)}
      />

      <ConfirmDeleteModal
        open={Boolean(deleteTarget)}
        title="Delete Client"
        description={`Are you sure you want to delete "${deleteTarget?.company_name ?? ""}"?`}
        isPending={deleteClient.isPending}
        onConfirm={async () => {
          if (!deleteTarget) return;
          await deleteClient.mutateAsync(deleteTarget.id);
          setDeleteTarget(null);
        }}
        onCancel={() => setDeleteTarget(null)}
      />
    </CrmShell>
  );
}
