"use client";

import { useQuery } from "@tanstack/react-query";
import {
  type CrmModule,
  type PermissionAction,
  type RolePermissions,
  hasPermission,
} from "@/lib/permissions";

export interface CurrentUserProfile {
  id: string;
  full_name: string;
  email: string;
  role: "admin" | "manager" | "member";
  status: string;
  role_info: {
    id: string;
    name: string;
    permissions: RolePermissions;
  } | null;
}

interface AuthMeResponse {
  profile: CurrentUserProfile | null;
  unreadCount: number;
}

export function usePermissions() {
  const { data, isLoading } = useQuery<AuthMeResponse>({
    queryKey: ["my-permissions"],
    queryFn: async () => {
      const res = await fetch("/api/auth/me", { cache: "no-store" });
      if (res.status === 401) {
        return { profile: null, unreadCount: 0 };
      }
      if (!res.ok) {
        throw new Error("Failed to load user permissions");
      }
      return (await res.json()) as AuthMeResponse;
    },
    retry: 2,
    staleTime: 30 * 1000,
  });

  const profile = data?.profile ?? null;
  const unreadCount = data?.unreadCount ?? 0;
  const isAdmin = profile?.role === "admin";
  const permissions = profile?.role_info?.permissions;

  const can = (module: CrmModule, action: PermissionAction): boolean => {
    if (isAdmin) return true;
    return hasPermission(permissions, module, action);
  };

  return { profile, unreadCount, isLoading, isAdmin, can };
}
