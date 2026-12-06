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

export async function GET(
  _request: Request,
  context: { params: Promise<{ slug: string }> }
) {
  const { slug } = await context.params;
  const supabase = createAdminClient();

  const { data, error } = await supabase
    .from("careers")
    .select(
      "id, title, slug, short_description, description, responsibilities, requirements, benefits, location, work_place, status, created_at, department:career_departments(id, name, slug), employment_type:career_employment_types(id, name, slug)"
    )
    .eq("slug", slug)
    .eq("status", "open")
    .maybeSingle();

  if (error) {
    return NextResponse.json(
      { error: error.message },
      { status: 500, headers: corsHeaders }
    );
  }

  if (!data) {
    return NextResponse.json(
      { error: "Career post not found or closed." },
      { status: 404, headers: corsHeaders }
    );
  }

  return NextResponse.json({ career: data }, { status: 200, headers: corsHeaders });
}
