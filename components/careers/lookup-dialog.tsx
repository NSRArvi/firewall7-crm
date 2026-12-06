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
  useCreateCareerDepartment,
  useCreateCareerEmploymentType,
  useUpdateCareerDepartment,
  useUpdateCareerEmploymentType,
  type CareerDepartment,
  type CareerEmploymentType,
} from "@/hooks/use-careers";

interface LookupDialogProps {
  open: boolean;
  kind: "department" | "employment_type";
  item?: CareerDepartment | CareerEmploymentType | null;
  nextOrder: number;
  onClose: () => void;
}

export function LookupDialog({
  open,
  kind,
  item,
  nextOrder,
  onClose,
}: LookupDialogProps) {
  const createDept = useCreateCareerDepartment();
  const updateDept = useUpdateCareerDepartment();
  const createType = useCreateCareerEmploymentType();
  const updateType = useUpdateCareerEmploymentType();

  const [name, setName] = useState("");
  const [sortOrder, setSortOrder] = useState("1");
  const [isActive, setIsActive] = useState(true);

  useEffect(() => {
    if (!open) return;
    if (item) {
      setName(item.name);
      setSortOrder(String(item.sort_order ?? 0));
      setIsActive(item.is_active);
    } else {
      setName("");
      setSortOrder(String(nextOrder));
      setIsActive(true);
    }
  }, [open, item, nextOrder]);

  const label = kind === "department" ? "Department" : "Employment Type";

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;

    const payload = {
      name: name.trim(),
      sort_order: Number(sortOrder) || 0,
      is_active: isActive,
    };

    if (kind === "department") {
      if (item) {
        await updateDept.mutateAsync({ id: item.id, ...payload });
      } else {
        await createDept.mutateAsync(payload);
      }
    } else {
      if (item) {
        await updateType.mutateAsync({ id: item.id, ...payload });
      } else {
        await createType.mutateAsync(payload);
      }
    }

    onClose();
  };

  const isPending =
    createDept.isPending ||
    updateDept.isPending ||
    createType.isPending ||
    updateType.isPending;

  return (
    <Dialog open={open} onOpenChange={(next) => !next && onClose()}>
      <DialogContent className="max-w-md space-y-4">
        <DialogHeader>
          <DialogTitle>
            {item ? `Edit ${label}` : `Add ${label}`}
          </DialogTitle>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-3">
          <div className="space-y-1">
            <Label>{label} Name *</Label>
            <Input
              required
              placeholder={
                kind === "department" ? "e.g. Engineering" : "e.g. Full-time"
              }
              value={name}
              onChange={(e) => setName(e.target.value)}
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1">
              <Label>Sort Order</Label>
              <Input
                type="number"
                min="0"
                value={sortOrder}
                onChange={(e) => setSortOrder(e.target.value)}
              />
            </div>
            <div className="space-y-1">
              <Label>Status</Label>
              <Select
                value={isActive ? "active" : "inactive"}
                onValueChange={(val) => setIsActive(val === "active")}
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

          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="outline" onClick={onClose}>
              Cancel
            </Button>
            <Button type="submit" disabled={isPending}>
              {isPending ? "Saving..." : item ? "Save Changes" : `Create ${label}`}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
