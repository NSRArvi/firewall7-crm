"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import { CrmShell } from "@/components/layout/crm-shell";
import { Button } from "@/components/ui/button";
import { StatusPill, type StatusTone } from "@/components/ui/table-badges";
import { useClient } from "@/hooks/use-clients";
import { usePermissions } from "@/hooks/use-permissions";
import { ClientProfileTab } from "./client-profile-tab";
import { ClientDocumentsTab } from "./client-documents-tab";
import { ClientCommsTab } from "./client-comms-tab";
import { ClientHistoryTab } from "./client-history-tab";
import {
  ArrowLeft,
  Building2,
  Mail,
  Phone,
  Globe,
  FileText,
  MessageSquare,
  History,
  Pencil,
} from "lucide-react";

const CLIENT_STATUS_TONE: Record<string, StatusTone> = {
  active: "emerald",
  onboarding: "blue",
  retainer: "purple",
  inactive: "neutral",
};

export function ClientDetailPage({ clientId }: { clientId: string }) {
  const { can } = usePermissions();
  const canEdit = can("clients", "edit");
  const canDelete = can("clients", "delete");

  const { data: client, isLoading, error } = useClient(clientId);
  const [tab, setTab] = useState<"profile" | "documents" | "comms" | "history">(
    "profile"
  );
  const [isEditing, setIsEditing] = useState(false);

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

  return (
    <CrmShell
      title={client?.company_name ?? "Client Profile"}
      headerActions={
        canEdit && tab === "profile" && !isEditing && client ? (
          <Button
            variant="outline"
            size="sm"
            onClick={() => setIsEditing(true)}
          >
            <Pencil className="h-3.5 w-3.5" />
            <span>Edit Profile</span>
          </Button>
        ) : undefined
      }
    >
      <div className="space-y-5">
        <Link
          href="/clients"
          className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-500 hover:text-[#f97316] transition-colors"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          <span>Back to Clients</span>
        </Link>

        {isLoading ? (
          <div className="crm-surface rounded p-8 text-center text-sm text-slate-500">
            Loading client profile...
          </div>
        ) : error || !client ? (
          <div className="crm-surface rounded p-8 text-center text-sm text-red-500">
            Client not found.
          </div>
        ) : (
          <div className="crm-surface rounded overflow-hidden">
            <div className="p-5 border-b border-slate-200/80 dark:border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="space-y-1.5">
                <div className="flex flex-wrap items-center gap-2">
                  <h2 className="text-xl font-bold tracking-tight text-slate-900 dark:text-white">
                    {client.company_name}
                  </h2>
                  <StatusPill
                    label={client.status || "active"}
                    tone={CLIENT_STATUS_TONE[client.status] ?? "emerald"}
                  />
                  {client.industry && (
                    <span className="px-2 py-0.5 rounded border border-orange-200/80 dark:border-orange-500/30 text-[11px] font-medium bg-orange-50 dark:bg-orange-500/15 text-[#ea580c] dark:text-orange-400">
                      {client.industry}
                    </span>
                  )}
                </div>
                <div className="flex flex-wrap items-center gap-4 text-xs text-slate-500 dark:text-slate-400">
                  <span className="inline-flex items-center gap-1">
                    <Building2 className="h-3.5 w-3.5" />
                    <span>
                      {client.contact_name}
                      {client.contact_job_title ? ` (${client.contact_job_title})` : ""}
                    </span>
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <Mail className="h-3.5 w-3.5" />
                    {client.email}
                  </span>
                  {client.phone && (
                    <span className="inline-flex items-center gap-1">
                      <Phone className="h-3.5 w-3.5" />
                      {client.country_code ? `${client.country_code} ` : ""}
                      {client.phone}
                    </span>
                  )}
                  {client.website && (
                    <a
                      href={
                        /^https?:\/\//i.test(client.website)
                          ? client.website
                          : `https://${client.website}`
                      }
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 hover:text-[#f97316] transition-colors"
                    >
                      <Globe className="h-3.5 w-3.5" />
                      <span>{client.website.replace(/^https?:\/\//i, "")}</span>
                    </a>
                  )}
                </div>
              </div>
            </div>

            <div
              role="tablist"
              aria-label="Client details tabs"
              className="crm-tablist px-5"
            >
              {(
                [
                  { key: "profile", label: "Profile", icon: Building2 },
                  { key: "documents", label: "Documents", icon: FileText },
                  { key: "comms", label: "Communications", icon: MessageSquare },
                  { key: "history", label: "History", icon: History },
                ] as const
              ).map((t) => {
                const Icon = t.icon;
                return (
                  <button
                    key={t.key}
                    type="button"
                    role="tab"
                    aria-selected={tab === t.key}
                    onClick={() => setTab(t.key)}
                    className="crm-tab inline-flex items-center gap-1.5"
                  >
                    <Icon className="h-3.5 w-3.5" />
                    <span>{t.label}</span>
                  </button>
                );
              })}
            </div>

            <div className="p-5">
              {tab === "profile" && (
                <ClientProfileTab
                  client={client}
                  teamMembers={teamMembers}
                  isEditing={isEditing}
                  onStopEditing={() => setIsEditing(false)}
                />
              )}
              {tab === "documents" && (
                <ClientDocumentsTab
                  clientId={client.id}
                  canEdit={canEdit}
                  canDelete={canDelete}
                />
              )}
              {tab === "comms" && (
                <ClientCommsTab clientId={client.id} canEdit={canEdit} />
              )}
              {tab === "history" && <ClientHistoryTab clientId={client.id} />}
            </div>
          </div>
        )}
      </div>
    </CrmShell>
  );
}
