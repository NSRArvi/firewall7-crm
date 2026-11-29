"use client";

import React, { useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { ShieldCheck, Eye, EyeOff, Save, Trash2 } from "lucide-react";
import { useToast } from "@/components/providers/toast-provider";
import { ConfirmDeleteModal } from "@/components/ui/confirm-delete-modal";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  AvatarBadge,
  RowIconAction,
  StatusPillSelect,
  TableFooter,
  type StatusOption,
} from "@/components/ui/table-badges";
import type {
  AccountStatus,
  DesignationRecord,
  RoleRecord,
  TeamMember,
} from "./types";

const MEMBER_STATUS_OPTIONS: StatusOption[] = [
  { value: "active", label: "Active", tone: "emerald" },
  { value: "inactive", label: "Inactive", tone: "neutral" },
];

interface MembersTabProps {
  members: TeamMember[];
  roles: RoleRecord[];
  designations: DesignationRecord[];
  isLoading: boolean;
  isAdmin: boolean;
  showModal: boolean;
  onCloseModal: () => void;
}

export function MembersTab({
  members,
  roles,
  designations,
  isLoading,
  isAdmin,
  showModal,
  onCloseModal,
}: MembersTabProps) {
  const queryClient = useQueryClient();
  const toast = useToast();
  const [showPassword, setShowPassword] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<TeamMember | null>(null);
  const [pendingEdits, setPendingEdits] = useState<
    Record<
      string,
      { role_id: string | null; designation_id: string | null; status: AccountStatus }
    >
  >({});
  const [form, setForm] = useState({
    full_name: "",
    email: "",
    password: "",
    role_id: "",
    designation_id: "",
  });

  const createMember = useMutation({
    mutationFn: async (payload: typeof form) => {
      const res = await fetch("/api/team", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Failed to add member");
      return json.member;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["team"] });
      setForm({ full_name: "", email: "", password: "", role_id: "", designation_id: "" });
      setShowPassword(false);
      onCloseModal();
      toast.success("Team member created successfully");
    },
    onError: (err: Error) => toast.error(err.message),
  });

  const updateMember = useMutation({
    mutationFn: async (payload: {
      id: string;
      role_id?: string | null;
      designation_id?: string | null;
      status?: AccountStatus;
    }) => {
      const res = await fetch("/api/team", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Failed to update member");
      return json.member;
    },
    onSuccess: (_data, variables) => {
      queryClient.invalidateQueries({ queryKey: ["team"] });
      setPendingEdits((prev) => {
        const next = { ...prev };
        delete next[variables.id];
        return next;
      });
      toast.success("Team member updated");
    },
    onError: (err: Error) => toast.error(err.message),
  });

  const deleteMember = useMutation({
    mutationFn: async (id: string) => {
      const res = await fetch(`/api/team?id=${id}`, { method: "DELETE" });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Failed to delete member");
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["team"] });
      setDeleteTarget(null);
      toast.success("Team member deleted");
    },
    onError: (err: Error) => toast.error(err.message),
  });

  const getDraft = (m: TeamMember) =>
    pendingEdits[m.id] ?? {
      role_id: m.role_id,
      designation_id: m.designation_id,
      status: m.status,
    };

  const setDraftField = (
    m: TeamMember,
    patch: Partial<{
      role_id: string | null;
      designation_id: string | null;
      status: AccountStatus;
    }>
  ) => {
    setPendingEdits((prev) => ({
      ...prev,
      [m.id]: { ...getDraft(m), ...patch },
    }));
  };

  const isDirty = (m: TeamMember) => {
    const d = pendingEdits[m.id];
    if (!d) return false;
    return (
      d.role_id !== m.role_id ||
      d.designation_id !== m.designation_id ||
      d.status !== m.status
    );
  };

  return (
    <>
      <div>
        {isLoading ? (
          <p className="text-xs text-slate-500 py-14 text-center">
            Loading team members...
          </p>
        ) : (
          <>
            <div
              tabIndex={0}
              role="region"
              aria-label="Team members table"
              className="crm-table-wrapper"
            >
              <table className="crm-table">
                <thead>
                  <tr>
                    <th>Member</th>
                    <th>Role</th>
                    <th>Designation</th>
                    <th>Status</th>
                    <th className="text-right">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {members.map((m) => (
                    <tr key={m.id}>
                      <td>
                        <div className="flex items-center gap-2.5 min-w-0 max-w-[260px]">
                          <AvatarBadge name={m.full_name} />
                          <div className="min-w-0 flex flex-col">
                            <div className="flex items-center gap-1.5 min-w-0">
                              <span className="crm-cell-truncate font-semibold text-slate-900 dark:text-white">
                                {m.full_name}
                              </span>
                              {m.role === "admin" && (
                                <ShieldCheck
                                  className="h-3.5 w-3.5 text-[#f97316] shrink-0"
                                  aria-label="Administrator"
                                />
                              )}
                            </div>
                            <span className="crm-cell-truncate text-[11px] text-slate-500 dark:text-slate-400">
                              {m.email}
                            </span>
                          </div>
                        </div>
                      </td>

                      <td>
                        {isAdmin && m.role !== "admin" ? (
                          <Select
                            value={getDraft(m).role_id ?? "none"}
                            onValueChange={(val) =>
                              setDraftField(m, {
                                role_id: val === "none" ? null : val,
                              })
                            }
                          >
                            <SelectTrigger className="w-[140px] h-7 px-2.5 text-xs bg-slate-50/90 dark:bg-slate-900/70 border-slate-200/90 dark:border-slate-700/80 shadow-none">
                              <SelectValue placeholder="Select Role" />
                            </SelectTrigger>
                            <SelectContent>
                              <SelectItem value="none">Select Role</SelectItem>
                              {roles.map((r) => (
                                <SelectItem key={r.id} value={r.id}>
                                  {r.name}
                                </SelectItem>
                              ))}
                            </SelectContent>
                          </Select>
                        ) : (
                          <span className="inline-flex items-center h-6 px-2.5 rounded border border-orange-200/80 dark:border-orange-500/30 bg-orange-50/90 dark:bg-orange-500/15 text-[#ea580c] dark:text-orange-400 text-[11px] font-semibold capitalize whitespace-nowrap">
                            {m.role_info?.name ?? m.role}
                          </span>
                        )}
                      </td>

                      <td>
                        {isAdmin && m.role !== "admin" ? (
                          <Select
                            value={getDraft(m).designation_id ?? "none"}
                            onValueChange={(val) =>
                              setDraftField(m, {
                                designation_id: val === "none" ? null : val,
                              })
                            }
                          >
                            <SelectTrigger className="w-[164px] h-7 px-2.5 text-xs bg-slate-50/90 dark:bg-slate-900/70 border-slate-200/90 dark:border-slate-700/80 shadow-none">
                              <SelectValue placeholder="No Designation" />
                            </SelectTrigger>
                            <SelectContent>
                              <SelectItem value="none">
                                No Designation
                              </SelectItem>
                              {designations.map((d) => (
                                <SelectItem key={d.id} value={d.id}>
                                  {d.title}
                                </SelectItem>
                              ))}
                            </SelectContent>
                          </Select>
                        ) : (
                          <span className="text-slate-600 dark:text-slate-400">
                            {m.designation_info?.title ?? "—"}
                          </span>
                        )}
                      </td>

                      <td>
                        <StatusPillSelect
                          value={getDraft(m).status}
                          options={MEMBER_STATUS_OPTIONS}
                          canEdit={isAdmin && m.role !== "admin"}
                          onChange={(val) =>
                            setDraftField(m, {
                              status: val as AccountStatus,
                            })
                          }
                        />
                      </td>

                      <td>
                        <div className="flex items-center justify-end gap-1">
                          {isAdmin && m.role !== "admin" && isDirty(m) && (
                            <Button
                              size="sm"
                              onClick={() =>
                                updateMember.mutate({
                                  id: m.id,
                                  ...getDraft(m),
                                })
                              }
                              disabled={updateMember.isPending}
                            >
                              <Save className="h-3.5 w-3.5" />
                              <span>Save</span>
                            </Button>
                          )}
                          {isAdmin && m.role !== "admin" && (
                            <RowIconAction
                              label={`Delete ${m.full_name}`}
                              danger
                              onClick={() => setDeleteTarget(m)}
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
              showing={members.length}
              total={members.length}
              noun="members"
            />
          </>
        )}
      </div>

      <Dialog open={showModal && isAdmin} onOpenChange={(next) => !next && onCloseModal()}>
        <DialogContent className="space-y-4">
          <DialogHeader>
            <DialogTitle>Add Team Member</DialogTitle>
          </DialogHeader>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              createMember.mutate(form);
            }}
            className="space-y-3"
          >
              <Input
                required
                placeholder="Full Name *"
                value={form.full_name}
                onChange={(e) =>
                  setForm({ ...form, full_name: e.target.value })
                }
              />
              <Input
                required
                type="email"
                placeholder="Email *"
                value={form.email}
                onChange={(e) => setForm({ ...form, email: e.target.value })}
              />
              <div className="relative">
                <Input
                  required
                  type={showPassword ? "text" : "password"}
                  minLength={6}
                  placeholder="Temporary Password (min 6 chars) *"
                  value={form.password}
                  onChange={(e) =>
                    setForm({ ...form, password: e.target.value })
                  }
                  className="pr-10"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 cursor-pointer"
                  aria-label={showPassword ? "Hide password" : "Show password"}
                >
                  {showPassword ? (
                    <EyeOff className="h-4 w-4" />
                  ) : (
                    <Eye className="h-4 w-4" />
                  )}
                </button>
              </div>
              <Select
                value={form.role_id || "none"}
                onValueChange={(val) =>
                  setForm({ ...form, role_id: val === "none" ? "" : val })
                }
              >
                <SelectTrigger className="h-10 text-sm">
                  <SelectValue placeholder="Select Role *" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="none">Select Role *</SelectItem>
                  {roles.map((r) => (
                    <SelectItem key={r.id} value={r.id}>
                      {r.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <Select
                value={form.designation_id || "none"}
                onValueChange={(val) =>
                  setForm({ ...form, designation_id: val === "none" ? "" : val })
                }
              >
                <SelectTrigger className="h-10 text-sm">
                  <SelectValue placeholder="Select Designation (optional)" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="none">Select Designation (optional)</SelectItem>
                  {designations.map((d) => (
                    <SelectItem key={d.id} value={d.id}>
                      {d.title}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <div className="flex justify-end gap-2 pt-2">
                <Button type="button" variant="outline" onClick={onCloseModal}>
                  Cancel
                </Button>
                <Button type="submit" disabled={createMember.isPending}>
                  {createMember.isPending ? "Creating..." : "Create Member"}
                </Button>
              </div>
            </form>
        </DialogContent>
      </Dialog>

      <ConfirmDeleteModal
        open={Boolean(deleteTarget)}
        title="Delete Team Member"
        description={`Are you sure you want to delete "${deleteTarget?.full_name ?? ""}" (${deleteTarget?.email ?? ""})? They will immediately lose access to the CRM.`}
        isPending={deleteMember.isPending}
        onConfirm={() => deleteTarget && deleteMember.mutate(deleteTarget.id)}
        onCancel={() => setDeleteTarget(null)}
      />
    </>
  );
}
