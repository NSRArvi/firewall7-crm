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
  slugify,
  useCreateService,
  useUpdateService,
  type BillingCycle,
  type ServiceCategory,
  type ServiceRecord,
} from "@/hooks/use-services";

interface ServiceDialogProps {
  open: boolean;
  service?: ServiceRecord | null;
  categories: ServiceCategory[];
  defaultCategoryId?: string;
  onClose: () => void;
}

export function ServiceDialog({
  open,
  service,
  categories,
  defaultCategoryId,
  onClose,
}: ServiceDialogProps) {
  const createService = useCreateService();
  const updateService = useUpdateService();

  const [form, setForm] = useState({
    name: "",
    category_id: "",
    base_price: "0",
    billing_cycle: "one_time" as BillingCycle,
    sort_order: "1",
    is_active: true,
    description: "",
  });

  useEffect(() => {
    if (!open) return;

    if (service) {
      setForm({
        name: service.name,
        category_id: service.category_id ?? categories[0]?.id ?? "",
        base_price: String(service.base_price ?? 0),
        billing_cycle: service.billing_cycle ?? "one_time",
        sort_order: String(service.sort_order ?? 1),
        is_active: service.is_active,
        description: service.description ?? "",
      });
    } else {
      setForm({
        name: "",
        category_id:
          defaultCategoryId && defaultCategoryId !== "all"
            ? defaultCategoryId
            : (categories[0]?.id ?? ""),
        base_price: "0",
        billing_cycle: "one_time",
        sort_order: "1",
        is_active: true,
        description: "",
      });
    }
  }, [open, service, categories, defaultCategoryId]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.name.trim()) return;

    const selectedCat = categories.find((c) => c.id === form.category_id);
    const categoryName = selectedCat?.name ?? service?.category ?? "General";
    const resolvedCategoryId = selectedCat?.id ?? null;

    if (service) {
      await updateService.mutateAsync({
        id: service.id,
        name: form.name.trim(),
        category: categoryName,
        category_id: resolvedCategoryId,
        base_price: Number(form.base_price) || 0,
        billing_cycle: form.billing_cycle,
        sort_order: Number(form.sort_order) || 0,
        is_active: form.is_active,
        description: form.description.trim() || null,
      });
    } else {
      await createService.mutateAsync({
        name: form.name.trim(),
        slug: slugify(form.name),
        category: categoryName,
        category_id: resolvedCategoryId,
        base_price: Number(form.base_price) || 0,
        billing_cycle: form.billing_cycle,
        sort_order: Number(form.sort_order) || 0,
        is_active: form.is_active,
        description: form.description.trim() || null,
      });
    }

    onClose();
  };

  const isPending = createService.isPending || updateService.isPending;

  return (
    <Dialog open={open} onOpenChange={(next) => !next && onClose()}>
      <DialogContent className="max-w-lg max-h-[90vh] overflow-y-auto space-y-4">
        <DialogHeader>
          <DialogTitle>{service ? "Edit Service" : "Add Service"}</DialogTitle>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-3">
          <div className="space-y-1">
            <Label>Service Name *</Label>
            <Input
              required
              placeholder="e.g. Penetration Testing"
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
            />
          </div>

          <div className="space-y-1">
            <Label>Category *</Label>
            <Select
              value={form.category_id || "none"}
              onValueChange={(val) =>
                setForm({ ...form, category_id: val === "none" ? "" : val })
              }
            >
              <SelectTrigger className="h-10 text-sm">
                <SelectValue placeholder="Select category" />
              </SelectTrigger>
              <SelectContent>
                {categories.length === 0 && (
                  <SelectItem value="none">General</SelectItem>
                )}
                {categories.map((c) => (
                  <SelectItem key={c.id} value={c.id}>
                    {c.code} — {c.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="space-y-1">
              <Label>Base Price ($)</Label>
              <Input
                type="number"
                min="0"
                step="0.01"
                placeholder="0.00"
                value={form.base_price}
                onChange={(e) =>
                  setForm({ ...form, base_price: e.target.value })
                }
              />
            </div>

            <div className="space-y-1">
              <Label>Billing Cycle</Label>
              <Select
                value={form.billing_cycle}
                onValueChange={(val) =>
                  setForm({ ...form, billing_cycle: val as BillingCycle })
                }
              >
                <SelectTrigger className="h-10 text-sm">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="one_time">One-time</SelectItem>
                  <SelectItem value="monthly">Monthly</SelectItem>
                  <SelectItem value="annual">Annual</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="space-y-1">
              <Label>Sort Order</Label>
              <Input
                type="number"
                min="0"
                value={form.sort_order}
                onChange={(e) =>
                  setForm({ ...form, sort_order: e.target.value })
                }
              />
            </div>

            <div className="space-y-1">
              <Label>Status</Label>
              <Select
                value={form.is_active ? "active" : "inactive"}
                onValueChange={(val) =>
                  setForm({ ...form, is_active: val === "active" })
                }
              >
                <SelectTrigger className="h-10 text-sm">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="active">Active</SelectItem>
                  <SelectItem value="inactive">Inactive</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>

          <div className="space-y-1">
            <Label>Description</Label>
            <textarea
              rows={3}
              placeholder="Scope summary, deliverables, or SLA details..."
              value={form.description}
              onChange={(e) =>
                setForm({ ...form, description: e.target.value })
              }
              className="w-full rounded border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-sm text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#f97316]/30 focus:border-[#f97316]"
            />
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="outline" onClick={onClose}>
              Cancel
            </Button>
            <Button type="submit" disabled={isPending}>
              {isPending
                ? "Saving..."
                : service
                  ? "Save Changes"
                  : "Create Service"}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
