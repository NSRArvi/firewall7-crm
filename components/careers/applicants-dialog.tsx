"use client";

import React, { useState } from "react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { ConfirmDeleteModal } from "@/components/ui/confirm-delete-modal";
import {
  AvatarBadge,
  RowIconAction,
  StatusPillSelect,
  type StatusOption,
} from "@/components/ui/table-badges";
import {
  getCvSignedUrl,
  useCareerApplications,
  useDeleteApplication,
  useUpdateApplicationStatus,
  type ApplicationStatus,
  type CareerApplication,
  type CareerPost,
} from "@/hooks/use-careers";
import { useToast } from "@/components/providers/toast-provider";
import { ExternalLink, FileDown, Mail, Phone, Shield, Trash2 } from "lucide-react";

export const APPLICATION_STATUS_OPTIONS: StatusOption[] = [
  { value: "new", label: "New", tone: "blue" },
  { value: "reviewing", label: "Reviewing", tone: "amber" },
  { value: "shortlisted", label: "Shortlisted", tone: "purple" },
  { value: "interview", label: "Interview", tone: "orange" },
  { value: "offered", label: "Offered", tone: "emerald" },
  { value: "hired", label: "Hired", tone: "emerald" },
  { value: "rejected", label: "Rejected", tone: "red" },
];

interface ApplicantsDialogProps {
  career: CareerPost | null;
  canEdit: boolean;
  canDelete: boolean;
  onClose: () => void;
}

export function ApplicantsDialog({
  career,
  canEdit,
  canDelete,
  onClose,
}: ApplicantsDialogProps) {
  const toast = useToast();
  const { data: applicants = [], isLoading } = useCareerApplications(career?.id);
  const updateStatus = useUpdateApplicationStatus();
  const deleteApp = useDeleteApplication();
  const [deleteTarget, setDeleteTarget] = useState<CareerApplication | null>(
    null
  );

  const handleDownloadCv = async (app: CareerApplication) => {
    try {
      const url = await getCvSignedUrl(app.cv_file_path);
      window.open(url, "_blank", "noopener,noreferrer");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to open CV");
    }
  };

  return (
    <>
      <Dialog open={Boolean(career)} onOpenChange={(next) => !next && onClose()}>
        <DialogContent className="max-w-3xl max-h-[90vh] overflow-y-auto space-y-4">
          <DialogHeader>
            <DialogTitle>
              Applicants — {career?.title ?? ""}
            </DialogTitle>
          </DialogHeader>

          {isLoading ? (
            <p className="text-xs text-slate-500 py-10 text-center">
              Loading applicants...
            </p>
          ) : applicants.length === 0 ? (
            <p className="text-xs text-slate-500 py-10 text-center">
              No applications received for this role yet.
            </p>
          ) : (
            <div className="space-y-3">
              {applicants.map((app) => {
                const fullName = `${app.first_name} ${app.last_name}`.trim();
                return (
                  <div
                    key={app.id}
                    className="p-4 rounded border border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-900/40 space-y-3 text-xs"
                  >
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div className="flex items-center gap-2.5 min-w-0">
                        <AvatarBadge name={fullName} />
                        <div className="min-w-0">
                          <p className="font-semibold text-sm text-slate-900 dark:text-white">
                            {fullName}
                          </p>
                          <div className="flex flex-wrap items-center gap-3 text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                            <span className="inline-flex items-center gap-1">
                              <Mail className="h-3 w-3" />
                              {app.email}
                            </span>
                            <span className="inline-flex items-center gap-1 tabular-nums">
                              <Phone className="h-3 w-3" />
                              {app.phone}
                            </span>
                          </div>
                        </div>
                      </div>

                      <div className="flex items-center gap-1.5">
                        <StatusPillSelect
                          value={app.status}
                          options={APPLICATION_STATUS_OPTIONS}
                          canEdit={canEdit}
                          onChange={(val) =>
                            updateStatus.mutate({
                              id: app.id,
                              status: val as ApplicationStatus,
                            })
                          }
                        />
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          onClick={() => handleDownloadCv(app)}
                        >
                          <FileDown className="h-3.5 w-3.5" />
                          <span>CV</span>
                        </Button>
                        {canDelete && (
                          <RowIconAction
                            label={`Delete ${fullName}'s application`}
                            danger
                            onClick={() => setDeleteTarget(app)}
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </RowIconAction>
                        )}
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 pt-1 text-[11px]">
                      <div>
                        <span className="text-slate-400">Working Rights: </span>
                        <span className="font-medium text-slate-800 dark:text-slate-200">
                          {app.working_rights}
                        </span>
                      </div>
                      <div>
                        <span className="text-slate-400 inline-flex items-center gap-1">
                          <Shield className="h-3 w-3" />
                          Clearance:{" "}
                        </span>
                        <span className="font-medium text-slate-800 dark:text-slate-200">
                          {app.security_clearance || "None specified"}
                        </span>
                      </div>
                      <div>
                        <span className="text-slate-400">LinkedIn: </span>
                        {app.linkedin_url ? (
                          <a
                            href={
                              /^https?:\/\//i.test(app.linkedin_url)
                                ? app.linkedin_url
                                : `https://${app.linkedin_url}`
                            }
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1 font-medium text-[#ea580c] dark:text-orange-400 hover:underline"
                          >
                            <span>Profile</span>
                            <ExternalLink className="h-3 w-3" />
                          </a>
                        ) : (
                          <span className="text-slate-500">—</span>
                        )}
                      </div>
                    </div>

                    {app.why_this_role && (
                      <div className="p-2.5 rounded bg-white dark:bg-slate-950 border border-slate-200/70 dark:border-slate-800 text-slate-700 dark:text-slate-300">
                        <p className="text-[10px] font-semibold uppercase tracking-wide text-slate-400 mb-1">
                          Why this role?
                        </p>
                        <p className="whitespace-pre-line">{app.why_this_role}</p>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </DialogContent>
      </Dialog>

      <ConfirmDeleteModal
        open={Boolean(deleteTarget)}
        title="Delete Application"
        description={`Delete application from "${deleteTarget ? `${deleteTarget.first_name} ${deleteTarget.last_name}` : ""}" and remove their uploaded CV?`}
        isPending={deleteApp.isPending}
        onConfirm={async () => {
          if (!deleteTarget) return;
          await deleteApp.mutateAsync(deleteTarget);
          setDeleteTarget(null);
        }}
        onCancel={() => setDeleteTarget(null)}
      />
    </>
  );
}
