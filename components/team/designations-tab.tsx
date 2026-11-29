"use client";

import React, { useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Briefcase, Trash2 } from "lucide-react";
import { useToast } from "@/components/providers/toast-provider";
import { ConfirmDeleteModal } from "@/components/ui/confirm-delete-modal";
import { RowIconAction, TableFooter } from "@/components/ui/table-badges";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import type { DesignationRecord } from "./types";

interface DesignationsTabProps {
  designations: DesignationRecord[];
  isLoading: boolean;
  isAdmin: boolean;
  showModal: boolean;
  onCloseModal: () => void;
}

export function DesignationsTab({
  designations,
  isLoading,
  isAdmin,
  showModal,
  onCloseModal,
}: DesignationsTabProps) {
  const queryClient = useQueryClient();
  const toast = useToast();
  const [form, setForm] = useState({ title: "", department: "" });
  const [deleteTarget, setDeleteTarget] = useState<DesignationRecord | null>(null);

  const createDesig = useMutation({
    mutationFn: async (payload: typeof form) => {
      const res = await fetch("/api/designations", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Failed to create designation");
      return json.designation;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["designations"] });
      setForm({ title: "", department: "" });
      onCloseModal();
      toast.success("Designation created");
    },
    onError: (err: Error) => toast.error(err.message),
  });

  const deleteDesig = useMutation({
    mutationFn: async (id: string) => {
      const res = await fetch(`/api/designations?id=${id}`, { method: "DELETE" });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Failed to delete designation");
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["designations"] });
      setDeleteTarget(null);
      toast.success("Designation deleted");
    },
    onError: (err: Error) => toast.error(err.message),
  });

  return (
    <>
      <div>
        {isLoading ? (
          <p className="text-xs text-slate-500 py-14 text-center">
            Loading designations...
          </p>
        ) : designations.length === 0 ? (
          <p className="text-xs text-slate-500 py-14 text-center">
            No designations yet. Add your first designation.
          </p>
        ) : (
          <>
            <div
              tabIndex={0}
              role="region"
              aria-label="Designations table"
              className="crm-table-wrapper"
            >
              <table className="crm-table">
                <thead>
                  <tr>
                    <th>Title</th>
                    <th>Department</th>
                    <th className="text-right">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {designations.map((d) => (
                    <tr key={d.id}>
                      <td>
                        <div className="flex items-center gap-2.5 whitespace-nowrap">
                          <span
                            aria-hidden="true"
                            className="h-7 w-7 rounded bg-slate-100 dark:bg-slate-800 border border-slate-200/80 dark:border-slate-700 text-slate-600 dark:text-slate-300 inline-flex items-center justify-center shrink-0"
                          >
                            <Briefcase className="h-3.5 w-3.5" />
                          </span>
                          <span className="font-semibold text-slate-900 dark:text-white">
                            {d.title}
                          </span>
                        </div>
                      </td>
                      <td>
                        {d.department ? (
                          <span className="inline-flex px-2 py-0.5 rounded bg-slate-100/80 dark:bg-slate-800/80 text-slate-600 dark:text-slate-300 text-[11px] font-medium whitespace-nowrap">
                            {d.department}
                          </span>
                        ) : (
                          <span className="text-slate-400">—</span>
                        )}
                      </td>
                      <td>
                        <div className="flex items-center justify-end">
                          {isAdmin && (
                            <RowIconAction
                              label={`Delete ${d.title}`}
                              danger
                              onClick={() => setDeleteTarget(d)}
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
              showing={designations.length}
              total={designations.length}
              noun="designations"
            />
          </>
        )}
      </div>

      <Dialog open={showModal && isAdmin} onOpenChange={(next) => !next && onCloseModal()}>
        <DialogContent className="space-y-4">
          <DialogHeader>
            <DialogTitle>Add Designation</DialogTitle>
          </DialogHeader>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              createDesig.mutate(form);
            }}
            className="space-y-3"
          >
              <Input
                required
                placeholder="Designation Title (e.g. SOC Lead) *"
                value={form.title}
                onChange={(e) => setForm({ ...form, title: e.target.value })}
              />
              <Input
                placeholder="Department (e.g. Security Operations)"
                value={form.department}
                onChange={(e) =>
                  setForm({ ...form, department: e.target.value })
                }
              />
              <div className="flex justify-end gap-2 pt-2">
                <Button type="button" variant="outline" onClick={onCloseModal}>
                  Cancel
                </Button>
                <Button type="submit" disabled={createDesig.isPending}>
                  {createDesig.isPending ? "Saving..." : "Save Designation"}
                </Button>
              </div>
            </form>
        </DialogContent>
      </Dialog>

      <ConfirmDeleteModal
        open={Boolean(deleteTarget)}
        title="Delete Designation"
        description={`Are you sure you want to delete "${deleteTarget?.title ?? ""}"? This action cannot be undone.`}
        isPending={deleteDesig.isPending}
        onConfirm={() => deleteTarget && deleteDesig.mutate(deleteTarget.id)}
        onCancel={() => setDeleteTarget(null)}
      />
    </>
  );
}
