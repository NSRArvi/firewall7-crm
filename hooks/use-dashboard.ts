"use client";

import { useQuery } from "@tanstack/react-query";
import { createClient } from "@/lib/supabase/client";

export interface RevenueMonthPoint {
  key: string;
  label: string;
  fullLabel: string;
  collected: number;
  invoiced: number;
}

function formatLocalDate(d: Date) {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

function toLocalMonthKey(raw: string | null | undefined) {
  if (!raw) return null;
  const trimmed = String(raw).trim();
  // Date-only values (YYYY-MM-DD) should map directly without UTC timezone shift
  if (/^\d{4}-\d{2}-\d{2}$/.test(trimmed)) {
    return trimmed.slice(0, 7);
  }
  const dt = new Date(trimmed);
  if (Number.isNaN(dt.getTime())) return trimmed.slice(0, 7);
  return `${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, "0")}`;
}

function buildMonthBuckets(count: number, now: Date): RevenueMonthPoint[] {
  const shortMonth = new Intl.DateTimeFormat("en", { month: "short" });
  const fullMonth = new Intl.DateTimeFormat("en", {
    month: "short",
    year: "numeric",
  });
  const buckets: RevenueMonthPoint[] = [];

  for (let i = count - 1; i >= 0; i--) {
    const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
    const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
    buckets.push({
      key,
      label: shortMonth.format(d),
      fullLabel: fullMonth.format(d),
      collected: 0,
      invoiced: 0,
    });
  }
  return buckets;
}

export function useDashboardData() {
  const supabase = createClient();

  return useQuery({
    queryKey: ["dashboard", "live"],
    queryFn: async () => {
      const now = new Date();
      const today = formatLocalDate(now);

      const [
        clientsRes,
        leadsRes,
        projectsRes,
        tasksRes,
        quotationsRes,
        invoicesRes,
        paymentsRes,
      ] = await Promise.all([
        supabase.from("clients").select("id"),
        supabase
          .from("leads")
          .select(
            "id, full_name, email, company_name, topic, consultation_date, consultation_slot, status, source, created_at"
          )
          .order("created_at", { ascending: false }),
        supabase
          .from("projects")
          .select("id, name, status, deadline, client:clients(company_name)")
          .order("deadline", { ascending: true }),
        supabase
          .from("project_tasks")
          .select("id, project_id, title, status, due_date, project:projects(name)")
          .neq("status", "done")
          .order("due_date", { ascending: true })
          .limit(6),
        supabase.from("quotations").select("id, status, total"),
        supabase
          .from("invoices")
          .select("id, status, total, amount_paid, due_date, created_at"),
        supabase
          .from("payments")
          .select("id, invoice_id, amount, payment_date")
          .order("payment_date", { ascending: true }),
      ]);

      const clients = clientsRes.data ?? [];
      const leads = leadsRes.data ?? [];
      const projects = projectsRes.data ?? [];
      const pendingTasks = tasksRes.data ?? [];
      const quotations = quotationsRes.data ?? [];
      const invoices = invoicesRes.data ?? [];
      const payments = paymentsRes.data ?? [];

      const newLeadsCount = leads.filter((l) => l.status === "new").length;
      const wonLeadsCount = leads.filter((l) => l.status === "won").length;
      const conversionRate =
        leads.length > 0 ? Math.round((wonLeadsCount / leads.length) * 100) : 0;

      const activeProjectsCount = projects.filter(
        (p) => p.status !== "completed" && p.status !== "on_hold"
      ).length;
      const completedProjectsCount = projects.filter(
        (p) => p.status === "completed"
      ).length;

      const approvedQuotationsCount = quotations.filter(
        (q) => q.status === "approved"
      ).length;

      const paidInvoicesCount = invoices.filter((i) => i.status === "paid").length;
      const unpaidInvoices = invoices.filter(
        (inv) => inv.status !== "paid" && inv.status !== "cancelled"
      );
      const overdueInvoices = unpaidInvoices.filter(
        (inv) => inv.status === "overdue" || inv.due_date < today
      );
      const outstandingTotal = unpaidInvoices.reduce(
        (sum, inv) =>
          sum + Math.max(0, Number(inv.total) - Number(inv.amount_paid || 0)),
        0
      );
      const overdueTotal = overdueInvoices.reduce(
        (sum, inv) =>
          sum + Math.max(0, Number(inv.total) - Number(inv.amount_paid || 0)),
        0
      );

      // Revenue & Invoiced by month (build 12 months cleanly in local time, slice last 6 for default view)
      const buckets12 = buildMonthBuckets(12, now);
      const bucketMap = new Map(buckets12.map((b) => [b.key, b]));

      const recordedByInvoice = new Map<string, number>();
      let recordedPaymentsTotal = 0;
      for (const p of payments) {
        const amt = Number(p.amount || 0);
        recordedPaymentsTotal += amt;
        if (p.invoice_id) {
          recordedByInvoice.set(
            p.invoice_id,
            (recordedByInvoice.get(p.invoice_id) ?? 0) + amt
          );
        }
        const key = toLocalMonthKey(p.payment_date);
        if (key) {
          const b = bucketMap.get(key);
          if (b) b.collected += amt;
        }
      }

      let unrecordedCollected = 0;
      for (const inv of invoices) {
        if (inv.status === "cancelled") continue;
        const key = toLocalMonthKey(inv.created_at);
        const b = key ? bucketMap.get(key) : undefined;
        const invTotal = Number(inv.total || 0);
        if (b) b.invoiced += invTotal;

        // Reconcile invoices marked paid or updated without matching payment rows
        const recorded = recordedByInvoice.get(inv.id) ?? 0;
        const amountPaid = Number(inv.amount_paid || 0);
        const effectivePaid =
          inv.status === "paid" && amountPaid === 0 ? invTotal : amountPaid;
        const delta = Math.max(0, effectivePaid - recorded);
        if (delta > 0) {
          unrecordedCollected += delta;
          if (b) b.collected += delta;
        }
      }

      const totalRevenue = recordedPaymentsTotal + unrecordedCollected;
      const revenueChart = buckets12.slice(-6);

      // Overall operations health score (average of invoice collection, project progress, lead conversion)
      const invoiceRate =
        invoices.length > 0 ? (paidInvoicesCount / invoices.length) * 100 : 100;
      const projectRate =
        projects.length > 0
          ? ((completedProjectsCount + activeProjectsCount * 0.6) / projects.length) * 100
          : 100;
      const leadRate = leads.length > 0 ? conversionRate : 100;
      const performanceScore = Math.min(
        100,
        Math.round((invoiceRate + projectRate + leadRate) / 3)
      );

      const upcomingDeadlines = projects
        .filter((p) => p.deadline && p.status !== "completed")
        .slice(0, 5);

      return {
        totalClients: clients.length,
        newLeadsCount,
        wonLeadsCount,
        totalLeads: leads.length,
        conversionRate,
        activeProjectsCount,
        completedProjectsCount,
        totalProjects: projects.length,
        totalQuotations: quotations.length,
        approvedQuotationsCount,
        totalRevenue,
        outstandingTotal,
        paidInvoicesCount,
        totalInvoices: invoices.length,
        overdueCount: overdueInvoices.length,
        overdueTotal,
        performanceScore,
        recentLeads: leads.slice(0, 5),
        upcomingDeadlines,
        pendingTasks,
        revenueChart,
        revenueChart12M: buckets12,
      };
    },
  });
}
