"use client";

import React, { useState } from "react";
import { CrmShell } from "@/components/layout/crm-shell";
import { useActivityLogs, useReportsSummary } from "@/hooks/use-reports";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  AvatarBadge,
  StatusPill,
  TableFooter,
  type StatusTone,
} from "@/components/ui/table-badges";
import {
  Users,
  UserCheck,
  DollarSign,
  AlertCircle,
  FolderKanban,
  FileDown,
  Search,
} from "lucide-react";

const MODULE_TONE: Record<string, StatusTone> = {
  lead: "blue",
  leads: "blue",
  client: "emerald",
  clients: "emerald",
  quotation: "purple",
  quotations: "purple",
  invoice: "orange",
  invoices: "orange",
  payment: "emerald",
  project: "amber",
  projects: "amber",
  task: "amber",
  team: "neutral",
};

export function ReportsClient() {
  const { data: summary, isLoading: summaryLoading } = useReportsSummary();
  const { data: logs = [], isLoading: logsLoading } = useActivityLogs();
  const [logSearch, setLogSearch] = useState("");

  const filteredLogs = logs.filter((l) => {
    if (!logSearch.trim()) return true;
    const q = logSearch.toLowerCase();
    return (
      l.action.toLowerCase().includes(q) ||
      l.entity_type.toLowerCase().includes(q) ||
      (l.actor?.full_name ?? "").toLowerCase().includes(q)
    );
  });

  const exportCsv = () => {
    if (!summary) return;
    const rows = [
      ["Metric", "Value"],
      ["Total Leads", String(summary.totalLeads)],
      ["Won Leads", String(summary.wonLeads)],
      ["Lead Conversion Rate", `${summary.conversionRate}%`],
      ["Total Clients", String(summary.totalClients)],
      ["Revenue Collected", `$${summary.totalRevenue.toFixed(2)}`],
      ["Outstanding Balance", `$${summary.totalOutstanding.toFixed(2)}`],
      ["Total Projects", String(summary.totalProjects)],
    ];
    const csv = rows.map((r) => r.join(",")).join("\n");
    const blob = new Blob([csv], { type: "text/csv" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `firewall7-report-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <CrmShell
      title="Reports & Logs"
      headerActions={
        <Button variant="outline" size="sm" onClick={exportCsv} disabled={!summary}>
          <FileDown className="h-3.5 w-3.5" />
          <span>Export CSV</span>
        </Button>
      }
    >
      <div className="space-y-5">
        {/* KPI Summary */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
          {[
            {
              label: "Total Leads",
              value: summaryLoading ? "—" : String(summary?.totalLeads ?? 0),
              sub: `${summary?.conversionRate ?? 0}% conversion`,
              icon: Users,
            },
            {
              label: "Total Clients",
              value: summaryLoading ? "—" : String(summary?.totalClients ?? 0),
              sub: "Registered accounts",
              icon: UserCheck,
            },
            {
              label: "Revenue Collected",
              value: summaryLoading
                ? "—"
                : `$${(summary?.totalRevenue ?? 0).toLocaleString()}`,
              sub: "Recorded payments",
              icon: DollarSign,
            },
            {
              label: "Outstanding",
              value: summaryLoading
                ? "—"
                : `$${(summary?.totalOutstanding ?? 0).toLocaleString()}`,
              sub: `${summary?.outstandingInvoices.length ?? 0} unpaid invoices`,
              icon: AlertCircle,
              alert: (summary?.outstandingInvoices.length ?? 0) > 0,
            },
            {
              label: "Total Projects",
              value: summaryLoading ? "—" : String(summary?.totalProjects ?? 0),
              sub: "All statuses",
              icon: FolderKanban,
            },
          ].map((kpi) => {
            const Icon = kpi.icon;
            return (
              <div
                key={kpi.label}
                className="crm-surface rounded p-4 flex flex-col justify-between gap-3"
              >
                <div className="flex items-center gap-2 text-xs font-medium text-slate-500 dark:text-slate-400">
                  <Icon
                    className={`h-4 w-4 ${
                      kpi.alert ? "text-red-500" : "text-slate-400"
                    }`}
                  />
                  <span>{kpi.label}</span>
                </div>
                <div>
                  <p className="text-2xl font-bold text-slate-900 dark:text-white tabular-nums">
                    {kpi.value}
                  </p>
                  <p className="text-xs text-slate-500 mt-1">{kpi.sub}</p>
                </div>
              </div>
            );
          })}
        </div>

        {/* Breakdown Cards */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          <div className="crm-surface rounded p-5 space-y-3">
            <h2 className="font-semibold text-sm text-slate-900 dark:text-white">
              Leads by Pipeline Stage
            </h2>
            <div className="divide-y divide-slate-100 dark:divide-slate-800 text-xs">
              {Object.entries(summary?.leadsByStatus ?? {}).length === 0 ? (
                <p className="text-slate-500 py-4">No lead data yet.</p>
              ) : (
                Object.entries(summary?.leadsByStatus ?? {}).map(
                  ([status, count]) => (
                    <div
                      key={status}
                      className="flex justify-between py-2.5"
                    >
                      <span className="capitalize font-medium text-slate-700 dark:text-slate-300">
                        {status.replace("_", " ")}
                      </span>
                      <span className="font-bold text-[#ea580c] dark:text-orange-400 tabular-nums">
                        {count}
                      </span>
                    </div>
                  )
                )
              )}
            </div>
          </div>

          <div className="crm-surface rounded p-5 space-y-3">
            <h2 className="font-semibold text-sm text-slate-900 dark:text-white">
              Projects by Status
            </h2>
            <div className="divide-y divide-slate-100 dark:divide-slate-800 text-xs">
              {Object.entries(summary?.projectsByStatus ?? {}).length === 0 ? (
                <p className="text-slate-500 py-4">No project data yet.</p>
              ) : (
                Object.entries(summary?.projectsByStatus ?? {}).map(
                  ([status, count]) => (
                    <div
                      key={status}
                      className="flex justify-between py-2.5"
                    >
                      <span className="capitalize font-medium text-slate-700 dark:text-slate-300">
                        {status.replace("_", " ")}
                      </span>
                      <span className="font-bold text-[#ea580c] dark:text-orange-400 tabular-nums">
                        {count}
                      </span>
                    </div>
                  )
                )
              )}
            </div>
          </div>
        </div>

        {/* Activity Logs Table */}
        <div className="crm-surface rounded overflow-hidden">
          <div className="px-5 py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-200/80 dark:border-slate-800">
            <h2 className="font-semibold text-sm text-slate-900 dark:text-white">
              Administrative Activity Logs
            </h2>
            <div className="relative w-full sm:w-64">
              <Search className="h-3.5 w-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <Input
                placeholder="Search logs..."
                value={logSearch}
                onChange={(e) => setLogSearch(e.target.value)}
                className="pl-8 h-8 text-xs bg-slate-50 dark:bg-slate-900"
              />
            </div>
          </div>

          {logsLoading ? (
            <p className="text-xs text-slate-500 py-10 text-center">
              Loading activity logs...
            </p>
          ) : filteredLogs.length === 0 ? (
            <p className="text-xs text-slate-500 py-10 text-center">
              No activity logs recorded yet.
            </p>
          ) : (
            <>
              <div
                tabIndex={0}
                role="region"
                aria-label="Activity logs table"
                className="crm-table-wrapper max-h-96"
              >
                <table className="crm-table">
                  <thead>
                    <tr>
                      <th>Actor</th>
                      <th>Action</th>
                      <th>Module</th>
                      <th className="text-right">Timestamp</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredLogs.map((log) => {
                      const actorName = log.actor?.full_name ?? "System";
                      const moduleKey = log.entity_type.toLowerCase();
                      return (
                        <tr key={log.id}>
                          <td>
                            <div className="inline-flex items-center gap-2.5 min-w-0 max-w-[180px]">
                              <AvatarBadge name={actorName} size="sm" />
                              <span className="crm-cell-truncate font-semibold text-slate-900 dark:text-white">
                                {actorName}
                              </span>
                            </div>
                          </td>
                          <td className="text-slate-700 dark:text-slate-300">
                            <span className="crm-cell-truncate max-w-[360px]">
                              {log.action}
                            </span>
                          </td>
                          <td>
                            <StatusPill
                              label={log.entity_type.replace("_", " ")}
                              tone={MODULE_TONE[moduleKey] ?? "neutral"}
                            />
                          </td>
                          <td className="text-right text-slate-500 dark:text-slate-400 whitespace-nowrap tabular-nums">
                            {new Date(log.created_at).toLocaleString()}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
              <TableFooter
                showing={filteredLogs.length}
                total={logs.length}
                noun="activity logs"
              />
            </>
          )}
        </div>
      </div>
    </CrmShell>
  );
}
