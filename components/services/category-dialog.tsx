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
  useCreateServiceCategory,
  useUpdateServiceCategory,
  type ServiceCategory,
} from "@/hooks/use-services";

interface CategoryDialogProps {
  open: boolean;
  category?: ServiceCategory | null;
  nextOrder: number;
  onClose: () => void;
}

export function CategoryDialog({
  open,
  category,
  nextOrder,
  onClose,
}: CategoryDialogProps) {
  const createCategory = useCreateServiceCategory();
  const updateCategory = useUpdateServiceCategory();

  const [form, setForm] = useState({
    code: "01",
    name: "",
    sort_order: "1",
    is_active: true,
    description: "",
  });

  useEffect(() => {
    if (!open) return;

    if (category) {
      setForm({
        code: category.code,
        name: category.name,
        sort_order: String(category.sort_order ?? 0),
        is_active: category.is_active,
        description: category.description ?? "",
      });
    } else {
      setForm({
        code: String(nextOrder).padStart(2, "0"),
        name: "",
        sort_order: String(nextOrder),
        is_active: true,
        description: "",
      });
    }
  }, [open, category, nextOrder]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.code.trim() || !form.name.trim()) return;

    if (category) {
      await updateCategory.mutateAsync({
        id: category.id,
        code: form.code.trim(),
        name: form.name.trim(),
        slug: slugify(form.name),
        sort_order: Number(form.sort_order) || 0,
        is_active: form.is_active,
        description: form.description.trim() || null,
      });
    } else {
      await createCategory.mutateAsync({
        code: form.code.trim(),
        name: form.name.trim(),
        slug: slugify(form.name),
        sort_order: Number(form.sort_order) || 0,
        is_active: form.is_active,
        description: form.description.trim() || null,
      });
    }

    onClose();
  };

  const isPending = createCategory.isPending || updateCategory.isPending;

  return (
    <Dialog open={open} onOpenChange={(next) => !next && onClose()}>
      <DialogContent className="max-w-md space-y-4">
        <DialogHeader>
          <DialogTitle>
            {category ? "Edit Category" : "Add Service Category"}
          </DialogTitle>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-3">
          <div className="grid grid-cols-3 gap-3">
            <div className="space-y-1">
              <Label>Code *</Label>
              <Input
                required
                placeholder="08"
                value={form.code}
                onChange={(e) => setForm({ ...form, code: e.target.value })}
              />
            </div>
            <div className="space-y-1 col-span-2">
              <Label>Category Name *</Label>
              <Input
                required
                placeholder="e.g. Cloud Security"
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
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
              rows={2}
              placeholder="Optional category overview..."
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
                : category
                  ? "Save Changes"
                  : "Create Category"}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
