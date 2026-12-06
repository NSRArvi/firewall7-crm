import { NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type, Authorization",
};

export async function OPTIONS() {
  return new NextResponse(null, { status: 204, headers: corsHeaders });
}

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const department = searchParams.get("department")?.trim().toLowerCase() || "";
  const employmentType =
    searchParams.get("employment_type")?.trim().toLowerCase() || "";
  const search = searchParams.get("search")?.trim().toLowerCase() || "";

  const supabase = createAdminClient();

  const [careersRes, deptRes, typeRes] = await Promise.all([
    supabase
      .from("careers")
      .select(
        "id, title, slug, short_description, location, work_place, status, created_at, department:career_departments(id, name, slug), employment_type:career_employment_types(id, name, slug)"
      )
      .eq("status", "open")
      .order("created_at", { ascending: false }),
    supabase
      .from("career_departments")
      .select("id, name, slug")
      .eq("is_active", true)
      .order("sort_order", { ascending: true })
      .order("name", { ascending: true }),
    supabase
      .from("career_employment_types")
      .select("id, name, slug")
      .eq("is_active", true)
      .order("sort_order", { ascending: true })
      .order("name", { ascending: true }),
  ]);

  if (careersRes.error) {
    return NextResponse.json(
      { error: careersRes.error.message },
      { status: 500, headers: corsHeaders }
    );
  }

  type RawCareer = {
    id: string;
    title: string;
    slug: string;
    short_description: string;
    location: string;
    work_place: string;
    status: string;
    created_at: string;
    department:
      | { id: string; name: string; slug: string }
      | { id: string; name: string; slug: string }[]
      | null;
    employment_type:
      | { id: string; name: string; slug: string }
      | { id: string; name: string; slug: string }[]
      | null;
  };

  const normalized = ((careersRes.data ?? []) as unknown as RawCareer[]).map(
    (c) => ({
      ...c,
      department: Array.isArray(c.department)
        ? (c.department[0] ?? null)
        : c.department,
      employment_type: Array.isArray(c.employment_type)
        ? (c.employment_type[0] ?? null)
        : c.employment_type,
    })
  );

  const filtered = normalized.filter((c) => {
    if (
      department &&
      c.department?.slug.toLowerCase() !== department &&
      c.department?.name.toLowerCase() !== department
    ) {
      return false;
    }
    if (
      employmentType &&
      c.employment_type?.slug.toLowerCase() !== employmentType &&
      c.employment_type?.name.toLowerCase() !== employmentType
    ) {
      return false;
    }
    if (search) {
      const hay =
        `${c.title} ${c.short_description} ${c.location} ${c.work_place} ${c.department?.name ?? ""} ${c.employment_type?.name ?? ""}`.toLowerCase();
      if (!hay.includes(search)) return false;
    }
    return true;
  });

  return NextResponse.json(
    {
      careers: filtered,
      total: filtered.length,
      departments: deptRes.data ?? [],
      employment_types: typeRes.data ?? [],
    },
    { status: 200, headers: corsHeaders }
  );
}
