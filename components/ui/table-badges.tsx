"use client";

import React from "react";
import { cn } from "@/lib/utils";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

const AVATAR_TONES = [
  "bg-orange-50 text-[#ea580c] border-orange-200/70 dark:bg-orange-500/15 dark:text-orange-400 dark:border-orange-500/30",
  "bg-blue-50 text-blue-700 border-blue-200/70 dark:bg-blue-500/15 dark:text-blue-400 dark:border-blue-500/30",
  "bg-emerald-50 text-emerald-700 border-emerald-200/70 dark:bg-emerald-500/15 dark:text-emerald-400 dark:border-emerald-500/30",
  "bg-violet-50 text-violet-700 border-violet-200/70 dark:bg-violet-500/15 dark:text-violet-400 dark:border-violet-500/30",
  "bg-slate-100 text-slate-700 border-slate-200/80 dark:bg-slate-800 dark:text-slate-300 dark:border-slate-700",
];

function hashName(name: string) {
  let h = 0;
  for (let i = 0; i < name.length; i++) {
    h = (h * 31 + name.charCodeAt(i)) | 0;
  }
  return Math.abs(h);
}

export function AvatarBadge({
  name,
  size = "md",
}: {
  name: string;
  size?: "sm" | "md";
}) {
  const initials = name
    .trim()
    .split(/\s+/)
    .map((n) => n[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();
  const tone = AVATAR_TONES[hashName(name || "F7") % AVATAR_TONES.length];

  return (
    <span
      aria-hidden="true"
      className={cn(
        "rounded-full border inline-flex items-center justify-center font-semibold shrink-0 select-none",
        tone,
        size === "sm" ? "h-6 w-6 text-[10px]" : "h-8 w-8 text-[11px]"
      )}
    >
      {initials || "F7"}
    </span>
  );
}

export type StatusTone =
  | "neutral"
  | "orange"
  | "blue"
  | "amber"
  | "purple"
  | "emerald"
  | "red";

const STATUS_TONE_STYLES: Record<
  StatusTone,
  { pill: string; dot: string }
> = {
  neutral: {
    pill: "bg-slate-100/80 text-slate-700 border-slate-200/90 dark:bg-slate-800/80 dark:text-slate-300 dark:border-slate-700",
    dot: "bg-slate-400",
  },
  orange: {
    pill: "bg-orange-50/90 text-[#ea580c] border-orange-200/80 dark:bg-orange-500/15 dark:text-orange-400 dark:border-orange-500/30",
    dot: "bg-[#f97316]",
  },
  blue: {
    pill: "bg-blue-50/90 text-blue-700 border-blue-200/80 dark:bg-blue-500/15 dark:text-blue-400 dark:border-blue-500/30",
    dot: "bg-blue-500",
  },
  amber: {
    pill: "bg-amber-50/90 text-amber-700 border-amber-200/80 dark:bg-amber-500/15 dark:text-amber-400 dark:border-amber-500/30",
    dot: "bg-amber-500",
  },
  purple: {
    pill: "bg-violet-50/90 text-violet-700 border-violet-200/80 dark:bg-violet-500/15 dark:text-violet-400 dark:border-violet-500/30",
    dot: "bg-violet-500",
  },
  emerald: {
    pill: "bg-emerald-50/90 text-emerald-700 border-emerald-200/80 dark:bg-emerald-500/15 dark:text-emerald-400 dark:border-emerald-500/30",
    dot: "bg-emerald-500",
  },
  red: {
    pill: "bg-red-50/90 text-red-700 border-red-200/80 dark:bg-red-500/15 dark:text-red-400 dark:border-red-500/30",
    dot: "bg-red-500",
  },
};

export interface StatusOption {
  value: string;
  label: string;
  tone: StatusTone;
}

export function StatusPill({
  label,
  tone = "neutral",
}: {
  label: string;
  tone?: StatusTone;
}) {
  const style = STATUS_TONE_STYLES[tone];
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 h-6 px-2.5 rounded border text-[11px] font-semibold tracking-wide capitalize whitespace-nowrap",
        style.pill
      )}
    >
      <span className={cn("h-1.5 w-1.5 rounded-full shrink-0", style.dot)} />
      <span>{label}</span>
    </span>
  );
}

export function StatusPillSelect({
  value,
  options,
  canEdit,
  onChange,
}: {
  value: string;
  options: StatusOption[];
  canEdit: boolean;
  onChange: (value: string) => void;
}) {
  const current =
    options.find((o) => o.value === value) ??
    ({ value, label: value.replace("_", " "), tone: "neutral" } as StatusOption);
  const style = STATUS_TONE_STYLES[current.tone];

  if (!canEdit) {
    return <StatusPill label={current.label} tone={current.tone} />;
  }

  return (
    <Select value={value} onValueChange={onChange}>
      <SelectTrigger
        className={cn(
          "w-auto min-w-[118px] h-7 px-2.5 gap-1.5 rounded border text-[11px] font-semibold tracking-wide whitespace-nowrap shadow-none focus:ring-1 transition-colors",
          style.pill
        )}
      >
        <span className="inline-flex items-center gap-1.5 min-w-0">
          <span className={cn("h-1.5 w-1.5 rounded-full shrink-0", style.dot)} />
          <span className="crm-cell-truncate">
            <SelectValue />
          </span>
        </span>
      </SelectTrigger>
      <SelectContent>
        {options.map((opt) => (
          <SelectItem key={opt.value} value={opt.value}>
            <span className="inline-flex items-center gap-2">
              <span
                className={cn(
                  "h-1.5 w-1.5 rounded-full shrink-0",
                  STATUS_TONE_STYLES[opt.tone].dot
                )}
              />
              <span>{opt.label}</span>
            </span>
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}

export function RowIconAction({
  label,
  onClick,
  danger = false,
  disabled = false,
  children,
}: {
  label: string;
  onClick: () => void;
  danger?: boolean;
  disabled?: boolean;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      title={label}
      aria-label={label}
      className={cn(
        "h-7 w-7 rounded inline-flex items-center justify-center transition-colors cursor-pointer disabled:opacity-40",
        danger
          ? "text-slate-400 hover:text-red-600 hover:bg-red-50 dark:hover:bg-red-500/15"
          : "text-slate-400 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800"
      )}
    >
      {children}
    </button>
  );
}

export function TableFooter({
  showing,
  total,
  noun,
}: {
  showing: number;
  total: number;
  noun: string;
}) {
  return (
    <div className="px-6 py-3 border-t border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-950 flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
      <span className="tabular-nums">
        Showing <strong className="font-semibold text-slate-700 dark:text-slate-200">{showing}</strong> of{" "}
        <strong className="font-semibold text-slate-700 dark:text-slate-200">{total}</strong> {noun}
      </span>
    </div>
  );
}
