"use client";

import React, { useState } from "react";
import Link from "next/link";
import { CrmShell } from "@/components/layout/crm-shell";
import { useDashboardData } from "@/hooks/use-dashboard";
import { Button } from "@/components/ui/button";
import {
  AvatarBadge,
  StatusPill,
  type StatusTone,
} from "@/components/ui/table-badges";
import { CreateLeadDialog } from "@/components/leads/create-lead-dialog";
import {
  Users,
  UserCheck,
  FolderKanban,
  FileText,
  TrendingUp,
  ArrowRight,
  Calendar,
  CheckCircle2,
  CircleDashed,
  Wallet,
  AlertCircle,
  Plus,
} from "lucide-react";
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  PieChart,
  Pie,
  Cell,
} from "recharts";

const LEAD_STATUS_TONE: Record<string, StatusTone> = {
  new: "blue",
  contacted: "amber",
  proposal_sent: "purple",
  won: "emerald",
  lost: "neutral",
};

function formatCurrencyTick(value: number) {
  if (!Number.isFinite(value) || value === 0) return "$0";
  if (Math.abs(value) >= 1_000_000) {
    return `$${(value / 1_000_000).toFixed(1).replace(/\.0$/, "")}M`;
  }
  if (Math.abs(value) >= 1_000) {
    return `$${(value / 1_000).toFixed(1).replace(/\.0$/, "")}k`;
  }
  return `$${Math.round(value)}`;
}

function RevenueTooltip({
  active,
  payload,
}: {
  active?: boolean;
  payload?: ReadonlyArray<{
    name?: string;
    value?: number | string;
    color?: string;
    payload?: { fullLabel?: string; label?: string };
  }>;
}) {
  if (!active || !payload?.length) return null;
  const heading = payload[0]?.payload?.fullLabel ?? payload[0]?.payload?.label ?? "";

  return (
    <div className="rounded border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 shadow-lg text-xs space-y-1.5 min-w-[150px]">
      <p className="font-semibold text-slate-900 dark:text-white border-b border-slate-100 dark:border-slate-800 pb-1">
        {heading}
      </p>
      {payload.map((entry) => (
        <div
          key={String(entry.name)}
          className="flex items-center justify-between gap-4 tabular-nums"
        >
          <span className="inline-flex items-center gap-1.5 text-slate-600 dark:text-slate-300">
            <span
              className="h-2 w-2 rounded-full shrink-0"
              style={{ backgroundColor: entry.color }}
            />
            <span>{entry.name}</span>
          </span>
          <span className="font-semibold text-slate-900 dark:text-white">
            ${Number(entry.value ?? 0).toLocaleString()}
          </span>
        </div>
      ))}
    </div>
  );
}

export function DashboardClient() {
  const { data, isLoading } = useDashboardData();
  const [showNewLead, setShowNewLead] = useState(false);
  const [chartRange, setChartRange] = useState<"6m" | "12m">("6m");

  const chartData =
    chartRange === "12m"
      ? (data?.revenueChart12M ?? [])
      : (data?.revenueChart ?? []);
  const hasChartData = chartData.some(
    (point) => point.invoiced > 0 || point.collected > 0
  );

  const kpis = [
    {
      label: "Active Projects",
      value: isLoading ? "—" : String(data?.activeProjectsCount ?? 0),
      pill: `${data?.completedProjectsCount ?? 0} completed`,
      tone: "emerald" as const,
      icon: FolderKanban,
      href: "/projects",
    },
    {
      label: "Active Clients",
      value: isLoading ? "—" : String(data?.totalClients ?? 0),
      pill: `${data?.wonLeadsCount ?? 0} converted`,
      tone: "emerald" as const,
      icon: UserCheck,
      href: "/clients",
    },
    {
      label: "Quotations",
      value: isLoading ? "—" : String(data?.totalQuotations ?? 0),
      pill: `${data?.approvedQuotationsCount ?? 0} approved`,
      tone: "blue" as const,
      icon: FileText,
      href: "/quotations",
    },
    {
      label: "Win Rate",
      value: isLoading ? "—" : `${data?.conversionRate ?? 0}%`,
      pill: `${data?.wonLeadsCount ?? 0}/${data?.totalLeads ?? 0} won`,
      tone: (data?.conversionRate ?? 0) >= 25 ? ("emerald" as const) : ("amber" as const),
      icon: TrendingUp,
      href: "/reports",
    },
    {
      label: "New Leads",
      value: isLoading ? "—" : String(data?.newLeadsCount ?? 0),
      pill: `${data?.totalLeads ?? 0} total`,
      tone: "orange" as const,
      icon: Users,
      href: "/leads",
    },
  ];

  const pillToneClass = {
    emerald:
      "bg-emerald-50 text-emerald-700 border-emerald-200/80 dark:bg-emerald-500/15 dark:text-emerald-400 dark:border-emerald-500/30",
    blue: "bg-blue-50 text-blue-700 border-blue-200/80 dark:bg-blue-500/15 dark:text-blue-400 dark:border-blue-500/30",
    amber:
      "bg-amber-50 text-amber-700 border-amber-200/80 dark:bg-amber-500/15 dark:text-amber-400 dark:border-amber-500/30",
    orange:
      "bg-orange-50 text-[#ea580c] border-orange-200/80 dark:bg-orange-500/15 dark:text-orange-400 dark:border-orange-500/30",
  };

  const score = data?.performanceScore ?? 0;
  const gaugeData = [
    { name: "Completed", value: Math.min(score, 35), color: "#84cc16" },
    { name: "Pipeline", value: Math.max(0, Math.min(score - 35, 40)), color: "#60a5fa" },
    { name: "Billing", value: Math.max(0, score - 75), color: "#f97316" },
    { name: "Remaining", value: Math.max(0, 100 - score), color: "#e2e8f0" },
  ];

  return (
    <CrmShell
      title="Dashboard"
      headerActions={
        <Button onClick={() => setShowNewLead(true)} size="default">
          <Plus className="h-3.5 w-3.5" />
          <span>New Lead</span>
        </Button>
      }
    >
      <div className="space-y-5">
        {/* Top Row: 5 Crisp KPI Cards (Image 2 layout) */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
          {kpis.map((kpi) => {
            const Icon = kpi.icon;
            return (
              <Link
                key={kpi.label}
                href={kpi.href}
                className="crm-surface rounded p-4 flex flex-col justify-between gap-4 hover:border-slate-300 dark:hover:border-slate-700 transition-colors"
              >
                <div className="flex items-center gap-2 text-xs font-medium text-slate-500 dark:text-slate-400">
                  <Icon className="h-4 w-4 text-slate-400 dark:text-slate-500" />
                  <span>{kpi.label}</span>
                </div>
                <div className="flex items-baseline justify-between gap-2 flex-wrap">
                  <span className="text-3xl font-bold tracking-tight text-slate-900 dark:text-white tabular-nums">
                    {kpi.value}
                  </span>
                  <span
                    className={`px-2 py-0.5 rounded border text-[11px] font-semibold tabular-nums ${pillToneClass[kpi.tone]}`}
                  >
                    {kpi.pill}
                  </span>
                </div>
              </Link>
            );
          })}
        </div>

        {/* Middle Row: Revenue & Collections (2/3) + Operations Performance Gauge (1/3) */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
          {/* Revenue & Outstanding */}
          <div className="lg:col-span-2 min-w-0 crm-surface rounded p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-4">
                <h2 className="text-sm font-semibold text-slate-900 dark:text-white">
                  Revenue and Collections
                </h2>
                <div className="hidden sm:flex items-center gap-3 text-[11px] font-medium text-slate-500 dark:text-slate-400">
                  <span className="inline-flex items-center gap-1.5">
                    <span className="h-2 w-2 rounded-full bg-[#60a5fa]" />
                    Invoiced
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <span className="h-2 w-2 rounded-full bg-[#f97316]" />
                    Collected
                  </span>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <div
                  role="group"
                  aria-label="Chart timeframe"
                  className="inline-flex rounded border border-slate-200 dark:border-slate-700 p-0.5 bg-slate-50 dark:bg-slate-900 text-[11px] font-semibold"
                >
                  {(["6m", "12m"] as const).map((r) => (
                    <button
                      key={r}
                      type="button"
                      onClick={() => setChartRange(r)}
                      className={`px-2 py-0.5 rounded uppercase cursor-pointer transition-colors ${
                        chartRange === r
                          ? "bg-white dark:bg-slate-800 text-slate-900 dark:text-white shadow-xs"
                          : "text-slate-500 hover:text-slate-800 dark:hover:text-slate-200"
                      }`}
                    >
                      {r}
                    </button>
                  ))}
                </div>
                <Link
                  href="/invoices"
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded border border-slate-200 dark:border-slate-700 text-xs font-medium text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors"
                >
                  <span>View all</span>
                  <ArrowRight className="h-3 w-3" />
                </Link>
              </div>
            </div>

            {/* Inner 2 Stat Callouts (like Image 2's Revenue & Expenses boxes) */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="flex items-center justify-between p-3 rounded border border-slate-200/80 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-900/50">
                <div className="flex items-center gap-2.5">
                  <div className="h-8 w-8 rounded bg-blue-500/10 text-blue-600 dark:text-blue-400 flex items-center justify-center">
                    <Wallet className="h-4 w-4" />
                  </div>
                  <span className="text-xs font-medium text-slate-600 dark:text-slate-300">
                    Collected
                  </span>
                </div>
                <div className="flex items-center gap-2">
                  <span className="text-base font-bold text-slate-900 dark:text-white tabular-nums">
                    ${(data?.totalRevenue ?? 0).toLocaleString()}
                  </span>
                  <span className="px-1.5 py-0.5 rounded border text-[10px] font-semibold bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-500/15 dark:text-emerald-400 dark:border-emerald-500/30">
                    {data?.paidInvoicesCount ?? 0} paid
                  </span>
                </div>
              </div>

              <div className="flex items-center justify-between p-3 rounded border border-slate-200/80 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-900/50">
                <div className="flex items-center gap-2.5">
                  <div className="h-8 w-8 rounded bg-orange-500/10 text-[#f97316] flex items-center justify-center">
                    <AlertCircle className="h-4 w-4" />
                  </div>
                  <span className="text-xs font-medium text-slate-600 dark:text-slate-300">
                    Outstanding
                  </span>
                </div>
                <div className="flex items-center gap-2">
                  <span className="text-base font-bold text-slate-900 dark:text-white tabular-nums">
                    ${(data?.outstandingTotal ?? 0).toLocaleString()}
                  </span>
                  <span
                    className={`px-1.5 py-0.5 rounded border text-[10px] font-semibold ${
                      (data?.overdueCount ?? 0) > 0
                        ? "bg-red-50 text-red-600 border-red-200 dark:bg-red-500/15 dark:text-red-400 dark:border-red-500/30"
                        : "bg-slate-100 text-slate-600 border-slate-200 dark:bg-slate-800 dark:text-slate-400 dark:border-slate-700"
                    }`}
                  >
                    {data?.overdueCount ?? 0} overdue
                  </span>
                </div>
              </div>
            </div>

            {/* Clean Bar Chart */}
            <div className="h-56 w-full min-w-0 pt-1">
              {isLoading ? (
                <div className="h-full w-full flex items-end justify-around gap-3 px-4 pb-6 pt-4">
                  {[42, 68, 52, 80, 60, 74].map((h, idx) => (
                    <div
                      key={idx}
                      className="flex-1 max-w-[36px] rounded bg-slate-100 dark:bg-slate-800 animate-pulse"
                      style={{ height: `${h}%` }}
                    />
                  ))}
                </div>
              ) : (
                <ResponsiveContainer
                  width="100%"
                  height={224}
                  minWidth={0}
                  initialDimension={{ width: 520, height: 224 }}
                >
                  <BarChart
                    data={chartData}
                    barGap={6}
                    barCategoryGap="24%"
                    margin={{ top: 8, right: 8, left: 0, bottom: 0 }}
                  >
                    <CartesianGrid
                      strokeDasharray="3 3"
                      vertical={false}
                      stroke="currentColor"
                      opacity={0.08}
                    />
                    <XAxis
                      dataKey="label"
                      axisLine={false}
                      tickLine={false}
                      tick={{ fontSize: 11, fill: "#94a3b8" }}
                    />
                    <YAxis
                      width={54}
                      axisLine={false}
                      tickLine={false}
                      allowDecimals={false}
                      domain={hasChartData ? [0, "auto"] : [0, 1000]}
                      tick={{ fontSize: 11, fill: "#94a3b8" }}
                      tickFormatter={formatCurrencyTick}
                    />
                    <Tooltip
                      cursor={{ fill: "rgba(148,163,184,0.10)" }}
                      content={<RevenueTooltip />}
                    />
                    <Bar
                      dataKey="invoiced"
                      name="Invoiced"
                      fill="#60a5fa"
                      radius={[4, 4, 0, 0]}
                      maxBarSize={22}
                    />
                    <Bar
                      dataKey="collected"
                      name="Collected"
                      fill="#f97316"
                      radius={[4, 4, 0, 0]}
                      maxBarSize={22}
                    />
                  </BarChart>
                </ResponsiveContainer>
              )}
            </div>
          </div>

          {/* Right: Operations Health Gauge (like Image 2's "Your Performance") */}
          <div className="min-w-0 crm-surface rounded p-5 flex flex-col justify-between gap-4">
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-sm font-semibold text-slate-900 dark:text-white">
                Operations Health
              </h2>
              <Link
                href="/reports"
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded border border-slate-200 dark:border-slate-700 text-xs font-medium text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors"
              >
                <span>Reports</span>
                <ArrowRight className="h-3 w-3" />
              </Link>
            </div>

            <div className="relative h-40 w-full min-w-0 flex items-center justify-center">
              <ResponsiveContainer
                width="100%"
                height={160}
                minWidth={0}
                initialDimension={{ width: 260, height: 160 }}
              >
                <PieChart>
                  <Pie
                    data={gaugeData}
                    dataKey="value"
                    cx="50%"
                    cy="82%"
                    startAngle={180}
                    endAngle={0}
                    innerRadius={64}
                    outerRadius={86}
                    paddingAngle={2}
                    stroke="none"
                  >
                    {gaugeData.map((entry) => (
                      <Cell key={entry.name} fill={entry.color} />
                    ))}
                  </Pie>
                </PieChart>
              </ResponsiveContainer>
              <div className="absolute bottom-3 text-center">
                <p className="text-3xl font-bold text-slate-900 dark:text-white tabular-nums leading-none">
                  {isLoading ? "—" : `${score}%`}
                </p>
                <p className="text-xs text-slate-500 mt-1">Health Score</p>
              </div>
            </div>

            <div className="space-y-2.5 pt-2 border-t border-slate-100 dark:border-slate-800 text-xs">
              <div className="flex items-center justify-between">
                <span className="inline-flex items-center gap-2 text-slate-600 dark:text-slate-300">
                  <span className="h-2 w-2 rounded-full bg-lime-500" />
                  Projects completed ({data?.completedProjectsCount ?? 0}/
                  {data?.totalProjects ?? 0})
                </span>
                <CheckCircle2 className="h-4 w-4 text-emerald-500" />
              </div>
              <div className="flex items-center justify-between">
                <span className="inline-flex items-center gap-2 text-slate-600 dark:text-slate-300">
                  <span className="h-2 w-2 rounded-full bg-blue-400" />
                  Invoices settled ({data?.paidInvoicesCount ?? 0}/
                  {data?.totalInvoices ?? 0})
                </span>
                {(data?.overdueCount ?? 0) === 0 ? (
                  <CheckCircle2 className="h-4 w-4 text-emerald-500" />
                ) : (
                  <CircleDashed className="h-4 w-4 text-amber-500" />
                )}
              </div>
              <div className="flex items-center justify-between">
                <span className="inline-flex items-center gap-2 text-slate-600 dark:text-slate-300">
                  <span className="h-2 w-2 rounded-full bg-[#f97316]" />
                  Leads won ({data?.wonLeadsCount ?? 0}/{data?.totalLeads ?? 0})
                </span>
                <CircleDashed className="h-4 w-4 text-slate-400" />
              </div>
            </div>
          </div>
        </div>

        {/* Bottom Row: Recent Leads Table (2/3) + Pending Tasks / Deadlines (1/3) */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
          {/* Recent Leads Table */}
          <div className="lg:col-span-2 crm-surface rounded overflow-hidden">
            <div className="px-5 py-4 flex items-center justify-between border-b border-slate-200/80 dark:border-slate-800">
              <h2 className="text-sm font-semibold text-slate-900 dark:text-white">
                Recent Leads & Enquiries
              </h2>
              <Link
                href="/leads"
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded border border-slate-200 dark:border-slate-700 text-xs font-medium text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors"
              >
                <span>View all</span>
                <ArrowRight className="h-3 w-3" />
              </Link>
            </div>

            {(data?.recentLeads ?? []).length === 0 ? (
              <p className="text-xs text-slate-500 py-10 text-center">
                No leads yet.
              </p>
            ) : (
              <div
                tabIndex={0}
                role="region"
                aria-label="Recent leads table"
                className="crm-table-wrapper"
              >
                <table className="crm-table">
                  <thead>
                    <tr>
                      <th>Lead</th>
                      <th>Company & Topic</th>
                      <th>Consultation</th>
                      <th>Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    {data?.recentLeads.map((lead) => (
                      <tr key={lead.id}>
                        <td>
                          <div className="flex items-center gap-2.5 min-w-0 max-w-[220px]">
                            <AvatarBadge name={lead.full_name} />
                            <div className="min-w-0 flex flex-col">
                              <span className="crm-cell-truncate font-semibold text-slate-900 dark:text-white">
                                {lead.full_name}
                              </span>
                              <span className="crm-cell-truncate text-[11px] text-slate-500 dark:text-slate-400">
                                {lead.email}
                              </span>
                            </div>
                          </div>
                        </td>
                        <td>
                          <div className="min-w-0 max-w-[220px] flex flex-col">
                            <span className="crm-cell-truncate font-medium text-slate-800 dark:text-slate-200">
                              {lead.company_name || "—"}
                            </span>
                            {lead.topic && (
                              <span className="crm-cell-truncate text-[11px] text-slate-500 dark:text-slate-400">
                                {lead.topic}
                              </span>
                            )}
                          </div>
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
                        <td>
                          <StatusPill
                            label={lead.status.replace("_", " ")}
                            tone={LEAD_STATUS_TONE[lead.status] ?? "blue"}
                          />
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>

          {/* Pending Tasks & Deadlines */}
          <div className="crm-surface rounded p-5 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-semibold text-slate-900 dark:text-white">
                Pending Tasks & Deadlines
              </h2>
              <Link
                href="/projects"
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded border border-slate-200 dark:border-slate-700 text-xs font-medium text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors"
              >
                <span>View all</span>
                <ArrowRight className="h-3 w-3" />
              </Link>
            </div>

            {(data?.pendingTasks ?? []).length > 0 ? (
              <div className="space-y-2.5">
                {data?.pendingTasks.slice(0, 5).map((task) => (
                  <Link
                    key={task.id}
                    href={`/projects/${task.project_id}`}
                    className="flex items-center justify-between gap-3 p-2.5 rounded border border-slate-100 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700 transition-colors"
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <div className="h-8 w-8 rounded bg-orange-50 dark:bg-orange-500/15 text-[#f97316] flex items-center justify-center shrink-0">
                        <FolderKanban className="h-4 w-4" />
                      </div>
                      <div className="min-w-0">
                        <p className="text-xs font-semibold text-slate-900 dark:text-white truncate">
                          {task.title}
                        </p>
                        <p className="text-[11px] text-slate-500 inline-flex items-center gap-1">
                          <Calendar className="h-3 w-3" />
                          <span>{task.due_date || "No due date"}</span>
                        </p>
                      </div>
                    </div>
                    <span
                      className={`px-2 py-0.5 rounded text-[10px] font-semibold shrink-0 capitalize ${
                        task.status === "in_progress"
                          ? "bg-amber-50 text-amber-700 dark:bg-amber-500/15 dark:text-amber-400"
                          : "bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300"
                      }`}
                    >
                      {task.status.replace("_", " ")}
                    </span>
                  </Link>
                ))}
              </div>
            ) : (data?.upcomingDeadlines ?? []).length > 0 ? (
              <div className="space-y-2.5">
                {data?.upcomingDeadlines.map((p) => (
                  <Link
                    key={p.id}
                    href={`/projects/${p.id}`}
                    className="flex items-center justify-between gap-3 p-2.5 rounded border border-slate-100 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700 transition-colors"
                  >
                    <div className="min-w-0">
                      <p className="text-xs font-semibold text-slate-900 dark:text-white truncate">
                        {p.name}
                      </p>
                      <p className="text-[11px] text-slate-500 truncate">
                        {(p.client as { company_name?: string } | null)
                          ?.company_name ?? "Client"}
                      </p>
                    </div>
                    <span className="text-[11px] font-semibold text-[#f97316] shrink-0">
                      {p.deadline}
                    </span>
                  </Link>
                ))}
              </div>
            ) : (
              <p className="text-xs text-slate-500 py-8 text-center">
                All caught up — no pending tasks or deadlines.
              </p>
            )}
          </div>
        </div>
      </div>

      <CreateLeadDialog
        open={showNewLead}
        onClose={() => setShowNewLead(false)}
      />
    </CrmShell>
  );
}
