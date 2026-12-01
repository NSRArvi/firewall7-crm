import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";

function normalizeProfile(raw: Record<string, unknown> | null) {
  if (!raw) return null;
  const roleInfo = Array.isArray(raw.role_info)
    ? (raw.role_info[0] ?? null)
    : (raw.role_info ?? null);
  return {
    id: String(raw.id),
    full_name: String(raw.full_name ?? ""),
    email: String(raw.email ?? ""),
    role: (raw.role as "admin" | "manager" | "member") ?? "member",
    status: String(raw.status ?? "active"),
    role_id: (raw.role_id as string | null) ?? null,
    role_info: roleInfo,
  };
}

export async function GET() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json({ profile: null, unreadCount: 0 }, { status: 401 });
  }

  // 1. Try reading profile + joined role via the authenticated session
  const { data: joinedData, error: joinedError } = await supabase
    .from("profiles")
    .select(
      "id, full_name, email, role, role_id, status, role_info:roles(id, name, permissions)"
    )
    .eq("id", user.id)
    .maybeSingle();

  if (joinedError) {
    console.error("[/api/auth/me] joined profile query failed:", joinedError.code, joinedError.message);
  }

  let profile = joinedError
    ? null
    : normalizeProfile(joinedData as unknown as Record<string, unknown> | null);

  // 2. If joined query errored (e.g. PostgREST schema cache not reloaded yet), read profile & role separately
  if (!profile) {
    const { data: plainProfile, error: plainError } = await supabase
      .from("profiles")
      .select("id, full_name, email, role, role_id, status")
      .eq("id", user.id)
      .maybeSingle();

    if (plainError) {
      console.error("[/api/auth/me] plain profile query failed:", plainError.code, plainError.message);
    }

    if (plainProfile) {
      let roleInfo = null;
      if (plainProfile.role_id) {
        const { data: r } = await supabase
          .from("roles")
          .select("id, name, permissions")
          .eq("id", plainProfile.role_id)
          .maybeSingle();
        roleInfo = r ?? null;
      }
      profile = normalizeProfile({
        ...(plainProfile as Record<string, unknown>),
        role_info: roleInfo,
      });
    }
  }

  // 3. Fallback via admin client if RLS or missing profile row blocked the read
  if (!profile && process.env.SUPABASE_SERVICE_ROLE_KEY) {
    try {
      const admin = createAdminClient();
      const { data: adminProfile } = await admin
        .from("profiles")
        .select(
          "id, full_name, email, role, role_id, status, role_info:roles(id, name, permissions)"
        )
        .eq("id", user.id)
        .maybeSingle();

      if (adminProfile) {
        profile = normalizeProfile(
          adminProfile as unknown as Record<string, unknown>
        );
      } else {
        // Auto-heal missing profile row for an existing authenticated user
        const metaRole = user.user_metadata?.role;
        const resolvedRole: "admin" | "manager" | "member" =
          metaRole === "admin" || user.email?.toLowerCase() === "admin@firewall7.com"
            ? "admin"
            : metaRole === "manager"
              ? "manager"
              : "member";

        const { data: roleRow } = await admin
          .from("roles")
          .select("id, name, permissions")
          .ilike("name", resolvedRole)
          .maybeSingle();

        const { data: createdProfile } = await admin
          .from("profiles")
          .upsert({
            id: user.id,
            full_name:
              (user.user_metadata?.full_name as string | undefined) ??
              user.email?.split("@")[0] ??
              "User",
            email: user.email ?? "",
            role: resolvedRole,
            role_id: roleRow?.id ?? null,
            status: "active",
          })
          .select("id, full_name, email, role, role_id, status")
          .maybeSingle();

        if (createdProfile) {
          profile = normalizeProfile({
            ...(createdProfile as Record<string, unknown>),
            role_info: roleRow ?? null,
          });
        }
      }
    } catch {
      // Ignore if admin client cannot be initialized
    }
  }

  const { count: unreadCount } = await supabase
    .from("notifications")
    .select("id", { count: "exact", head: true })
    .eq("user_id", user.id)
    .eq("is_read", false);

  return NextResponse.json({
    profile,
    unreadCount: unreadCount ?? 0,
  });
}
