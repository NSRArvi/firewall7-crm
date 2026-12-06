# Firewall 7 CRM — Public Careers & Job Application API

This document explains how to connect the public Firewall 7 website (`/careers` and `/careers/[slug]#apply`) to the Firewall 7 CRM backend.

---

## Base URL & Authentication

- **Base URL:** `https://<YOUR_CRM_DOMAIN>` (local dev: `http://localhost:3000`)
- **Authentication:** **None required.** All `/api/careers/*` endpoints are public with CORS enabled (`Access-Control-Allow-Origin: *`).
- **Security Note:** Never put Supabase keys in the public website frontend. CV files are uploaded through the CRM API directly into the private `career-cvs` Supabase Storage bucket.

---

## 1. List Open Career Posts & Filters (`GET /api/careers`)

Powers `/careers` (open roles list + Department & Employment Type dropdowns).

### Request

```http
GET /api/careers?department=engineering&employment_type=full-time&search=security
```

All query parameters are optional:
- `department` — department `slug` or `name`
- `employment_type` — employment type `slug` or `name`
- `search` — free-text search across title, description, location, work place, department, type

### Response (`200 OK`)

```json
{
  "careers": [
    {
      "id": "uuid",
      "title": "Service Manager - IT Infrastructure & Security",
      "slug": "service-manager-it-infrastructure-security",
      "short_description": "Service Delivery Manager will play a critical role...",
      "location": "Sydney, Australia",
      "work_place": "Onsite",
      "status": "open",
      "created_at": "2026-12-06T12:00:00.000Z",
      "department": { "id": "uuid", "name": "Engineering", "slug": "engineering" },
      "employment_type": { "id": "uuid", "name": "Full-time", "slug": "full-time" }
    }
  ],
  "total": 1,
  "departments": [
    { "id": "uuid", "name": "Engineering", "slug": "engineering" },
    { "id": "uuid", "name": "Security Operations", "slug": "security-operations" }
  ],
  "employment_types": [
    { "id": "uuid", "name": "Full-time", "slug": "full-time" }
  ]
}
```

---

## 2. Get Career Post Details (`GET /api/careers/:slug`)

Powers `/careers/[slug]`.

### Request

```http
GET /api/careers/service-manager-it-infrastructure-security
```

### Response (`200 OK`)

Returns `{ "career": { ... } }` including `description`, `responsibilities` (`string[]`), `requirements` (`string[]`), `benefits` (`string[]`), `department`, `employment_type`, `location`, and `work_place`. Returns `404` if not found or closed.

---

## 3. Submit Job Application + CV Upload (`POST /api/careers/:slug/apply`)

Powers `/careers/[slug]#apply`. Send **`multipart/form-data`** (do NOT manually set `Content-Type` header when using browser `FormData`).

### FormData Fields

| Form UI Field | FormData Key | Type | Required | Notes |
| --- | --- | --- | --- | --- |
| **First name\*** | `first_name` | `string` | **Yes** | |
| **Last name\*** | `last_name` | `string` | **Yes** | |
| **Email\*** | `email` | `string` | **Yes** | Valid email address |
| **Phone\*** | `phone` | `string` | **Yes** | |
| **Australian working rights\*** | `working_rights` | `string` | **Yes** | Selected dropdown value |
| **Current security clearance** | `security_clearance` | `string` | No | Optional dropdown value |
| **LinkedIn or portfolio URL** | `linkedin_url` | `string` | No | Optional URL |
| **CV / Resume\*** | `cv` | `File` | **Yes** | `.pdf`, `.doc`, or `.docx`, max **5 MB** |
| **Why this role?** | `why_this_role` | `string` | No | Optional textarea |
| **Privacy Policy consent\*** | `privacy_accepted` | `"true"` | **Yes** | Must be `"true"` |

### TypeScript `fetch` Example

```ts
const formData = new FormData();
formData.append("first_name", "Jane");
formData.append("last_name", "Smith");
formData.append("email", "jane@example.com");
formData.append("phone", "0412 345 678");
formData.append("working_rights", "Australian Citizen");
formData.append("security_clearance", "Baseline");
formData.append("linkedin_url", "https://linkedin.com/in/janesmith");
formData.append("why_this_role", "Passionate about infrastructure security...");
formData.append("privacy_accepted", "true");
formData.append("cv", fileInput.files[0]);

const res = await fetch(
  `https://<YOUR_CRM_DOMAIN>/api/careers/${slug}/apply`,
  { method: "POST", body: formData }
);

const data = await res.json();
if (!res.ok) throw new Error(data.error || "Application failed");
```

### Responses

- **`201 Created`**: `{ "success": true, "application": { "id", "career_id", "first_name", "last_name", "email", "status", "created_at" } }`
- **`400 Bad Request`**: `{ "error": "...", "field": "cv" }` (validation or file size/type error)
- **`404 Not Found`**: `{ "error": "Career post not found or no longer accepting applications." }`
- **`500 Internal Server Error`**: `{ "error": "..." }`
