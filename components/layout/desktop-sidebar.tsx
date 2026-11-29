"use client";

import React, { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  ChevronsRight,
  ChevronsLeft,
  LogOut,
  Moon,
  Sun,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { useTheme } from "@/components/providers/theme-provider";
import type { NavItem } from "./nav-items";

interface DesktopSidebarProps {
  items: NavItem[];
  profile: { full_name: string; email: string } | null;
  initials: string;
  onSignOut: () => void;
}

export function DesktopSidebar({
  items,
  profile,
  initials,
  onSignOut,
}: DesktopSidebarProps) {
  const pathname = usePathname();
  const { theme, toggleTheme } = useTheme();
  const [pinned, setPinned] = useState(false);

  return (
    <>
      {/* In-flow spacer prevents layout shift when hovering the fixed rail */}
      <div
        aria-hidden="true"
        className={cn(
          "hidden md:block shrink-0 transition-[width] duration-200 ease-out",
          pinned ? "w-[232px]" : "w-[64px]"
        )}
      />

      <aside
        className={cn(
          "group/sidebar hidden md:flex fixed inset-y-0 left-0 z-40 flex-col justify-between bg-white dark:bg-slate-950 border-r border-slate-200/80 dark:border-slate-800 transition-[width,box-shadow] duration-200 ease-out select-none",
          pinned
            ? "w-[232px]"
            : "w-[64px] hover:w-[232px] focus-within:w-[232px] hover:shadow-[6px_0_24px_rgba(15,23,42,0.08)] dark:hover:shadow-[6px_0_24px_rgba(0,0,0,0.45)]"
        )}
      >
        {/* Subtle expand/pin toggle on edge (like reference Image 2) */}
        <button
          type="button"
          onClick={() => setPinned((p) => !p)}
          title={pinned ? "Collapse sidebar" : "Pin sidebar open"}
          aria-label={pinned ? "Collapse sidebar" : "Pin sidebar open"}
          aria-pressed={pinned}
          className="absolute -right-3 top-1/2 -translate-y-1/2 z-50 h-6 w-6 rounded-full bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 shadow-xs flex items-center justify-center text-slate-500 hover:text-[#f97316] hover:border-[#f97316]/50 transition-colors cursor-pointer"
        >
          {pinned ? (
            <ChevronsLeft className="h-3.5 w-3.5" />
          ) : (
            <ChevronsRight className="h-3.5 w-3.5" />
          )}
        </button>

        {/* Top: Brand + Primary Navigation */}
        <div className="flex flex-col min-h-0 flex-1 overflow-hidden">
          {/* Brand Row */}
          <div className="h-14 shrink-0 px-3 flex items-center gap-3 border-b border-slate-200/80 dark:border-slate-800 overflow-hidden">
            <Link
              href="/"
              className="h-9 w-9 ml-0.5 rounded bg-slate-900 dark:bg-[#f97316] flex items-center justify-center text-white font-bold text-xs tracking-tight shrink-0 shadow-xs"
              aria-label="Firewall 7 Home"
            >
              F<span className="text-[#f97316] dark:text-white">7</span>
            </Link>
            <div
              className={cn(
                "min-w-0 whitespace-nowrap transition-opacity duration-150",
                pinned
                  ? "opacity-100"
                  : "opacity-0 group-hover/sidebar:opacity-100 group-focus-within/sidebar:opacity-100"
              )}
            >
              <p className="font-bold tracking-tight text-sm text-slate-900 dark:text-white leading-tight">
                Firewall <span className="text-[#f97316]">7</span>
              </p>
              <p className="text-[11px] text-slate-500 dark:text-slate-400 leading-tight">
                CRM Workspace
              </p>
            </div>
          </div>

          {/* Nav Links */}
          <nav
            aria-label="Primary"
            className="flex-1 overflow-y-auto overflow-x-hidden py-3 px-3 space-y-1"
          >
            {items.map((item) => {
              const Icon = item.icon;
              const isActive =
                item.href === "/"
                  ? pathname === "/"
                  : pathname === item.href ||
                    pathname.startsWith(item.href + "/");
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  aria-current={isActive ? "page" : undefined}
                  title={item.label}
                  className={cn(
                    "relative flex items-center gap-3 h-10 px-2.5 rounded text-[13px] font-medium transition-colors whitespace-nowrap overflow-hidden",
                    isActive
                      ? "bg-orange-50 text-[#ea580c] border border-orange-200/80 dark:bg-orange-500/15 dark:text-orange-400 dark:border-orange-500/30 font-semibold before:content-[''] before:absolute before:left-0 before:top-2 before:bottom-2 before:w-[3px] before:rounded-r before:bg-[#f97316]"
                      : "text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-900 hover:text-slate-900 dark:hover:text-slate-100 border border-transparent"
                  )}
                >
                  <Icon className="h-[18px] w-[18px] shrink-0" aria-hidden="true" />
                  <span
                    className={cn(
                      "transition-opacity duration-150",
                      pinned
                        ? "opacity-100"
                        : "opacity-0 group-hover/sidebar:opacity-100 group-focus-within/sidebar:opacity-100"
                    )}
                  >
                    {item.label}
                  </span>
                </Link>
              );
            })}
          </nav>
        </div>

        {/* Bottom: Theme, Sign Out, Profile */}
        <div className="shrink-0 border-t border-slate-200/80 dark:border-slate-800 p-3 space-y-1 overflow-hidden">
          <button
            type="button"
            onClick={toggleTheme}
            title={theme === "dark" ? "Light Mode" : "Dark Mode"}
            aria-label={theme === "dark" ? "Switch to light mode" : "Switch to dark mode"}
            className="w-full flex items-center gap-3 h-9 px-2.5 rounded text-[13px] font-medium text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-900 hover:text-slate-900 dark:hover:text-slate-100 transition-colors cursor-pointer whitespace-nowrap overflow-hidden"
          >
            {theme === "dark" ? (
              <Sun className="h-[18px] w-[18px] text-amber-400 shrink-0" aria-hidden="true" />
            ) : (
              <Moon className="h-[18px] w-[18px] shrink-0" aria-hidden="true" />
            )}
            <span
              className={cn(
                "transition-opacity duration-150",
                pinned
                  ? "opacity-100"
                  : "opacity-0 group-hover/sidebar:opacity-100 group-focus-within/sidebar:opacity-100"
              )}
            >
              {theme === "dark" ? "Light Mode" : "Dark Mode"}
            </span>
          </button>

          <button
            type="button"
            onClick={onSignOut}
            title="Sign out"
            aria-label="Sign out"
            className="w-full flex items-center gap-3 h-9 px-2.5 rounded text-[13px] font-medium text-slate-600 dark:text-slate-400 hover:bg-red-50 dark:hover:bg-red-500/10 hover:text-red-600 dark:hover:text-red-400 transition-colors cursor-pointer whitespace-nowrap overflow-hidden"
          >
            <LogOut className="h-[18px] w-[18px] shrink-0" aria-hidden="true" />
            <span
              className={cn(
                "transition-opacity duration-150",
                pinned
                  ? "opacity-100"
                  : "opacity-0 group-hover/sidebar:opacity-100 group-focus-within/sidebar:opacity-100"
              )}
            >
              Sign Out
            </span>
          </button>

          <div className="pt-2 mt-1 border-t border-slate-200/70 dark:border-slate-800 flex items-center gap-3 px-1.5 py-1 overflow-hidden">
            <div className="h-8 w-8 rounded-full bg-slate-900 dark:bg-slate-700 text-white flex items-center justify-center text-xs font-semibold shrink-0">
              {initials}
            </div>
            <div
              className={cn(
                "min-w-0 whitespace-nowrap transition-opacity duration-150",
                pinned
                  ? "opacity-100"
                  : "opacity-0 group-hover/sidebar:opacity-100 group-focus-within/sidebar:opacity-100"
              )}
            >
              <p className="text-xs font-semibold text-slate-900 dark:text-white truncate">
                {profile?.full_name ?? "Loading..."}
              </p>
              <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                {profile?.email ?? ""}
              </p>
            </div>
          </div>
        </div>
      </aside>
    </>
  );
}
