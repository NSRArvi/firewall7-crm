# Firewall 7 CRM — Public Lead & Consultation Booking API

This document describes how to integrate the public website **Consultation Meeting** form (and optional general contact form) with the Firewall 7 CRM backend.

---

## Base URL & Authentication

- **Base URL:** `https://<YOUR_CRM_DOMAIN>` (local dev: `http://localhost:3000`)
- **Authentication:** **None required.** `/api/enquiries` is a public endpoint with CORS enabled (`Access-Control-Allow-Origin: *`, methods `GET, POST, OPTIONS`).
- **Security Note:** Never put any Supabase URL, anon key, or service role key in the public website frontend. The frontend only calls `/api/enquiries`.

---

## 1. Check Available Consultation Slots (`GET /api/enquiries`)

Call this when the user opens the calendar or selects a date so already-booked slots can be disabled in the UI.

### Request

```http
GET /api/enquiries?date=2026-12-02
```

| Query Param | Type | Required | Format | Description |
| --- | --- | --- | --- | --- |
| `date` | `string` | Yes | `YYYY-MM-DD` | Selected calendar date |

### Responses

#### `200 OK`

```json
{
  "date": "2026-12-02",
  "slots": [
    "9.00 AM",
    "10.00 AM",
    "11.00 AM",
    "12.00 PM",
    "1.00 PM",
    "2.00 PM",
    "3.00 PM"
  ],
  "booked_slots": ["10.00 AM", "1.00 PM"],
  "available_slots": [
    "9.00 AM",
    "11.00 AM",
    "12.00 PM",
    "2.00 PM",
    "3.00 PM"
  ]
}
```

#### `400 Bad Request`

Returned when `date` is missing or not in `YYYY-MM-DD` format:

```json
{
  "error": "Query parameter 'date' is required in YYYY-MM-DD format."
}
```

---

## 2. Submit Consultation Meeting Form (`POST /api/enquiries`)

Creates a new lead in the CRM with `status: "new"`, prevents double-booking of the same date + time slot, logs the activity, and notifies all active CRM admins.

### Request Headers

```http
Content-Type: application/json
```

### UI Field Mapping (Consultation Meeting Form)

By default (`source` omitted or `"website_consultation"`), all Consultation Meeting fields below are validated:

| Form UI Field | JSON Key | Type | Required | Format / Allowed Values | Example |
| --- | --- | --- | --- | --- | --- |
| **Full Name\*** | `full_name` | `string` | **Yes** | Non-empty string | `"Noor Washe"` |
| **Email\*** | `email` | `string` | **Yes** | Valid email address | `"noor@example.com"` |
| **Company Name\*** | `company_name` | `string` | **Yes** | Non-empty string | `"Apex FinTech"` |
| **Job Title (optional)** | `job_title` | `string \| null` | No | Optional string | `"Head of Security"` |
| **What Would You Like to Discuss?\*** | `topic` | `string` | **Yes** | Selected dropdown value | `"Penetration Testing"` |
| **Calendar Date** | `consultation_date` | `string` | **Yes** | `YYYY-MM-DD` | `"2026-12-02"` |
| **Time Slot** | `consultation_slot` | `string` | **Yes** | One of `9.00 AM`, `10.00 AM`, `11.00 AM`, `12.00 PM`, `1.00 PM`, `2.00 PM`, `3.00 PM` *(colon format like `"9:00 AM"` is automatically normalized to `"9.00 AM"`)* | `"11.00 AM"` |
| **Time Zone** | `timezone` | `string` | No | Defaults to `"(GMT+11:00) Sydney, Melbourne"` if omitted | `"(GMT+11:00) Sydney, Melbourne"` |
| *(Optional)* Country Code | `country_code` | `string \| null` | No | Calling prefix if collected | `"+61"` |
| *(Optional)* Phone | `phone` | `string \| null` | No | Phone number if collected | `"412345678"` |
| *(Optional)* Notes | `notes` | `string \| null` | No | Free-text notes | `"Looking for Q1 audit"` |
| *(Optional)* Form Source | `source` | `string` | No | `"website_consultation"` *(default)* or `"website_contact"` | `"website_consultation"` |

> **General Contact Form Mode:** If you also send enquiries from a general Contact Us form without a date/time picker, pass `"source": "website_contact"`. In that mode, only `full_name` and `email` are required (if `consultation_date` is included, it still must follow `YYYY-MM-DD`).

### Example Request Body

```json
{
  "full_name": "Noor Washe",
  "email": "noor@apexfintech.com",
  "company_name": "Apex FinTech",
  "job_title": "CISO",
  "topic": "Penetration Testing & SOC Audit",
  "consultation_date": "2026-12-02",
  "consultation_slot": "11.00 AM",
  "timezone": "(GMT+11:00) Sydney, Melbourne"
}
```

### Responses

#### `201 Created`

```json
{
  "success": true,
  "lead": {
    "id": "550e8400-e29b-41d4-a716-446655440000",
    "full_name": "Noor Washe",
    "email": "noor@apexfintech.com",
    "company_name": "Apex FinTech",
    "job_title": "CISO",
    "topic": "Penetration Testing & SOC Audit",
    "consultation_date": "2026-12-02",
    "consultation_slot": "11.00 AM",
    "timezone": "(GMT+11:00) Sydney, Melbourne",
    "source": "website_consultation",
    "status": "new",
    "created_at": "2026-12-01T07:05:00.000Z"
  }
}
```

#### `400 Bad Request` (Validation Error)

Includes `field` so the frontend can highlight the specific input:

```json
{
  "error": "company_name is required",
  "field": "company_name"
}
```

When an invalid `consultation_slot` is sent, `allowed_slots` is also returned:

```json
{
  "error": "consultation_slot must be one of the available slots",
  "field": "consultation_slot",
  "allowed_slots": [
    "9.00 AM",
    "10.00 AM",
    "11.00 AM",
    "12.00 PM",
    "1.00 PM",
    "2.00 PM",
    "3.00 PM"
  ]
}
```

#### `409 Conflict` (Slot Already Booked)

Returned if another lead (with `status !== "lost"`) has already booked that `consultation_date` + `consultation_slot`. Refresh `GET /api/enquiries?date=...` and prompt the user to select another time:

```json
{
  "error": "This consultation time slot is already booked. Please choose another slot.",
  "field": "consultation_slot"
}
```

#### `500 Internal Server Error`

```json
{
  "error": "Database error message"
}
```

---

## 3. TypeScript Frontend Integration Example

```ts
const CRM_API_BASE = "https://<YOUR_CRM_DOMAIN>"; // e.g. http://localhost:3000 in dev

export interface SlotAvailabilityResponse {
  date: string;
  slots: string[];
  booked_slots: string[];
  available_slots: string[];
}

export interface ConsultationPayload {
  full_name: string;
  email: string;
  company_name: string;
  job_title?: string;
  topic: string;
  consultation_date: string; // YYYY-MM-DD
  consultation_slot: string; // e.g. "11.00 AM"
  timezone?: string;
}

export async function fetchBookedSlots(
  date: string
): Promise<SlotAvailabilityResponse> {
  const res = await fetch(
    `${CRM_API_BASE}/api/enquiries?date=${encodeURIComponent(date)}`,
    { method: "GET" }
  );

  const data = await res.json();
  if (!res.ok) {
    throw new Error(data.error || "Failed to load available slots");
  }
  return data;
}

export async function submitConsultationBooking(payload: ConsultationPayload) {
  const res = await fetch(`${CRM_API_BASE}/api/enquiries`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });

  const data = await res.json();

  if (res.status === 409) {
    // Refresh slots and ask the user to choose another time
    throw new Error(data.error || "Selected time slot is no longer available.");
  }

  if (!res.ok) {
    throw new Error(data.error || "Failed to schedule meeting.");
  }

  return data.lead;
}
```

---

## 4. `curl` Test Commands

### Check Slots for a Date

```bash
curl "http://localhost:3000/api/enquiries?date=2026-12-02"
```

### Submit a Consultation Booking

```bash
curl -X POST "http://localhost:3000/api/enquiries" \
  -H "Content-Type: application/json" \
  -d '{
    "full_name": "Noor Washe",
    "email": "noor@apexfintech.com",
    "company_name": "Apex FinTech",
    "job_title": "CTO",
    "topic": "Penetration Testing",
    "consultation_date": "2026-12-02",
    "consultation_slot": "9.00 AM",
    "timezone": "(GMT+11:00) Sydney, Melbourne"
  }'
```

---

## Important Note on Calendar Invites & Google Meet Links

This endpoint creates the lead record in Firewall 7 CRM, enforces slot availability (preventing double-booking), logs the event to `activity_logs`, and creates an in-app notification for CRM admins. Automated Google Meet link creation and confirmation email delivery are **not** yet implemented on the backend; if you display confirmation text on the frontend, trigger email/calendar invites from a separate service or let the CRM team follow up manually until automated email/Google Calendar integration is added.
