"use client";

import React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useQueryClient } from "@tanstack/react-query";
import { createClient } from "@/lib/supabase/client";
import { Bell, Sun, Moon } from "lucide-react";
import { useTheme } from "@/components/providers/theme-provider";
import { usePermissions } from "@/hooks/use-permissions";
import { navItems } from "./nav-items";
import { DesktopSidebar } from "./desktop-sidebar";
import { MobileNavbar } from "./mobile-navbar";
import { cn } from "@/lib/utils";

interface CrmShellProps {
  children: React.ReactNode;
  title?: string;
  count?: number;
  subtitle?: string;
  headerActions?: React.ReactNode;
  fullBleed?: boolean;
}

export function CrmShell({
  children,
  title,
  count,
  subtitle,
  headerActions,
  fullBleed = false,
}: CrmShellProps) {
  const router = useRouter();
  const queryClient = useQueryClient();
  const { theme, toggleTheme } = useTheme();
  const { profile, unreadCount, can, isLoading: permLoading } = usePermissions();

  const handleSignOut = async () => {
    const supabase = createClient();
    await supabase.auth.signOut();
    queryClient.clear();
    router.push("/login");
    router.refresh();
  };

  const initials = profile?.full_name
    ? profile.full_name
        .split(" ")
        .map((n) => n[0])
        .join("")
        .slice(0, 2)
        .toUpperCase()
    : "F7";

  const visibleItems = navItems.filter(
    (item) => permLoading || can(item.module, "view")
  );

  return (
    <div className="min-h-dvh w-full flex flex-col md:flex-row bg-[var(--background)]">
      <MobileNavbar
        items={visibleItems}
        profile={profile}
        initials={initials}
        onSignOut={handleSignOut}
      />

      <DesktopSidebar
        items={visibleItems}
        profile={profile}
        initials={initials}
        onSignOut={handleSignOut}
      />

      {/* Edge-to-Edge Main Workspace */}
      <div className="flex-1 flex flex-col min-w-0 min-h-dvh">
        <header className="sticky top-0 z-30 h-14 shrink-0 bg-white dark:bg-slate-950 border-b border-slate-200/80 dark:border-slate-800 px-4 sm:px-6 flex items-center justify-between gap-4">
          <div className="flex items-baseline gap-2.5 min-w-0">
            {title ? (
              <>
                <h1 className="text-lg font-bold tracking-tight text-slate-900 dark:text-white truncate">
                  {title}
                </h1>
                {typeof count === "number" && (
                  <span className="text-sm font-medium text-slate-400 dark:text-slate-500 tabular-nums">
                    {count}
                  </span>
                )}
                {subtitle && (
                  <span className="hidden lg:inline text-xs text-slate-400 dark:text-slate-500 truncate ml-1">
                    {subtitle}
                  </span>
                )}
              </>
            ) : (
              <span className="text-sm font-semibold text-slate-900 dark:text-white">
                Firewall 7 CRM
              </span>
            )}
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={toggleTheme}
              className="hidden sm:inline-flex h-8 w-8 items-center justify-center rounded border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors cursor-pointer"
              aria-label="Toggle theme"
              title={
                theme === "dark"
                  ? "Switch to light mode"
                  : "Switch to dark mode"
              }
            >
              {theme === "dark" ? (
                <Sun className="h-4 w-4 text-amber-400" />
              ) : (
                <Moon className="h-4 w-4" />
              )}
            </button>

            <Link
              href="/leads"
              className="inline-flex h-8 w-8 items-center justify-center rounded border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors relative"
              aria-label="Notifications"
              title={
                unreadCount > 0
                  ? `${unreadCount} unread notifications`
                  : "Notifications"
              }
            >
              <Bell className="h-4 w-4" />
              {unreadCount > 0 && (
                <span className="absolute top-1.5 right-1.5 h-2 w-2 rounded-full bg-[#f97316]" />
              )}
            </Link>

            {headerActions && (
              <div className="flex items-center gap-2 pl-1">{headerActions}</div>
            )}
          </div>
        </header>

        <main
          className={cn(
            "flex-1 min-w-0",
            fullBleed ? "bg-white dark:bg-slate-950" : "p-4 sm:p-6"
          )}
        >
          {children}
        </main>
      </div>
    </div>
  );
}
