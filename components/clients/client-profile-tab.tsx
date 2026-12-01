"use client";

import React, { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { DatePicker } from "@/components/ui/date-picker";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { StatusPill, type StatusTone } from "@/components/ui/table-badges";
import { COUNTRY_CODES, TIMEZONES } from "@/lib/lead-options";
import {
  useUpdateClient,
  type ClientRecord,
  type ClientStatus,
} from "@/hooks/use-clients";
import { Building2, CreditCard, ShieldCheck, Users } from "lucide-react";

const CLIENT_STATUSES: { value: ClientStatus; label: string; tone: StatusTone }[] = [
  { value: "active", label: "Active", tone: "emerald" },
  { value: "onboarding", label: "Onboarding", tone: "blue" },
  { value: "retainer", label: "Retainer", tone: "purple" },
  { value: "inactive", label: "Inactive", tone: "neutral" },
];

const COMPANY_SIZES = ["1–10", "11–50", "51–200", "201–500", "500+"];

const PAYMENT_TERMS = [
  "Due on receipt",
  "Net 7",
  "Net 15",
  "Net 30",
  "Net 60",
];

const COMPLIANCE_OPTIONS = [
  "ISO 27001",
  "SOC 2",
  "Essential Eight",
  "PCI-DSS",
  "HIPAA",
  "GDPR",
  "NIST CSF",
];

interface ClientProfileTabProps {
  client: ClientRecord;
  teamMembers: { id: string; full_name: string }[];
  isEditing: boolean;
  onStopEditing: () => void;
}

function buildFormState(client: ClientRecord) {
  return {
    company_name: client.company_name,
    contact_name: client.contact_name,
    contact_job_title: client.contact_job_title ?? "",
    email: client.email,
    country_code: client.country_code ?? "+61",
    phone: client.phone ?? "",
    industry: client.industry ?? "",
    address: client.address ?? "",
    website: client.website ?? "",
    company_size: client.company_size ?? "",
    status: (client.status ?? "active") as ClientStatus,
    account_manager_id: client.account_manager_id ?? "",
    timezone: client.timezone ?? "",
    tax_id: client.tax_id ?? "",
    billing_email: client.billing_email ?? "",
    payment_terms: client.payment_terms ?? "",
    secondary_contact_name: client.secondary_contact_name ?? "",
    secondary_contact_email: client.secondary_contact_email ?? "",
    secondary_contact_phone: client.secondary_contact_phone ?? "",
    compliance_frameworks: client.compliance_frameworks ?? [],
    contract_renewal_date: client.contract_renewal_date ?? "",
    notes: client.notes ?? "",
  };
}

export function ClientProfileTab({
  client,
  teamMembers,
  isEditing,
  onStopEditing,
}: ClientProfileTabProps) {
  const updateClient = useUpdateClient();
  const [editForm, setEditForm] = useState(() => buildFormState(client));

  useEffect(() => {
    setEditForm(buildFormState(client));
  }, [client, isEditing]);

  const toggleFramework = (framework: string) => {
    setEditForm((prev) => ({
      ...prev,
      compliance_frameworks: prev.compliance_frameworks.includes(framework)
        ? prev.compliance_frameworks.filter((f) => f !== framework)
        : [...prev.compliance_frameworks, framework],
    }));
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    await updateClient.mutateAsync({
      id: client.id,
      company_name: editForm.company_name,
      contact_name: editForm.contact_name,
      contact_job_title: editForm.contact_job_title || null,
      email: editForm.email,
      country_code: editForm.phone ? editForm.country_code || null : null,
      phone: editForm.phone || null,
      industry: editForm.industry || null,
      address: editForm.address || null,
      website: editForm.website || null,
      company_size: editForm.company_size || null,
      status: editForm.status,
      account_manager_id: editForm.account_manager_id || null,
      timezone: editForm.timezone || null,
      tax_id: editForm.tax_id || null,
      billing_email: editForm.billing_email || null,
      payment_terms: editForm.payment_terms || null,
      secondary_contact_name: editForm.secondary_contact_name || null,
      secondary_contact_email: editForm.secondary_contact_email || null,
      secondary_contact_phone: editForm.secondary_contact_phone || null,
      compliance_frameworks: editForm.compliance_frameworks,
      contract_renewal_date: editForm.contract_renewal_date || null,
      notes: editForm.notes || null,
    });
    onStopEditing();
  };

  const statusMeta =
    CLIENT_STATUSES.find((s) => s.value === client.status) ?? CLIENT_STATUSES[0];

  if (!isEditing) {
    return (
      <div className="space-y-4 text-xs">
        {/* 1. Company & Account */}
        <section className="rounded border border-slate-200/80 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-900/40 p-4 space-y-3">
          <div className="flex items-center gap-2 text-xs font-semibold text-slate-900 dark:text-white">
            <Building2 className="h-3.5 w-3.5 text-[#f97316]" />
            <span>Company & Account</span>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            <div>
              <p className="text-slate-500 dark:text-slate-400">Account Status</p>
              <div className="mt-1">
                <StatusPill label={statusMeta.label} tone={statusMeta.tone} />
              </div>
            </div>
            <div>
              <p className="text-slate-500 dark:text-slate-400">Account Manager</p>
              <p className="font-medium text-slate-900 dark:text-white mt-1">
                {client.account_manager?.full_name || "Unassigned"}
              </p>
            </div>
            <div>
              <p className="text-slate-500 dark:text-slate-400">Industry</p>
              <p className="font-medium text-slate-900 dark:text-white mt-1">
                {client.industry || "—"}
              </p>
            </div>
            <div>
              <p className="text-slate-500 dark:text-slate-400">Company Size</p>
              <p className="font-medium text-slate-900 dark:text-white mt-1">
                {client.company_size ? `${client.company_size} employees` : "—"}
              </p>
            </div>
            <div>
              <p className="text-slate-500 dark:text-slate-400">Website</p>
              {client.website ? (
                <a
                  href={
                    /^https?:\/\//i.test(client.website)
                      ? client.website
                      : `https://${client.website}`
                  }
                  target="_blank"
                  rel="noopener noreferrer"
                  className="font-medium text-[#ea580c] dark:text-orange-400 hover:underline mt-1 inline-block break-all"
                >
                  {client.website}
                </a>
              ) : (
                <p className="font-medium text-slate-900 dark:text-white mt-1">—</p>
              )}
            </div>
            <div>
              <p className="text-slate-500 dark:text-slate-400">Timezone</p>
              <p className="font-medium text-slate-900 dark:text-white mt-1">
                {client.timezone || "—"}
              </p>
            </div>
            <div className="sm:col-span-2 lg:col-span-3">
              <p className="text-slate-500 dark:text-slate-400">Address</p>
              <p className="font-medium text-slate-900 dark:text-white mt-1">
                {client.address || "—"}
              </p>
            </div>
          </div>
        </section>

        {/* 2. Billing & Legal */}
        <section className="rounded border border-slate-200/80 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-900/40 p-4 space-y-3">
          <div className="flex items-center gap-2 text-xs font-semibold text-slate-900 dark:text-white">
            <CreditCard className="h-3.5 w-3.5 text-[#f97316]" />
            <span>Billing & Legal</span>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <p className="text-slate-500 dark:text-slate-400">Tax ID / ABN / VAT</p>
              <p className="font-medium text-slate-900 dark:text-white mt-1 font-mono">
                {client.tax_id || "—"}
              </p>
            </div>
            <div>
              <p className="text-slate-500 dark:text-slate-400">Billing Email</p>
              <p className="font-medium text-slate-900 dark:text-white mt-1">
                {client.billing_email || client.email}
              </p>
            </div>
            <div>
              <p className="text-slate-500 dark:text-slate-400">Payment Terms</p>
              <p className="font-medium text-slate-900 dark:text-white mt-1">
                {client.payment_terms || "—"}
              </p>
            </div>
          </div>
        </section>

        {/* 3. Contacts */}
        <section className="rounded border border-slate-200/80 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-900/40 p-4 space-y-3">
          <div className="flex items-center gap-2 text-xs font-semibold text-slate-900 dark:text-white">
            <Users className="h-3.5 w-3.5 text-[#f97316]" />
            <span>Contacts</span>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="p-3 rounded border border-slate-200/70 dark:border-slate-800 bg-white dark:bg-slate-950 space-y-1">
              <p className="text-[11px] font-semibold uppercase tracking-wide text-slate-400">
                Primary Contact
              </p>
              <p className="font-semibold text-slate-900 dark:text-white">
                {client.contact_name}
                {client.contact_job_title ? ` — ${client.contact_job_title}` : ""}
              </p>
              <p className="text-slate-500 dark:text-slate-400">{client.email}</p>
              {client.phone && (
                <p className="text-slate-500 dark:text-slate-400 tabular-nums">
                  {client.country_code ? `${client.country_code} ` : ""}
                  {client.phone}
                </p>
              )}
            </div>
            <div className="p-3 rounded border border-slate-200/70 dark:border-slate-800 bg-white dark:bg-slate-950 space-y-1">
              <p className="text-[11px] font-semibold uppercase tracking-wide text-slate-400">
                Secondary / Technical Contact
              </p>
              {client.secondary_contact_name ? (
                <>
                  <p className="font-semibold text-slate-900 dark:text-white">
                    {client.secondary_contact_name}
                  </p>
                  <p className="text-slate-500 dark:text-slate-400">
                    {client.secondary_contact_email || "—"}
                  </p>
                  {client.secondary_contact_phone && (
                    <p className="text-slate-500 dark:text-slate-400 tabular-nums">
                      {client.secondary_contact_phone}
                    </p>
                  )}
                </>
              ) : (
                <p className="text-slate-400">No secondary contact added</p>
              )}
            </div>
          </div>
        </section>

        {/* 4. Cybersecurity & Contract Context */}
        <section className="rounded border border-slate-200/80 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-900/40 p-4 space-y-3">
          <div className="flex items-center gap-2 text-xs font-semibold text-slate-900 dark:text-white">
            <ShieldCheck className="h-3.5 w-3.5 text-[#f97316]" />
            <span>Cybersecurity & Contract Context</span>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="sm:col-span-2">
              <p className="text-slate-500 dark:text-slate-400">
                Compliance Targets
              </p>
              {(client.compliance_frameworks ?? []).length > 0 ? (
                <div className="flex flex-wrap gap-1.5 mt-1.5">
                  {(client.compliance_frameworks ?? []).map((fw) => (
                    <span
                      key={fw}
                      className="px-2 py-0.5 rounded border border-orange-200/80 dark:border-orange-500/30 bg-orange-50/90 dark:bg-orange-500/15 text-[#ea580c] dark:text-orange-400 text-[11px] font-medium"
                    >
                      {fw}
                    </span>
                  ))}
                </div>
              ) : (
                <p className="font-medium text-slate-900 dark:text-white mt-1">—</p>
              )}
            </div>
            <div>
              <p className="text-slate-500 dark:text-slate-400">
                Contract Renewal Date
              </p>
              <p className="font-medium text-slate-900 dark:text-white mt-1 tabular-nums">
                {client.contract_renewal_date || "—"}
              </p>
            </div>
            <div className="sm:col-span-3">
              <p className="text-slate-500 dark:text-slate-400">
                Environment & Account Notes
              </p>
              <p className="font-medium text-slate-800 dark:text-slate-200 mt-1 whitespace-pre-line">
                {client.notes || "—"}
              </p>
            </div>
          </div>
        </section>
      </div>
    );
  }

  return (
    <form onSubmit={handleSave} className="space-y-5">
      {/* 1. Company & Account */}
      <section className="rounded border border-slate-200/80 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-900/40 p-4 space-y-3">
        <div className="flex items-center gap-2 text-xs font-semibold text-slate-900 dark:text-white">
          <Building2 className="h-3.5 w-3.5 text-[#f97316]" />
          <span>Company & Account</span>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
          <div className="space-y-1">
            <Label>Company Name *</Label>
            <Input
              required
              value={editForm.company_name}
              onChange={(e) =>
                setEditForm({ ...editForm, company_name: e.target.value })
              }
            />
          </div>
          <div className="space-y-1">
            <Label>Account Status</Label>
            <Select
              value={editForm.status}
              onValueChange={(val) =>
                setEditForm({ ...editForm, status: val as ClientStatus })
              }
            >
              <SelectTrigger className="h-10 text-sm">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {CLIENT_STATUSES.map((s) => (
                  <SelectItem key={s.value} value={s.value}>
                    {s.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-1">
            <Label>Account Manager</Label>
            <Select
              value={editForm.account_manager_id || "unassigned"}
              onValueChange={(val) =>
                setEditForm({
                  ...editForm,
                  account_manager_id: val === "unassigned" ? "" : val,
                })
              }
            >
              <SelectTrigger className="h-10 text-sm">
                <SelectValue placeholder="Unassigned" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="unassigned">Unassigned</SelectItem>
                {teamMembers.map((m) => (
                  <SelectItem key={m.id} value={m.id}>
                    {m.full_name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-1">
            <Label>Industry</Label>
            <Input
              placeholder="FinTech / Healthcare"
              value={editForm.industry}
              onChange={(e) =>
                setEditForm({ ...editForm, industry: e.target.value })
              }
            />
          </div>
          <div className="space-y-1">
            <Label>Company Size</Label>
            <Select
              value={editForm.company_size || "none"}
              onValueChange={(val) =>
                setEditForm({
                  ...editForm,
                  company_size: val === "none" ? "" : val,
                })
              }
            >
              <SelectTrigger className="h-10 text-sm">
                <SelectValue placeholder="Select size" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="none">Unspecified</SelectItem>
                {COMPANY_SIZES.map((size) => (
                  <SelectItem key={size} value={size}>
                    {size} employees
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-1">
            <Label>Website</Label>
            <Input
              placeholder="https://company.com"
              value={editForm.website}
              onChange={(e) =>
                setEditForm({ ...editForm, website: e.target.value })
              }
            />
          </div>
          <div className="space-y-1">
            <Label>Timezone</Label>
            <Select
              value={editForm.timezone || "none"}
              onValueChange={(val) =>
                setEditForm({
                  ...editForm,
                  timezone: val === "none" ? "" : val,
                })
              }
            >
              <SelectTrigger className="h-10 text-sm">
                <SelectValue placeholder="Select timezone" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="none">Unspecified</SelectItem>
                {TIMEZONES.map((tz) => (
                  <SelectItem key={tz} value={tz}>
                    {tz}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-1 sm:col-span-2">
            <Label>Address</Label>
            <Input
              placeholder="123 Collins St, Melbourne VIC"
              value={editForm.address}
              onChange={(e) =>
                setEditForm({ ...editForm, address: e.target.value })
              }
            />
          </div>
        </div>
      </section>

      {/* 2. Billing & Legal */}
      <section className="rounded border border-slate-200/80 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-900/40 p-4 space-y-3">
        <div className="flex items-center gap-2 text-xs font-semibold text-slate-900 dark:text-white">
          <CreditCard className="h-3.5 w-3.5 text-[#f97316]" />
          <span>Billing & Legal</span>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div className="space-y-1">
            <Label>Tax ID / ABN / VAT</Label>
            <Input
              placeholder="ABN 12 345 678 901"
              value={editForm.tax_id}
              onChange={(e) =>
                setEditForm({ ...editForm, tax_id: e.target.value })
              }
            />
          </div>
          <div className="space-y-1">
            <Label>Billing Email</Label>
            <Input
              type="email"
              placeholder="accounts@company.com"
              value={editForm.billing_email}
              onChange={(e) =>
                setEditForm({ ...editForm, billing_email: e.target.value })
              }
            />
          </div>
          <div className="space-y-1">
            <Label>Payment Terms</Label>
            <Select
              value={editForm.payment_terms || "none"}
              onValueChange={(val) =>
                setEditForm({
                  ...editForm,
                  payment_terms: val === "none" ? "" : val,
                })
              }
            >
              <SelectTrigger className="h-10 text-sm">
                <SelectValue placeholder="Select terms" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="none">Unspecified</SelectItem>
                {PAYMENT_TERMS.map((term) => (
                  <SelectItem key={term} value={term}>
                    {term}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </div>
      </section>

      {/* 3. Contacts */}
      <section className="rounded border border-slate-200/80 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-900/40 p-4 space-y-3">
        <div className="flex items-center gap-2 text-xs font-semibold text-slate-900 dark:text-white">
          <Users className="h-3.5 w-3.5 text-[#f97316]" />
          <span>Contacts</span>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
          <div className="space-y-1">
            <Label>Primary Contact Name *</Label>
            <Input
              required
              value={editForm.contact_name}
              onChange={(e) =>
                setEditForm({ ...editForm, contact_name: e.target.value })
              }
            />
          </div>
          <div className="space-y-1">
            <Label>Primary Job Title</Label>
            <Input
              placeholder="CISO / CTO"
              value={editForm.contact_job_title}
              onChange={(e) =>
                setEditForm({ ...editForm, contact_job_title: e.target.value })
              }
            />
          </div>
          <div className="space-y-1">
            <Label>Primary Email *</Label>
            <Input
              required
              type="email"
              value={editForm.email}
              onChange={(e) =>
                setEditForm({ ...editForm, email: e.target.value })
              }
            />
          </div>
          <div className="grid grid-cols-3 gap-2">
            <div className="space-y-1">
              <Label>Code</Label>
              <Select
                value={editForm.country_code || "+61"}
                onValueChange={(val) =>
                  setEditForm({ ...editForm, country_code: val })
                }
              >
                <SelectTrigger className="h-10 text-sm">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {COUNTRY_CODES.map((c) => (
                    <SelectItem key={c.code} value={c.code}>
                      {c.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1 col-span-2">
              <Label>Primary Phone</Label>
              <Input
                value={editForm.phone}
                onChange={(e) =>
                  setEditForm({ ...editForm, phone: e.target.value })
                }
              />
            </div>
          </div>
          <div className="space-y-1">
            <Label>Secondary Contact Name</Label>
            <Input
              placeholder="IT / Security Lead"
              value={editForm.secondary_contact_name}
              onChange={(e) =>
                setEditForm({
                  ...editForm,
                  secondary_contact_name: e.target.value,
                })
              }
            />
          </div>
          <div className="space-y-1">
            <Label>Secondary Contact Email</Label>
            <Input
              type="email"
              placeholder="security@company.com"
              value={editForm.secondary_contact_email}
              onChange={(e) =>
                setEditForm({
                  ...editForm,
                  secondary_contact_email: e.target.value,
                })
              }
            />
          </div>
          <div className="space-y-1">
            <Label>Secondary Contact Phone</Label>
            <Input
              placeholder="+61 412 000 000"
              value={editForm.secondary_contact_phone}
              onChange={(e) =>
                setEditForm({
                  ...editForm,
                  secondary_contact_phone: e.target.value,
                })
              }
            />
          </div>
        </div>
      </section>

      {/* 4. Cybersecurity & Contract Context */}
      <section className="rounded border border-slate-200/80 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-900/40 p-4 space-y-3">
        <div className="flex items-center gap-2 text-xs font-semibold text-slate-900 dark:text-white">
          <ShieldCheck className="h-3.5 w-3.5 text-[#f97316]" />
          <span>Cybersecurity & Contract Context</span>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div className="space-y-1.5 sm:col-span-2">
            <Label>Compliance Targets</Label>
            <div className="flex flex-wrap gap-1.5">
              {COMPLIANCE_OPTIONS.map((fw) => {
                const selected = editForm.compliance_frameworks.includes(fw);
                return (
                  <button
                    key={fw}
                    type="button"
                    onClick={() => toggleFramework(fw)}
                    aria-pressed={selected}
                    className={`px-2.5 py-1 rounded border text-xs font-medium transition-colors cursor-pointer ${
                      selected
                        ? "border-orange-300 dark:border-orange-500/40 bg-orange-50 dark:bg-orange-500/15 text-[#ea580c] dark:text-orange-400"
                        : "border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
                    }`}
                  >
                    {fw}
                  </button>
                );
              })}
            </div>
          </div>
          <div className="space-y-1">
            <Label>Contract Renewal Date</Label>
            <DatePicker
              value={editForm.contract_renewal_date}
              onChange={(val) =>
                setEditForm({ ...editForm, contract_renewal_date: val })
              }
              placeholder="Pick renewal date"
            />
          </div>
          <div className="space-y-1 sm:col-span-3">
            <Label>Environment & Account Notes</Label>
            <textarea
              rows={3}
              placeholder="Cloud provider (AWS/Azure), critical assets, audit scope, or special instructions..."
              value={editForm.notes}
              onChange={(e) =>
                setEditForm({ ...editForm, notes: e.target.value })
              }
              className="w-full rounded border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-sm text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#f97316]/30 focus:border-[#f97316]"
            />
          </div>
        </div>
      </section>

      <div className="flex justify-end gap-2">
        <Button type="button" variant="outline" size="sm" onClick={onStopEditing}>
          Cancel
        </Button>
        <Button type="submit" size="sm" disabled={updateClient.isPending}>
          {updateClient.isPending ? "Saving..." : "Save Changes"}
        </Button>
      </div>
    </form>
  );
}
