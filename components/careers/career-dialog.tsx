"use client";

import React, { useEffect, useState } from "react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  slugifyCareer,
  useCreateCareer,
  useUpdateCareer,
  type CareerDepartment,
  type CareerEmploymentType,
  type CareerPost,
  type CareerStatus,
  type WorkPlace,
} from "@/hooks/use-careers";

interface CareerDialogProps {
  open: boolean;
  career?: CareerPost | null;
  departments: CareerDepartment[];
  employmentTypes: CareerEmploymentType[];
  onClose: () => void;
}

function linesToArray(text: string): string[] {
  return text
    .split("\n")
    .map((line) => line.trim())
    .filter(Boolean);
}

export function CareerDialog({
  open,
  career,
  departments,
  employmentTypes,
  onClose,
}: CareerDialogProps) {
  const createCareer = useCreateCareer();
  const updateCareer = useUpdateCareer();

  const [form, setForm] = useState({
    title: "",
    slug: "",
    slugEdited: false,
    department_id: "",
    employment_type_id: "",
    location: "Sydney, Australia",
    work_place: "Onsite" as WorkPlace,
    status: "open" as CareerStatus,
    short_description: "",
    description: "",
    responsibilities: "",
    requirements: "",
    benefits: "",
  });

  useEffect(() => {
    if (!open) return;

    if (career) {
      setForm({
        title: career.title,
        slug: career.slug,
        slugEdited: true,
        department_id: career.department_id ?? departments[0]?.id ?? "",
        employment_type_id:
          career.employment_type_id ?? employmentTypes[0]?.id ?? "",
        location: career.location || "Sydney, Australia",
        work_place: (career.work_place as WorkPlace) || "Onsite",
        status: career.status || "open",
        short_description: career.short_description,
        description: career.description ?? "",
        responsibilities: (career.responsibilities ?? []).join("\n"),
        requirements: (career.requirements ?? []).join("\n"),
        benefits: (career.benefits ?? []).join("\n"),
      });
    } else {
      setForm({
        title: "",
        slug: "",
        slugEdited: false,
        department_id: departments[0]?.id ?? "",
        employment_type_id: employmentTypes[0]?.id ?? "",
        location: "Sydney, Australia",
        work_place: "Onsite",
        status: "open",
        short_description: "",
        description: "",
        responsibilities: "",
        requirements: "",
        benefits: "",
      });
    }
  }, [open, career, departments, employmentTypes]);

  const handleTitleChange = (title: string) => {
    setForm((prev) => ({
      ...prev,
      title,
      slug: prev.slugEdited ? prev.slug : slugifyCareer(title),
    }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.title.trim() || !form.short_description.trim()) return;

    const payload = {
      title: form.title.trim(),
      slug: form.slug.trim() || slugifyCareer(form.title),
      short_description: form.short_description.trim(),
      description: form.description.trim() || null,
      responsibilities: linesToArray(form.responsibilities),
      requirements: linesToArray(form.requirements),
      benefits: linesToArray(form.benefits),
      department_id: form.department_id || null,
      employment_type_id: form.employment_type_id || null,
      location: form.location.trim() || "Sydney, Australia",
      work_place: form.work_place,
      status: form.status,
    };

    if (career) {
      await updateCareer.mutateAsync({ id: career.id, ...payload });
    } else {
      await createCareer.mutateAsync(payload);
    }

    onClose();
  };

  const isPending = createCareer.isPending || updateCareer.isPending;

  return (
    <Dialog open={open} onOpenChange={(next) => !next && onClose()}>
      <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto space-y-4">
        <DialogHeader>
          <DialogTitle>
            {career ? "Edit Career Post" : "Create Career Post"}
          </DialogTitle>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-3.5">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="space-y-1">
              <Label>Job Title *</Label>
              <Input
                required
                placeholder="Service Manager - IT Infrastructure & Security"
                value={form.title}
                onChange={(e) => handleTitleChange(e.target.value)}
              />
            </div>
            <div className="space-y-1">
              <Label>URL Slug (auto-generated)</Label>
              <Input
                placeholder="service-manager-it-infrastructure-security"
                value={form.slug}
                onChange={(e) =>
                  setForm({
                    ...form,
                    slug: slugifyCareer(e.target.value),
                    slugEdited: true,
                  })
                }
                className="font-mono text-xs"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div className="space-y-1">
              <Label>Department</Label>
              <Select
                value={form.department_id || "none"}
                onValueChange={(val) =>
                  setForm({ ...form, department_id: val === "none" ? "" : val })
                }
              >
                <SelectTrigger className="h-10 text-sm">
                  <SelectValue placeholder="Select department" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="none">Unspecified</SelectItem>
                  {departments.map((d) => (
                    <SelectItem key={d.id} value={d.id}>
                      {d.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-1">
              <Label>Employment Type</Label>
              <Select
                value={form.employment_type_id || "none"}
                onValueChange={(val) =>
                  setForm({
                    ...form,
                    employment_type_id: val === "none" ? "" : val,
                  })
                }
              >
                <SelectTrigger className="h-10 text-sm">
                  <SelectValue placeholder="Select type" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="none">Unspecified</SelectItem>
                  {employmentTypes.map((t) => (
                    <SelectItem key={t.id} value={t.id}>
                      {t.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-1">
              <Label>Status</Label>
              <Select
                value={form.status}
                onValueChange={(val) =>
                  setForm({ ...form, status: val as CareerStatus })
                }
              >
                <SelectTrigger className="h-10 text-sm">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="open">Open</SelectItem>
                  <SelectItem value="draft">Draft</SelectItem>
                  <SelectItem value="closed">Closed</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="space-y-1">
              <Label>Location *</Label>
              <Input
                required
                placeholder="Sydney, Australia"
                value={form.location}
                onChange={(e) => setForm({ ...form, location: e.target.value })}
              />
            </div>

            <div className="space-y-1">
              <Label>Work Place</Label>
              <Select
                value={form.work_place}
                onValueChange={(val) =>
                  setForm({ ...form, work_place: val as WorkPlace })
                }
              >
                <SelectTrigger className="h-10 text-sm">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="Onsite">Onsite</SelectItem>
                  <SelectItem value="Hybrid">Hybrid</SelectItem>
                  <SelectItem value="Remote">Remote</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>

          <div className="space-y-1">
            <Label>Short Description * (shown on /careers card)</Label>
            <textarea
              required
              rows={2}
              placeholder="Concise 1–2 sentence summary of the role..."
              value={form.short_description}
              onChange={(e) =>
                setForm({ ...form, short_description: e.target.value })
              }
              className="w-full rounded border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-sm text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#f97316]/30 focus:border-[#f97316]"
            />
          </div>

          <div className="space-y-1">
            <Label>Full Role Overview (optional)</Label>
            <textarea
              rows={3}
              placeholder="Detailed overview shown on the career detail page..."
              value={form.description}
              onChange={(e) =>
                setForm({ ...form, description: e.target.value })
              }
              className="w-full rounded border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-sm text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#f97316]/30 focus:border-[#f97316]"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="space-y-1">
              <Label>Key Responsibilities (one per line)</Label>
              <textarea
                rows={3}
                placeholder={"Lead infrastructure security delivery\nManage client SLAs"}
                value={form.responsibilities}
                onChange={(e) =>
                  setForm({ ...form, responsibilities: e.target.value })
                }
                className="w-full rounded border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-xs text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#f97316]/30 focus:border-[#f97316]"
              />
            </div>
            <div className="space-y-1">
              <Label>Requirements (one per line)</Label>
              <textarea
                rows={3}
                placeholder={"5+ years in IT infrastructure\nAustralian working rights"}
                value={form.requirements}
                onChange={(e) =>
                  setForm({ ...form, requirements: e.target.value })
                }
                className="w-full rounded border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-xs text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#f97316]/30 focus:border-[#f97316]"
              />
            </div>
          </div>

          <div className="space-y-1">
            <Label>Benefits / What We Offer (optional, one per line)</Label>
            <textarea
              rows={2}
              placeholder={"Flexible working arrangements\nCertification sponsorship"}
              value={form.benefits}
              onChange={(e) => setForm({ ...form, benefits: e.target.value })}
              className="w-full rounded border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-xs text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#f97316]/30 focus:border-[#f97316]"
            />
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="outline" onClick={onClose}>
              Cancel
            </Button>
            <Button type="submit" disabled={isPending}>
              {isPending
                ? "Saving..."
                : career
                  ? "Save Changes"
                  : "Publish Career"}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
