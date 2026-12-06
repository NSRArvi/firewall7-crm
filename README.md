# Firewall 7 — CRM & Business Management System

Centralised CRM & Business Management platform for **Firewall 7** (cybersecurity services), built with Next.js App Router, Supabase, TanStack Query, Recharts, and `shadcn/ui`.

---

## Tech Stack & Design Standards

- **Framework:** Next.js `16.4.6` (App Router), React `19.3.0`, TypeScript
- **Database, Auth & Storage:** Supabase (PostgreSQL, Row Level Security, Supabase Auth, Private Storage Buckets)
- **State & Data Fetching:** `@tanstack/react-query`
- **Charts:** `recharts` (`3.10.1`)
- **UI & Styling:** Tailwind CSS v4, `shadcn/ui` (`Button`, `Input`, `Label`, `Checkbox`, `Select`, `Dialog`, `Popover`, `DatePicker`), `lucide-react`
- **Typography:** `Plus Jakarta Sans` + `JetBrains Mono`
- **Design Conventions:**
  - Full-bleed edge-to-edge SaaS layout (`CrmShell`) with a `64px → 232px` hover-expanding & pinnable icon rail (`DesktopSidebar`)
  - Crisp `crm-surface` cards, `.crm-tablist` underline navigation, unified `.crm-table` data tables with `table-badges.tsx` primitives (`AvatarBadge`, `StatusPill`, `StatusPillSelect`, `RowIconAction`, `TableFooter`), and `#f97316` orange accent
  - Base `rounded` border radius across all components (no `rounded-lg`/`xl`/`2xl`/`3xl`, except `rounded-full` for avatars and status dots)
  - Solid modals, selects, and popovers (`bg-white dark:bg-slate-900`)
  - Light & Dark mode support (`ThemeProvider`)
  - Global Toast notifications (`ToastProvider`) and `ConfirmDeleteModal` (`components/ui/confirm-delete-modal.tsx`) before all destructive actions
  - SEO `metadata` (`title` and `description`) on every route

---

## Getting Started

### 1. Install & Configure Environment

```bash
npm install
```

Create `.env.local` in the project root:

```env
NEXT_PUBLIC_SUPABASE_URL=your_supabase_url
NEXT_PUBLIC_SUPABASE_ANON_KEY=your_supabase_anon_or_publishable_key
SUPABASE_SERVICE_ROLE_KEY=your_supabase_secret_or_service_role_key
```

> **Where to get keys:** Supabase Dashboard → **Project Settings → API Keys**. Both legacy (`anon` / `service_role`) and new (`sb_publishable_...` / `sb_secret_...`) keys are supported. Never expose `SUPABASE_SERVICE_ROLE_KEY` to the browser.

### 2. One-Shot Database Setup

Paste and run [`supabase/full_setup.sql`](supabase/full_setup.sql) in **Supabase Dashboard → SQL Editor** on a fresh (or existing) project. This single idempotent script sets up:
- All **20 CRM tables** across Modules 2.1–2.10 (`roles`, `designations`, `profiles`, `leads`, `lead_activities`, `clients`, `client_documents`, `client_communications`, `service_categories`, `services`, `quotations`, `quotation_items`, `invoices`, `payments`, `projects`, `project_tasks`, `project_documents`, `project_links`, `activity_logs`, `notifications`)
- RLS helper functions (`get_my_role()`, `is_active_user()`), auth signup trigger (`handle_new_user()`), table-level `GRANT`s, and RLS policies
- Private Storage buckets (`client-documents`, `project-documents`) with active-team policies
- Partial unique index preventing consultation double-booking (`leads_unique_consultation_slot_idx`)
- Default Roles (`Admin`, `Manager`, `Member`), default Admin account (`admin@firewall7.com` / `@Firewall7`), and **7 cybersecurity service categories (`01`–`07`) + 27 services**

### 3. Run Locally

```bash
npm run dev
```

Sign in at `http://localhost:3000/login` using **`admin@firewall7.com`** / **`@Firewall7`**.

---

## Implemented Modules (All Core Modules 2.1 – 2.10 Complete)

- **Authentication, Private Routes & RBAC**
  - `middleware.ts` protects all CRM routes and redirects unauthenticated users to `/login` (while keeping `/api/enquiries` fast-bypassed and public for website forms)
  - `/login` with `shadcn/ui` controls, password show/hide toggle, Remember me, Light/Dark toggle, and Toast feedback
  - Server-backed `GET /api/auth/me` + `usePermissions()` hook cleanly resolve active user profiles, custom role permissions, and notification counts

- **Module 2.1 — Admin Dashboard (`/`)**
  - Live Supabase KPI cards (Active Projects, Active Clients, Quotations, Win Rate, New Leads)
  - Interactive **Revenue and Collections** Recharts bar chart with **6M / 12M** range toggle, local timezone bucketing, payment reconciliation, and theme-aware currency tooltip
  - **Operations Health** semi-circle gauge, **Recent Leads & Enquiries** table, and **Pending Tasks & Deadlines** tracker

- **Module 2.2 — Lead Management (`/leads`)**
  - Top 4-column KPI strip with sparklines and underline status tabs (`All`, `New`, `Contacted`, `Proposal Sent`, `Won`, `Lost`)
  - Inline status pill dropdowns, multi-select checkboxes with floating dark bulk-delete bar, assignee selection, follow-up activity log, CSV export, and one-click **Convert to Client** (carrying over `contact_job_title` and `timezone`)

- **Module 2.3 — Client Management (`/clients`, `/clients/[id]`)**
  - Full client directory + CSV export and structured profile view/editor (`components/clients/client-profile-tab.tsx`) covering **Company & Account** (status, account manager, industry, size, website, timezone, address), **Billing & Legal** (tax ID/ABN, billing email, payment terms), **Primary & Secondary Contacts**, and **Cybersecurity & Contract Context** (compliance targets like ISO 27001 / SOC 2 / Essential Eight / PCI-DSS, renewal date, notes)
  - Private document uploads via Supabase Storage (`client-documents`), communications log, and quotation/invoice/project history tabs

- **Module 2.4 — Cybersecurity Service Catalog (`/services`)**
  - Pre-seeded with Firewall 7's 7 service categories (`01 Cyber Strategy & Advisory` through `07 Application, Engineering & AI Security`) and 27 services
  - Supports **Table** view, 3-column **Catalog** overview, category filter tabs, billing cycle filters (`one_time`, `monthly`, `annual`), inline status toggles, full CRUD for both **Services** and **Categories** (including editing/deleting categories directly from the `Categories` tab, selected-category toolbar, or Catalog cards), and direct integration with Quotation line items

- **Module 2.5 — Quotation Management (`/quotations`)**
  - Quotation builder (`components/quotations/create-quotation-dialog.tsx`) supporting pre-filled Services Catalog items and custom line items, tax & discount calculation, status tracking, client email endpoint (`/api/quotations/send`), and downloadable PDF proposals (`lib/quotation-pdf.ts`)

- **Module 2.6 — Invoice & Payment Management (`/invoices`)**
  - Invoice generation, partial/full payment recording, visual Paid vs. Balance progress bars, overdue highlighting & filtering, and downloadable PDF invoices (`lib/invoice-pdf.ts`)

- **Module 2.7 — Project Management (`/projects`, `/projects/[id]`)**
  - Project directory with 10-segment task completion progress bars, project manager assignment, deadlines, Kanban task board, private project document storage (`project-documents`), and external resource links

- **Module 2.8 — Website Consultation Booking & Enquiry API (`/api/enquiries`)**
  - Public CORS-enabled **`GET /api/enquiries?date=YYYY-MM-DD`** for real-time booked/available consultation slots
  - Public CORS-enabled **`POST /api/enquiries`** with payload validation, `9:00 AM` → `9.00 AM` slot normalization, `409 Conflict` double-booking protection, automatic `activity_logs` entry, and active Admin notifications (also supports `"source": "website_contact"`)
  - Complete frontend handoff guide in [`docs/LEAD_ENQUIRY_API.md`](docs/LEAD_ENQUIRY_API.md)

- **Module 2.9 — User, Role & Designation Management (`/team`)**
  - Modularized into `components/team/` (`members-tab.tsx`, `roles-tab.tsx`, `designations-tab.tsx`, `team-client.tsx`)
  - Admin can create/delete team members, assign Roles & Designations, and toggle `active`/`inactive` (with explicit **Save** button; Admin account is protected from edits/deletion)
  - Custom Role permission matrix (`view`, `create`, `edit`, `delete` per module) + Designation management + dynamic sidebar permission filtering

- **Module 2.10 — Reports & Activity Logs (`/reports`)**
  - Live pipeline stage, project status, revenue collected, and outstanding balance summaries with CSV export
  - Searchable administrative `activity_logs` viewer

---

## Optional Future Enhancements

- Automated Google Calendar invite / Google Meet link generation and confirmation emails upon consultation booking (`POST /api/enquiries`)

---

## Out of Scope (Specification Section 5)

- Advanced cybersecurity monitoring, automated vulnerability scanning, SIEM operations, MDR operations, automated threat detection, and security incident response automation.
