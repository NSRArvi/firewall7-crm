import { NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { CONSULTATION_SLOTS } from "@/lib/lead-options";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type, Authorization",
};

const DATE_REGEX = /^\d{4}-\d{2}-\d{2}$/;
const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const DEFAULT_TIMEZONE = "(GMT+11:00) Sydney, Melbourne";

function trimOrNull(value: unknown): string | null {
  if (typeof value !== "string") return null;
  const trimmed = value.trim();
  return trimmed.length > 0 ? trimmed : null;
}

function normalizeConsultationSlot(value: unknown): string | null {
  const trimmed = trimOrNull(value);
  if (!trimmed) return null;
  const normalized = trimmed.replace(":", ".").replace(/\s+(am|pm)$/i, (m) =>
    m.toUpperCase()
  );
  return normalized;
}

export async function OPTIONS() {
  return new NextResponse(null, { status: 204, headers: corsHeaders });
}

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const date = searchParams.get("date")?.trim();

  if (!date || !DATE_REGEX.test(date)) {
    return NextResponse.json(
      { error: "Query parameter 'date' is required in YYYY-MM-DD format." },
      { status: 400, headers: corsHeaders }
    );
  }

  const supabase = createAdminClient();
  const { data, error } = await supabase
    .from("leads")
    .select("consultation_slot")
    .eq("consultation_date", date)
    .neq("status", "lost")
    .not("consultation_slot", "is", null);

  if (error) {
    return NextResponse.json(
      { error: error.message },
      { status: 500, headers: corsHeaders }
    );
  }

  const bookedSet = new Set(
    (data ?? [])
      .map((row) => row.consultation_slot)
      .filter((slot): slot is string => Boolean(slot))
  );

  const booked_slots = Array.from(bookedSet);
  const available_slots = CONSULTATION_SLOTS.filter(
    (slot) => !bookedSet.has(slot)
  );

  return NextResponse.json(
    {
      date,
      slots: CONSULTATION_SLOTS,
      booked_slots,
      available_slots,
    },
    { status: 200, headers: corsHeaders }
  );
}

export async function POST(request: Request) {
  let body: Record<string, unknown>;
  try {
    const parsed = await request.json();
    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
      return NextResponse.json(
        { error: "Invalid JSON payload." },
        { status: 400, headers: corsHeaders }
      );
    }
    body = parsed as Record<string, unknown>;
  } catch {
    return NextResponse.json(
      { error: "Invalid JSON payload." },
      { status: 400, headers: corsHeaders }
    );
  }

  const fullName = trimOrNull(body.full_name);
  const email = trimOrNull(body.email);
  const companyName = trimOrNull(body.company_name);
  const jobTitle = trimOrNull(body.job_title);
  const countryCode = trimOrNull(body.country_code);
  const phone = trimOrNull(body.phone);
  const topic = trimOrNull(body.topic);
  const consultationDate = trimOrNull(body.consultation_date);
  const consultationSlot = normalizeConsultationSlot(body.consultation_slot);
  const rawTimezone = trimOrNull(body.timezone);
  const notes = trimOrNull(body.notes);

  const resolvedSource =
    body.source === "website_contact"
      ? "website_contact"
      : "website_consultation";

  if (!fullName) {
    return NextResponse.json(
      { error: "full_name is required", field: "full_name" },
      { status: 400, headers: corsHeaders }
    );
  }

  if (!email || !EMAIL_REGEX.test(email)) {
    return NextResponse.json(
      { error: "A valid email address is required", field: "email" },
      { status: 400, headers: corsHeaders }
    );
  }

  if (resolvedSource === "website_consultation") {
    if (!companyName) {
      return NextResponse.json(
        { error: "company_name is required", field: "company_name" },
        { status: 400, headers: corsHeaders }
      );
    }

    if (!topic) {
      return NextResponse.json(
        { error: "topic is required", field: "topic" },
        { status: 400, headers: corsHeaders }
      );
    }

    if (!consultationDate || !DATE_REGEX.test(consultationDate)) {
      return NextResponse.json(
        {
          error: "consultation_date is required in YYYY-MM-DD format",
          field: "consultation_date",
        },
        { status: 400, headers: corsHeaders }
      );
    }

    if (!consultationSlot || !CONSULTATION_SLOTS.includes(consultationSlot)) {
      return NextResponse.json(
        {
          error: "consultation_slot must be one of the available slots",
          field: "consultation_slot",
          allowed_slots: CONSULTATION_SLOTS,
        },
        { status: 400, headers: corsHeaders }
      );
    }
  } else if (consultationDate && !DATE_REGEX.test(consultationDate)) {
    return NextResponse.json(
      {
        error: "consultation_date must be in YYYY-MM-DD format",
        field: "consultation_date",
      },
      { status: 400, headers: corsHeaders }
    );
  }

  const timezone =
    rawTimezone ??
    (resolvedSource === "website_consultation" ? DEFAULT_TIMEZONE : null);

  const supabase = createAdminClient();

  const { data: lead, error } = await supabase
    .from("leads")
    .insert({
      full_name: fullName,
      email,
      company_name: companyName,
      job_title: jobTitle,
      country_code: countryCode,
      phone,
      topic,
      consultation_date: consultationDate,
      consultation_slot: consultationSlot,
      timezone,
      notes,
      source: resolvedSource,
      status: "new",
    })
    .select(
      "id, full_name, email, company_name, job_title, topic, consultation_date, consultation_slot, timezone, source, status, created_at"
    )
    .single();

  if (error) {
    if (error.code === "23505") {
      return NextResponse.json(
        {
          error:
            "This consultation time slot is already booked. Please choose another slot.",
          field: "consultation_slot",
        },
        { status: 409, headers: corsHeaders }
      );
    }

    return NextResponse.json(
      { error: error.message },
      { status: 500, headers: corsHeaders }
    );
  }

  // Notify active admins and record activity log (non-fatal if auxiliary writes fail)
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
          title: "New Website Consultation Enquiry",
          message: `${lead.full_name}${lead.company_name ? ` (${lead.company_name})` : ""} booked a consultation${lead.topic ? ` for ${lead.topic}` : ""}.`,
          link: "/leads",
        }))
      );
    }

    await supabase.from("activity_logs").insert({
      actor_id: null,
      action:
        resolvedSource === "website_consultation"
          ? "Website consultation booked"
          : "Website contact enquiry submitted",
      entity_type: "lead",
      entity_id: lead.id,
      metadata: {
        source: resolvedSource,
        consultation_date: lead.consultation_date,
        consultation_slot: lead.consultation_slot,
      },
    });
  } catch {
    // Lead creation succeeded; auxiliary notification/log errors should not fail the booking
  }

  return NextResponse.json(
    { success: true, lead },
    { status: 201, headers: corsHeaders }
  );
}
