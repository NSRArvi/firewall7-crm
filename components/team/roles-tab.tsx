"use client";

import React, { useState, useEffect } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Pencil, Shield, Trash2 } from "lucide-react";
import { useToast } from "@/components/providers/toast-provider";
import { ConfirmDeleteModal } from "@/components/ui/confirm-delete-modal";
import { RowIconAction, TableFooter } from "@/components/ui/table-badges";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  CRM_MODULES,
  emptyPermissions,
  type CrmModule,
  type PermissionAction,
  type RolePermissions,
} from "@/lib/permissions";
import type { RoleRecord } from "./types";

const ACTIONS: PermissionAction[] = ["view", "create", "edit", "delete"];

interface RolesTabProps {
  roles: RoleRecord[];
  isLoading: boolean;
  isAdmin: boolean;
  showModal: boolean;
  editingRole: RoleRecord | null;
  onEditRole: (role: RoleRecord) => void;
  onCloseModal: () => void;
}

export function RolesTab({
  roles,
  isLoading,
  isAdmin,
  showModal,
  editingRole,
  onEditRole,
  onCloseModal,
}: RolesTabProps) {
  const queryClient = useQueryClient();
  const toast = useToast();
  const [deleteTarget, setDeleteTarget] = useState<RoleRecord | null>(null);

  const [roleForm, setRoleForm] = useState<{
    name: string;
    description: string;
    permissions: RolePermissions;
  }>({
    name: "",
    description: "",
    permissions: emptyPermissions(),
  });

  useEffect(() => {
    if (editingRole) {
      setRoleForm({
        name: editingRole.name,
        description: editingRole.description ?? "",
        permissions: { ...emptyPermissions(), ...editingRole.permissions },
      });
    } else {
      setRoleForm({
        name: "",
        description: "",
        permissions: emptyPermissions(),
      });
    }
  }, [editingRole, showModal]);

  const saveRole = useMutation({
    mutationFn: async () => {
      const method = editingRole ? "PATCH" : "POST";
      const body = editingRole ? { id: editingRole.id, ...roleForm } : roleForm;
      const res = await fetch("/api/roles", {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Failed to save role");
      return json.role;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["roles"] });
      queryClient.invalidateQueries({ queryKey: ["team"] });
      onCloseModal();
      toast.success(editingRole ? "Role updated" : "Role created");
    },
    onError: (err: Error) => toast.error(err.message),
  });

  const deleteRole = useMutation({
    mutationFn: async (id: string) => {
      const res = await fetch(`/api/roles?id=${id}`, { method: "DELETE" });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Failed to delete role");
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["roles"] });
      setDeleteTarget(null);
      toast.success("Role deleted");
    },
    onError: (err: Error) => toast.error(err.message),
  });

  const togglePermission = (mod: CrmModule, action: PermissionAction) => {
    setRoleForm((prev) => ({
      ...prev,
      permissions: {
        ...prev.permissions,
        [mod]: {
          ...prev.permissions[mod],
          [action]: !prev.permissions[mod]?.[action],
        },
      },
    }));
  };

  return (
    <>
      <div>
        {isLoading ? (
          <p className="text-xs text-slate-500 py-14 text-center">
            Loading roles...
          </p>
        ) : (
          <>
            <div
              tabIndex={0}
              role="region"
              aria-label="Roles table"
              className="crm-table-wrapper"
            >
              <table className="crm-table">
                <thead>
                  <tr>
                    <th>Role</th>
                    <th>Description</th>
                    <th className="text-right">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {roles.map((r) => (
                    <tr key={r.id}>
                      <td>
                        <div className="flex items-center gap-2.5 whitespace-nowrap">
                          <span
                            aria-hidden="true"
                            className="h-7 w-7 rounded bg-orange-50 dark:bg-orange-500/15 border border-orange-200/70 dark:border-orange-500/30 text-[#ea580c] dark:text-orange-400 inline-flex items-center justify-center shrink-0"
                          >
                            <Shield className="h-3.5 w-3.5" />
                          </span>
                          <span className="font-semibold text-slate-900 dark:text-white">
                            {r.name}
                          </span>
                          {r.is_system && (
                            <span className="px-2 py-0.5 rounded border border-orange-200/80 dark:border-orange-500/30 text-[10px] font-semibold bg-orange-50/90 dark:bg-orange-500/15 text-[#ea580c] dark:text-orange-400">
                              System
                            </span>
                          )}
                        </div>
                      </td>
                      <td className="text-slate-500 dark:text-slate-400">
                        <span className="crm-cell-truncate max-w-[360px]">
                          {r.description || "—"}
                        </span>
                      </td>
                      <td>
                        {isAdmin && (
                          <div className="flex items-center justify-end gap-1">
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={() => onEditRole(r)}
                            >
                              <Pencil className="h-3.5 w-3.5" />
                              <span>Permissions</span>
                            </Button>
                            {!r.is_system && (
                              <RowIconAction
                                label={`Delete ${r.name} role`}
                                danger
                                onClick={() => setDeleteTarget(r)}
                              >
                                <Trash2 className="h-3.5 w-3.5" />
                              </RowIconAction>
                            )}
                          </div>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <TableFooter
              showing={roles.length}
              total={roles.length}
              noun="roles"
            />
          </>
        )}
      </div>

      <Dialog open={showModal && isAdmin} onOpenChange={(next) => !next && onCloseModal()}>
        <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto space-y-4">
          <DialogHeader>
            <DialogTitle>
              {editingRole ? "Edit Role & Permissions" : "Create Custom Role"}
            </DialogTitle>
          </DialogHeader>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              saveRole.mutate();
            }}
            className="space-y-4"
          >
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <Input
                  required
                  placeholder="Role Name (e.g. Sales Lead) *"
                  value={roleForm.name}
                  onChange={(e) =>
                    setRoleForm({ ...roleForm, name: e.target.value })
                  }
                />
                <Input
                  placeholder="Description"
                  value={roleForm.description}
                  onChange={(e) =>
                    setRoleForm({ ...roleForm, description: e.target.value })
                  }
                />
              </div>

              <div className="rounded border border-slate-200 dark:border-slate-800 overflow-hidden">
                <table className="w-full text-xs">
                  <thead className="bg-slate-50 dark:bg-slate-800/60 text-slate-600 dark:text-slate-300 border-b border-slate-200 dark:border-slate-800">
                    <tr>
                      <th className="text-left px-3 py-2.5 font-semibold">Module</th>
                      {ACTIONS.map((a) => (
                        <th key={a} className="text-center px-3 py-2.5 font-semibold capitalize">
                          {a}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200/70 dark:divide-slate-800">
                    {CRM_MODULES.map((mod) => (
                      <tr key={mod.key} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40">
                        <td className="px-3 py-2.5 font-medium text-slate-800 dark:text-slate-200">
                          {mod.label}
                        </td>
                        {ACTIONS.map((action) => (
                          <td key={action} className="text-center px-3 py-2.5">
                            <div className="flex justify-center">
                              <Checkbox
                                checked={Boolean(roleForm.permissions[mod.key]?.[action])}
                                onCheckedChange={() => togglePermission(mod.key, action)}
                              />
                            </div>
                          </td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <Button type="button" variant="outline" onClick={onCloseModal}>
                  Cancel
                </Button>
                <Button type="submit" disabled={saveRole.isPending}>
                  {saveRole.isPending ? "Saving..." : "Save Role"}
                </Button>
              </div>
            </form>
        </DialogContent>
      </Dialog>

      <ConfirmDeleteModal
        open={Boolean(deleteTarget)}
        title="Delete Role"
        description={`Are you sure you want to delete the "${deleteTarget?.name ?? ""}" role? Members assigned to this role will lose its permissions.`}
        isPending={deleteRole.isPending}
        onConfirm={() => deleteTarget && deleteRole.mutate(deleteTarget.id)}
        onCancel={() => setDeleteTarget(null)}
      />
    </>
  );
}
