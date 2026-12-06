import { NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type, Authorization",
};

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const MAX_CV_BYTES = 5 * 1024 * 1024; // 5 MB
const ALLOWED_CV_TYPES = new Set([
  "application/pdf",
  "application/msword",
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
]);
const ALLOWED_CV_EXT = /\.(pdf|doc|docx)$/i;

function getString(formData: FormData, key: string): string | null {
  const val = formData.get(key);
  if (typeof val !== "string") return null;
  const trimmed = val.trim();
  return trimmed.length > 0 ? trimmed : null;
}

export async function OPTIONS() {
  return new NextResponse(null, { status: 204, headers: corsHeaders });
}

export async function POST(
  request: Request,
  context: { params: Promise<{ slug: string }> }
) {
  const { slug } = await context.params;
  const supabase = createAdminClient();

  const { data: career, error: careerError } = await supabase
    .from("careers")
    .select("id, title, slug, status")
    .eq("slug", slug)
    .eq("status", "open")
    .maybeSingle();

  if (careerError) {
    return NextResponse.json(
      { error: careerError.message },
      { status: 500, headers: corsHeaders }
    );
  }

  if (!career) {
    return NextResponse.json(
      { error: "Career post not found or no longer accepting applications." },
      { status: 404, headers: corsHeaders }
    );
  }

  let formData: FormData;
  try {
    formData = await request.formData();
  } catch {
    return NextResponse.json(
      { error: "Request must be multipart/form-data." },
      { status: 400, headers: corsHeaders }
    );
  }

  const firstName = getString(formData, "first_name");
  const lastName = getString(formData, "last_name");
  const email = getString(formData, "email");
  const phone = getString(formData, "phone");
  const workingRights = getString(formData, "working_rights");
  const securityClearance = getString(formData, "security_clearance");
  const linkedinUrl = getString(formData, "linkedin_url");
  const whyThisRole = getString(formData, "why_this_role");
  const privacyRaw = getString(formData, "privacy_accepted");
  const privacyAccepted =
    privacyRaw === "true" || privacyRaw === "1" || privacyRaw === "on";
  const cvFile = formData.get("cv");

  if (!firstName) {
    return NextResponse.json(
      { error: "first_name is required", field: "first_name" },
      { status: 400, headers: corsHeaders }
    );
  }
  if (!lastName) {
    return NextResponse.json(
      { error: "last_name is required", field: "last_name" },
      { status: 400, headers: corsHeaders }
    );
  }
  if (!email || !EMAIL_REGEX.test(email)) {
    return NextResponse.json(
      { error: "A valid email address is required", field: "email" },
      { status: 400, headers: corsHeaders }
    );
  }
  if (!phone) {
    return NextResponse.json(
      { error: "phone is required", field: "phone" },
      { status: 400, headers: corsHeaders }
    );
  }
  if (!workingRights) {
    return NextResponse.json(
      { error: "working_rights is required", field: "working_rights" },
      { status: 400, headers: corsHeaders }
    );
  }
  if (!privacyAccepted) {
    return NextResponse.json(
      {
        error: "You must agree to the Privacy Policy before applying.",
        field: "privacy_accepted",
      },
      { status: 400, headers: corsHeaders }
    );
  }
  if (!(cvFile instanceof File) || cvFile.size === 0) {
    return NextResponse.json(
      { error: "CV / Resume file is required.", field: "cv" },
      { status: 400, headers: corsHeaders }
    );
  }
  if (cvFile.size > MAX_CV_BYTES) {
    return NextResponse.json(
      { error: "CV file must be 5 MB or smaller.", field: "cv" },
      { status: 400, headers: corsHeaders }
    );
  }
  if (
    !ALLOWED_CV_TYPES.has(cvFile.type) &&
    !ALLOWED_CV_EXT.test(cvFile.name)
  ) {
    return NextResponse.json(
      { error: "CV must be a PDF, DOC, or DOCX file.", field: "cv" },
      { status: 400, headers: corsHeaders }
    );
  }

  const safeName = cvFile.name.replace(/[^a-zA-Z0-9._-]/g, "_");
  const filePath = `${career.id}/${Date.now()}-${safeName}`;
  const fileBuffer = Buffer.from(await cvFile.arrayBuffer());

  const { error: uploadError } = await supabase.storage
    .from("career-cvs")
    .upload(filePath, fileBuffer, {
      contentType: cvFile.type || "application/pdf",
      upsert: false,
    });

  if (uploadError) {
    return NextResponse.json(
      { error: `CV upload failed: ${uploadError.message}` },
      { status: 500, headers: corsHeaders }
    );
  }

  const { data: application, error: insertError } = await supabase
    .from("career_applications")
    .insert({
      career_id: career.id,
      first_name: firstName,
      last_name: lastName,
      email,
      phone,
      working_rights: workingRights,
      security_clearance: securityClearance,
      linkedin_url: linkedinUrl,
      why_this_role: whyThisRole,
      cv_file_name: cvFile.name,
      cv_file_path: filePath,
      cv_file_size: cvFile.size,
      privacy_accepted: true,
      status: "new",
    })
    .select(
      "id, career_id, first_name, last_name, email, status, created_at"
    )
    .single();

  if (insertError) {
    await supabase.storage.from("career-cvs").remove([filePath]);
    return NextResponse.json(
      { error: insertError.message },
      { status: 500, headers: corsHeaders }
    );
  }

  // Non-fatal admin notification & activity log
  try {
    const { data: admins } = await supabase
      .from("profiles")
      .select("id")
      .eq("role", "admin")
      .eq("status", "active");

    if (admins && admins.length > 0) {
      await supabase.from("notifications").insert(
        admins.map((admin) => ({
          user_id: admin.id,
          title: "New Job Application",
          message: `${firstName} ${lastName} applied for ${career.title}.`,
          link: "/careers",
        }))
      );
    }

    await supabase.from("activity_logs").insert({
      actor_id: null,
      action: `Job application submitted for ${career.title}`,
      entity_type: "career",
      entity_id: career.id,
      metadata: { application_id: application.id, applicant_email: email },
    });
  } catch {
    // Non-fatal
  }

  return NextResponse.json(
    { success: true, application },
    { status: 201, headers: corsHeaders }
  );
}
