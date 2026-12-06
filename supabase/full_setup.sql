-- ============================================================================
-- Firewall 7 CRM & Business Management System
-- Complete One-Shot Database Setup (All Modules 2.1 - 2.10 + Admin Seeding)
-- Paste & run this entire script in Supabase -> SQL Editor on a fresh project.
-- ============================================================================

-- 1. EXTENSIONS
create extension if not exists "uuid-ossp";
create extension if not exists "pgcrypto";

-- 2. ENUM TYPES (idempotent)
do $$
begin
  create type public.user_role as enum ('admin', 'manager', 'member');
exception when duplicate_object then null;
end $$;

do $$
begin
  create type public.account_status as enum ('active', 'inactive', 'invited');
exception when duplicate_object then null;
end $$;

do $$
begin
  create type public.lead_status as enum ('new', 'contacted', 'qualified', 'proposal_sent', 'won', 'lost');
exception when duplicate_object then null;
end $$;

do $$
begin
  create type public.lead_source as enum ('website_consultation', 'website_contact', 'referral', 'outbound', 'other');
exception when duplicate_object then null;
end $$;

do $$
begin
  create type public.quotation_status as enum ('draft', 'sent', 'approved', 'rejected', 'expired');
exception when duplicate_object then null;
end $$;

do $$
begin
  create type public.invoice_status as enum ('unpaid', 'partially_paid', 'paid', 'overdue', 'cancelled');
exception when duplicate_object then null;
end $$;

do $$
begin
  create type public.project_status as enum ('planning', 'in_progress', 'review', 'completed', 'on_hold');
exception when duplicate_object then null;
end $$;

do $$
begin
  create type public.task_status as enum ('todo', 'in_progress', 'done');
exception when duplicate_object then null;
end $$;

do $$
begin
  create type public.client_status as enum ('active', 'onboarding', 'retainer', 'inactive');
exception when duplicate_object then null;
end $$;

do $$
begin
  create type public.career_status as enum ('draft', 'open', 'closed');
exception when duplicate_object then null;
end $$;

do $$
begin
  create type public.application_status as enum ('new', 'reviewing', 'shortlisted', 'interview', 'offered', 'hired', 'rejected');
exception when duplicate_object then null;
end $$;

-- 3. CORE TABLES

-- 3.1 Roles & Designations (Module 2.9)
create table if not exists public.roles (
  id uuid primary key default gen_random_uuid(),
  name text not null unique,
  description text,
  is_system boolean not null default false,
  permissions jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.designations (
  id uuid primary key default gen_random_uuid(),
  title text not null unique,
  department text,
  created_at timestamptz not null default now()
);

-- 3.2 Profiles (linked to auth.users, roles, designations)
create table if not exists public.profiles (
  id uuid references auth.users on delete cascade primary key,
  full_name text not null,
  email text not null unique,
  role public.user_role not null default 'member',
  role_id uuid references public.roles(id) on delete set null,
  designation_id uuid references public.designations(id) on delete set null,
  status public.account_status not null default 'active',
  avatar_url text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.profiles
  add column if not exists role_id uuid references public.roles(id) on delete set null,
  add column if not exists designation_id uuid references public.designations(id) on delete set null;

-- 3.3 Leads & Lead Activities (Modules 2.2 & 2.8)
create table if not exists public.leads (
  id uuid primary key default gen_random_uuid(),
  full_name text not null,
  email text not null,
  company_name text,
  job_title text,
  country_code text,
  phone text,
  topic text,
  notes text,
  source public.lead_source not null default 'website_consultation',
  status public.lead_status not null default 'new',
  consultation_date date,
  consultation_slot text,
  timezone text,
  assigned_to uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.leads
  add column if not exists country_code text;

create index if not exists leads_consultation_date_idx
  on public.leads (consultation_date)
  where consultation_date is not null;

create unique index if not exists leads_unique_consultation_slot_idx
  on public.leads (consultation_date, consultation_slot)
  where consultation_date is not null
    and consultation_slot is not null
    and status <> 'lost';

create table if not exists public.lead_activities (
  id uuid primary key default gen_random_uuid(),
  lead_id uuid references public.leads(id) on delete cascade not null,
  author_id uuid references public.profiles(id) on delete set null,
  activity_type text not null, -- 'note', 'call', 'email', 'meeting', 'status_change'
  content text not null,
  follow_up_at timestamptz,
  created_at timestamptz not null default now()
);

-- 3.4 Clients, Documents & Communications (Module 2.3)
create table if not exists public.clients (
  id uuid primary key default gen_random_uuid(),
  company_name text not null,
  contact_name text not null,
  contact_job_title text,
  email text not null,
  country_code text,
  phone text,
  address text,
  industry text,
  website text,
  company_size text,
  status public.client_status not null default 'active',
  account_manager_id uuid references public.profiles(id) on delete set null,
  timezone text,
  tax_id text,
  billing_email text,
  payment_terms text,
  secondary_contact_name text,
  secondary_contact_email text,
  secondary_contact_phone text,
  compliance_frameworks text[] not null default '{}',
  contract_renewal_date date,
  notes text,
  lead_id uuid references public.leads(id) on delete set null,
  created_by uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.clients
  add column if not exists country_code text,
  add column if not exists website text,
  add column if not exists company_size text,
  add column if not exists status public.client_status not null default 'active',
  add column if not exists account_manager_id uuid references public.profiles(id) on delete set null,
  add column if not exists timezone text,
  add column if not exists tax_id text,
  add column if not exists billing_email text,
  add column if not exists payment_terms text,
  add column if not exists contact_job_title text,
  add column if not exists secondary_contact_name text,
  add column if not exists secondary_contact_email text,
  add column if not exists secondary_contact_phone text,
  add column if not exists compliance_frameworks text[] not null default '{}',
  add column if not exists contract_renewal_date date,
  add column if not exists notes text;

create table if not exists public.client_documents (
  id uuid primary key default gen_random_uuid(),
  client_id uuid references public.clients(id) on delete cascade not null,
  file_name text not null,
  file_path text not null,
  file_size bigint,
  uploaded_by uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now()
);

create table if not exists public.client_communications (
  id uuid primary key default gen_random_uuid(),
  client_id uuid references public.clients(id) on delete cascade not null,
  author_id uuid references public.profiles(id) on delete set null,
  channel text not null default 'note', -- 'note', 'call', 'email', 'meeting'
  summary text not null,
  created_at timestamptz not null default now()
);

-- 3.5 Cybersecurity Services Catalog (Module 2.4)
create table if not exists public.service_categories (
  id uuid primary key default gen_random_uuid(),
  code text not null unique,
  name text not null unique,
  slug text not null unique,
  description text,
  sort_order integer not null default 0,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.services (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  slug text unique,
  category text not null,
  category_id uuid references public.service_categories(id) on delete set null,
  description text,
  base_price numeric(12, 2) not null default 0,
  billing_cycle text not null default 'one_time', -- 'one_time', 'monthly', 'annual'
  sort_order integer not null default 0,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.services
  add column if not exists slug text,
  add column if not exists category_id uuid references public.service_categories(id) on delete set null,
  add column if not exists sort_order integer not null default 0;

create unique index if not exists services_slug_idx
  on public.services (slug);

create index if not exists services_category_id_idx
  on public.services (category_id);

-- 3.6 Quotations & Quotation Items (Module 2.5)
create table if not exists public.quotations (
  id uuid primary key default gen_random_uuid(),
  quote_number text not null unique,
  client_id uuid references public.clients(id) on delete cascade not null,
  status public.quotation_status not null default 'draft',
  subtotal numeric(12, 2) not null default 0,
  tax_rate numeric(5, 2) not null default 0,
  discount_amount numeric(12, 2) not null default 0,
  total numeric(12, 2) not null default 0,
  valid_until date,
  notes text,
  created_by uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.quotation_items (
  id uuid primary key default gen_random_uuid(),
  quotation_id uuid references public.quotations(id) on delete cascade not null,
  service_id uuid references public.services(id) on delete set null,
  description text not null,
  quantity integer not null default 1,
  unit_price numeric(12, 2) not null default 0,
  total numeric(12, 2) not null default 0
);

-- 3.7 Invoices & Payments (Module 2.6)
create table if not exists public.invoices (
  id uuid primary key default gen_random_uuid(),
  invoice_number text not null unique,
  client_id uuid references public.clients(id) on delete cascade not null,
  quotation_id uuid references public.quotations(id) on delete set null,
  status public.invoice_status not null default 'unpaid',
  subtotal numeric(12, 2) not null default 0,
  tax_rate numeric(5, 2) not null default 0,
  discount_amount numeric(12, 2) not null default 0,
  total numeric(12, 2) not null default 0,
  amount_paid numeric(12, 2) not null default 0,
  due_date date not null,
  created_by uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.payments (
  id uuid primary key default gen_random_uuid(),
  invoice_id uuid references public.invoices(id) on delete cascade not null,
  amount numeric(12, 2) not null,
  payment_method text not null,
  payment_date date not null default current_date,
  reference_number text,
  recorded_by uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now()
);

-- 3.8 Projects, Tasks, Documents & Links (Module 2.7)
create table if not exists public.projects (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  client_id uuid references public.clients(id) on delete cascade not null,
  status public.project_status not null default 'planning',
  start_date date,
  deadline date,
  manager_id uuid references public.profiles(id) on delete set null,
  description text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.project_tasks (
  id uuid primary key default gen_random_uuid(),
  project_id uuid references public.projects(id) on delete cascade not null,
  title text not null,
  description text,
  status public.task_status not null default 'todo',
  assigned_to uuid references public.profiles(id) on delete set null,
  due_date date,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.project_documents (
  id uuid primary key default gen_random_uuid(),
  project_id uuid references public.projects(id) on delete cascade not null,
  file_name text not null,
  file_path text not null,
  file_size bigint,
  uploaded_by uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now()
);

create table if not exists public.project_links (
  id uuid primary key default gen_random_uuid(),
  project_id uuid references public.projects(id) on delete cascade not null,
  title text not null,
  url text not null,
  created_by uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now()
);

-- 3.9 Activity Logs & Notifications (Module 2.10)
create table if not exists public.activity_logs (
  id uuid primary key default gen_random_uuid(),
  actor_id uuid references public.profiles(id) on delete set null,
  action text not null,
  entity_type text not null,
  entity_id uuid,
  metadata jsonb default '{}'::jsonb,
  created_at timestamptz not null default now()
);

create table if not exists public.notifications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references public.profiles(id) on delete cascade not null,
  title text not null,
  message text not null,
  is_read boolean not null default false,
  link text,
  created_at timestamptz not null default now()
);

-- 3.10 Careers & Job Applications
create table if not exists public.career_departments (
  id uuid primary key default gen_random_uuid(),
  name text not null unique,
  slug text not null unique,
  sort_order integer not null default 0,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.career_employment_types (
  id uuid primary key default gen_random_uuid(),
  name text not null unique,
  slug text not null unique,
  sort_order integer not null default 0,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.careers (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  slug text not null unique,
  short_description text not null,
  description text,
  responsibilities text[] not null default '{}',
  requirements text[] not null default '{}',
  benefits text[] not null default '{}',
  department_id uuid references public.career_departments(id) on delete set null,
  employment_type_id uuid references public.career_employment_types(id) on delete set null,
  location text not null default 'Sydney, Australia',
  work_place text not null default 'Onsite', -- 'Onsite', 'Hybrid', 'Remote'
  status public.career_status not null default 'open',
  created_by uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists careers_status_idx on public.careers (status);
create index if not exists careers_department_idx on public.careers (department_id);
create index if not exists careers_employment_type_idx on public.careers (employment_type_id);

create table if not exists public.career_applications (
  id uuid primary key default gen_random_uuid(),
  career_id uuid references public.careers(id) on delete cascade not null,
  first_name text not null,
  last_name text not null,
  email text not null,
  phone text not null,
  working_rights text not null,
  security_clearance text,
  linkedin_url text,
  why_this_role text,
  cv_file_name text not null,
  cv_file_path text not null,
  cv_file_size bigint,
  privacy_accepted boolean not null default false,
  status public.application_status not null default 'new',
  notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists career_applications_career_idx
  on public.career_applications (career_id, created_at desc);

-- 4. AUTH & RBAC HELPER FUNCTIONS + TRIGGER

create or replace function public.get_my_role()
returns public.user_role
language sql
stable
security definer
set search_path = public
as $$
  select role from public.profiles where id = auth.uid();
$$;

create or replace function public.is_active_user()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.profiles
    where id = auth.uid() and status = 'active'
  );
$$;

create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_role public.user_role := coalesce((new.raw_user_meta_data->>'role')::public.user_role, 'member');
  v_role_id uuid;
begin
  select id into v_role_id
  from public.roles
  where lower(name) = v_role::text
  limit 1;

  insert into public.profiles (id, full_name, email, role, role_id, status)
  values (
    new.id,
    coalesce(new.raw_user_meta_data->>'full_name', split_part(new.email, '@', 1)),
    new.email,
    v_role,
    v_role_id,
    'active'
  )
  on conflict (id) do update set
    email = excluded.email,
    full_name = coalesce(excluded.full_name, public.profiles.full_name),
    role_id = coalesce(public.profiles.role_id, excluded.role_id);
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute procedure public.handle_new_user();

-- 5. ENABLE ROW LEVEL SECURITY ON ALL TABLES

alter table public.roles enable row level security;
alter table public.designations enable row level security;
alter table public.profiles enable row level security;
alter table public.leads enable row level security;
alter table public.lead_activities enable row level security;
alter table public.clients enable row level security;
alter table public.client_documents enable row level security;
alter table public.client_communications enable row level security;
alter table public.service_categories enable row level security;
alter table public.services enable row level security;
alter table public.quotations enable row level security;
alter table public.quotation_items enable row level security;
alter table public.invoices enable row level security;
alter table public.payments enable row level security;
alter table public.projects enable row level security;
alter table public.project_tasks enable row level security;
alter table public.project_documents enable row level security;
alter table public.project_links enable row level security;
alter table public.activity_logs enable row level security;
alter table public.notifications enable row level security;
alter table public.career_departments enable row level security;
alter table public.career_employment_types enable row level security;
alter table public.careers enable row level security;
alter table public.career_applications enable row level security;

-- 6. RLS POLICIES

-- Profiles
drop policy if exists "Active users can view profiles" on public.profiles;
create policy "Active users can view profiles"
  on public.profiles for select
  to authenticated
  using (auth.uid() = id or public.is_active_user());

drop policy if exists "Users can update own profile" on public.profiles;
create policy "Users can update own profile"
  on public.profiles for update
  to authenticated
  using (auth.uid() = id and public.is_active_user())
  with check (auth.uid() = id);

drop policy if exists "Admins can manage all profiles" on public.profiles;
create policy "Admins can manage all profiles"
  on public.profiles for all
  to authenticated
  using (public.get_my_role() = 'admin' and public.is_active_user())
  with check (public.get_my_role() = 'admin' and public.is_active_user());

-- Roles
drop policy if exists "Active users can view roles" on public.roles;
create policy "Active users can view roles"
  on public.roles for select
  to authenticated
  using (public.is_active_user());

drop policy if exists "Admins can manage roles" on public.roles;
create policy "Admins can manage roles"
  on public.roles for all
  to authenticated
  using (public.get_my_role() = 'admin' and public.is_active_user())
  with check (public.get_my_role() = 'admin' and public.is_active_user());

-- Designations
drop policy if exists "Active users can view designations" on public.designations;
create policy "Active users can view designations"
  on public.designations for select
  to authenticated
  using (public.is_active_user());

drop policy if exists "Admins can manage designations" on public.designations;
create policy "Admins can manage designations"
  on public.designations for all
  to authenticated
  using (public.get_my_role() = 'admin' and public.is_active_user())
  with check (public.get_my_role() = 'admin' and public.is_active_user());

-- Leads & Lead Activities
drop policy if exists "Active team can manage leads" on public.leads;
create policy "Active team can manage leads"
  on public.leads for all
  to authenticated
  using (public.is_active_user())
  with check (public.is_active_user());

drop policy if exists "Active team can manage lead_activities" on public.lead_activities;
create policy "Active team can manage lead_activities"
  on public.lead_activities for all
  to authenticated
  using (public.is_active_user())
  with check (public.is_active_user());

-- Clients, Client Documents & Communications
drop policy if exists "Active team can manage clients" on public.clients;
create policy "Active team can manage clients"
  on public.clients for all
  to authenticated
  using (public.is_active_user())
  with check (public.is_active_user());

drop policy if exists "Active team can manage client_documents" on public.client_documents;
create policy "Active team can manage client_documents"
  on public.client_documents for all
  to authenticated
  using (public.is_active_user())
  with check (public.is_active_user());

drop policy if exists "Active team can manage client_communications" on public.client_communications;
create policy "Active team can manage client_communications"
  on public.client_communications for all
  to authenticated
  using (public.is_active_user())
  with check (public.is_active_user());

-- Services
drop policy if exists "Active team can manage service_categories" on public.service_categories;
create policy "Active team can manage service_categories"
  on public.service_categories for all
  to authenticated
  using (public.is_active_user())
  with check (public.is_active_user());

drop policy if exists "Active team can manage services" on public.services;
create policy "Active team can manage services"
  on public.services for all
  to authenticated
  using (public.is_active_user())
  with check (public.is_active_user());

-- Quotations & Quotation Items
drop policy if exists "Active team can manage quotations" on public.quotations;
create policy "Active team can manage quotations"
  on public.quotations for all
  to authenticated
  using (public.is_active_user())
  with check (public.is_active_user());

drop policy if exists "Active team can manage quotation_items" on public.quotation_items;
create policy "Active team can manage quotation_items"
  on public.quotation_items for all
  to authenticated
  using (public.is_active_user())
  with check (public.is_active_user());

-- Invoices & Payments
drop policy if exists "Active team can manage invoices" on public.invoices;
create policy "Active team can manage invoices"
  on public.invoices for all
  to authenticated
  using (public.is_active_user())
  with check (public.is_active_user());

drop policy if exists "Active team can manage payments" on public.payments;
create policy "Active team can manage payments"
  on public.payments for all
  to authenticated
  using (public.is_active_user())
  with check (public.is_active_user());

-- Projects, Tasks, Documents & Links
drop policy if exists "Active team can manage projects" on public.projects;
create policy "Active team can manage projects"
  on public.projects for all
  to authenticated
  using (public.is_active_user())
  with check (public.is_active_user());

drop policy if exists "Active team can manage project_tasks" on public.project_tasks;
create policy "Active team can manage project_tasks"
  on public.project_tasks for all
  to authenticated
  using (public.is_active_user())
  with check (public.is_active_user());

drop policy if exists "Active team can manage project_documents" on public.project_documents;
create policy "Active team can manage project_documents"
  on public.project_documents for all
  to authenticated
  using (public.is_active_user())
  with check (public.is_active_user());

drop policy if exists "Active team can manage project_links" on public.project_links;
create policy "Active team can manage project_links"
  on public.project_links for all
  to authenticated
  using (public.is_active_user())
  with check (public.is_active_user());

-- Activity Logs & Notifications
drop policy if exists "Active team can view activity_logs" on public.activity_logs;
create policy "Active team can view activity_logs"
  on public.activity_logs for select
  to authenticated
  using (public.is_active_user());

drop policy if exists "Active team can insert activity_logs" on public.activity_logs;
create policy "Active team can insert activity_logs"
  on public.activity_logs for insert
  to authenticated
  with check (public.is_active_user());

drop policy if exists "Users can manage own notifications" on public.notifications;
create policy "Users can manage own notifications"
  on public.notifications for all
  to authenticated
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

-- Careers & Job Applications
drop policy if exists "Active team can manage career_departments" on public.career_departments;
create policy "Active team can manage career_departments"
  on public.career_departments for all
  to authenticated
  using (public.is_active_user())
  with check (public.is_active_user());

drop policy if exists "Active team can manage career_employment_types" on public.career_employment_types;
create policy "Active team can manage career_employment_types"
  on public.career_employment_types for all
  to authenticated
  using (public.is_active_user())
  with check (public.is_active_user());

drop policy if exists "Active team can manage careers" on public.careers;
create policy "Active team can manage careers"
  on public.careers for all
  to authenticated
  using (public.is_active_user())
  with check (public.is_active_user());

drop policy if exists "Active team can manage career_applications" on public.career_applications;
create policy "Active team can manage career_applications"
  on public.career_applications for all
  to authenticated
  using (public.is_active_user())
  with check (public.is_active_user());

-- 7. STORAGE BUCKETS & POLICIES

insert into storage.buckets (id, name, public)
values
  ('client-documents', 'client-documents', false),
  ('project-documents', 'project-documents', false)
on conflict (id) do nothing;

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'career-cvs',
  'career-cvs',
  false,
  5242880,
  array[
    'application/pdf',
    'application/msword',
    'application/vnd.openxmlformats-officedocument.wordprocessingml.document'
  ]
)
on conflict (id) do update set
  file_size_limit = excluded.file_size_limit,
  allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists "Active team can upload client documents" on storage.objects;
create policy "Active team can upload client documents"
  on storage.objects for insert
  to authenticated
  with check (bucket_id = 'client-documents' and public.is_active_user());

drop policy if exists "Active team can view client documents" on storage.objects;
create policy "Active team can view client documents"
  on storage.objects for select
  to authenticated
  using (bucket_id = 'client-documents' and public.is_active_user());

drop policy if exists "Active team can delete client documents" on storage.objects;
create policy "Active team can delete client documents"
  on storage.objects for delete
  to authenticated
  using (bucket_id = 'client-documents' and public.is_active_user());

drop policy if exists "Active team can upload project documents" on storage.objects;
create policy "Active team can upload project documents"
  on storage.objects for insert
  to authenticated
  with check (bucket_id = 'project-documents' and public.is_active_user());

drop policy if exists "Active team can view project documents" on storage.objects;
create policy "Active team can view project documents"
  on storage.objects for select
  to authenticated
  using (bucket_id = 'project-documents' and public.is_active_user());

drop policy if exists "Active team can delete project documents" on storage.objects;
create policy "Active team can delete project documents"
  on storage.objects for delete
  to authenticated
  using (bucket_id = 'project-documents' and public.is_active_user());

drop policy if exists "Active team can upload career cvs" on storage.objects;
create policy "Active team can upload career cvs"
  on storage.objects for insert
  to authenticated
  with check (bucket_id = 'career-cvs' and public.is_active_user());

drop policy if exists "Active team can view career cvs" on storage.objects;
create policy "Active team can view career cvs"
  on storage.objects for select
  to authenticated
  using (bucket_id = 'career-cvs' and public.is_active_user());

drop policy if exists "Active team can delete career cvs" on storage.objects;
create policy "Active team can delete career cvs"
  on storage.objects for delete
  to authenticated
  using (bucket_id = 'career-cvs' and public.is_active_user());

-- 8. SEED DEFAULT ROLES

insert into public.roles (name, description, is_system, permissions)
values
  (
    'Admin',
    'Full access to all CRM modules, team management, roles, and settings.',
    true,
    '{
      "dashboard":  {"view": true, "create": true, "edit": true, "delete": true},
      "leads":      {"view": true, "create": true, "edit": true, "delete": true},
      "clients":    {"view": true, "create": true, "edit": true, "delete": true},
      "services":   {"view": true, "create": true, "edit": true, "delete": true},
      "quotations": {"view": true, "create": true, "edit": true, "delete": true},
      "invoices":   {"view": true, "create": true, "edit": true, "delete": true},
      "projects":   {"view": true, "create": true, "edit": true, "delete": true},
      "careers":    {"view": true, "create": true, "edit": true, "delete": true},
      "reports":    {"view": true, "create": true, "edit": true, "delete": true},
      "team":       {"view": true, "create": true, "edit": true, "delete": true}
    }'::jsonb
  ),
  (
    'Manager',
    'Manage leads, clients, quotations, invoices, and projects.',
    false,
    '{
      "dashboard":  {"view": true, "create": false, "edit": false, "delete": false},
      "leads":      {"view": true, "create": true,  "edit": true,  "delete": false},
      "clients":    {"view": true, "create": true,  "edit": true,  "delete": false},
      "services":   {"view": true, "create": true,  "edit": true,  "delete": false},
      "quotations": {"view": true, "create": true,  "edit": true,  "delete": false},
      "invoices":   {"view": true, "create": true,  "edit": true,  "delete": false},
      "projects":   {"view": true, "create": true,  "edit": true,  "delete": false},
      "careers":    {"view": true, "create": true,  "edit": true,  "delete": false},
      "reports":    {"view": true, "create": false, "edit": false, "delete": false},
      "team":       {"view": true, "create": false, "edit": false, "delete": false}
    }'::jsonb
  ),
  (
    'Member',
    'Standard team member access for assigned leads and projects.',
    false,
    '{
      "dashboard":  {"view": true,  "create": false, "edit": false, "delete": false},
      "leads":      {"view": true,  "create": true,  "edit": true,  "delete": false},
      "clients":    {"view": true,  "create": false, "edit": false, "delete": false},
      "services":   {"view": true,  "create": false, "edit": false, "delete": false},
      "quotations": {"view": true,  "create": false, "edit": false, "delete": false},
      "invoices":   {"view": false, "create": false, "edit": false, "delete": false},
      "projects":   {"view": true,  "create": true,  "edit": true,  "delete": false},
      "reports":    {"view": false, "create": false, "edit": false, "delete": false},
      "team":       {"view": false, "create": false, "edit": false, "delete": false}
    }'::jsonb
  )
on conflict (name) do nothing;

-- 8.5 SEED SERVICE CATEGORIES & SERVICES CATALOG (Module 2.4)

insert into public.service_categories (code, name, slug, sort_order)
values
  ('01', 'Cyber Strategy & Advisory',               'cyber-strategy-advisory',               1),
  ('02', 'Cyber Exposure & Testing',                'cyber-exposure-testing',                2),
  ('03', 'Managed Security Operations',             'managed-security-operations',           3),
  ('04', 'Cloud, Network & Data Security',          'cloud-network-data-security',           4),
  ('05', 'Digital Risk Protection',                 'digital-risk-protection',               5),
  ('06', 'Incident Response & Digital Forensics',   'incident-response-digital-forensics',   6),
  ('07', 'Application, Engineering & AI Security',  'application-engineering-ai-security',   7)
on conflict (code) do update set
  name = excluded.name,
  slug = excluded.slug,
  sort_order = excluded.sort_order,
  updated_at = now();

insert into public.services (name, slug, category, category_id, billing_cycle, sort_order)
select
  s.name,
  s.slug,
  c.name,
  c.id,
  s.billing_cycle,
  s.sort_order
from (
  values
    -- 01 Cyber Strategy & Advisory
    ('01', 'Cyber Advisory & vCISO',                   'cyber-advisory-vciso',                   'monthly',  1),
    ('01', 'Governance, Risk & Compliance',            'governance-risk-compliance',            'one_time', 2),
    ('01', 'Essential Eight Resilience',               'essential-eight-resilience',               'one_time', 3),
    ('01', 'Third-Party & Supply Chain Risk',          'third-party-supply-chain-risk',          'one_time', 4),

    -- 02 Cyber Exposure & Testing
    ('02', 'Cyber Exposure Management',                'cyber-exposure-management',                'monthly',  1),
    ('02', 'Vulnerability Management',                 'vulnerability-management',                 'monthly',  2),
    ('02', 'Compromise Assessment',                    'compromise-assessment',                    'one_time', 3),
    ('02', 'Penetration Testing',                      'penetration-testing',                      'one_time', 4),
    ('02', 'Red Team Assessments',                     'red-team-assessments',                     'one_time', 5),

    -- 03 Managed Security Operations
    ('03', 'Managed Detection & Response',             'managed-detection-response',             'monthly',  1),
    ('03', 'Threat Intelligence & Hunting',            'threat-intelligence-hunting',            'monthly',  2),
    ('03', 'Managed Endpoint & Device Security',       'managed-endpoint-device-security',       'monthly',  3),
    ('03', 'Email & Collaboration Security',           'email-collaboration-security',           'monthly',  4),
    ('03', 'Identity & Access Security',               'identity-access-security',               'monthly',  5),
    ('03', 'Security Awareness & Phishing Training',   'security-awareness-phishing-training',   'annual',   6),

    -- 04 Cloud, Network & Data Security
    ('04', 'Managed Cloud Security',                   'managed-cloud-security',                   'monthly',  1),
    ('04', 'Network & Secure Access Security',         'network-secure-access-security',         'monthly',  2),
    ('04', 'DDoS & Edge Protection',                   'ddos-edge-protection',                   'monthly',  3),
    ('04', 'Data & Database Security',                 'data-database-security',                 'monthly',  4),
    ('04', 'Backup & Recovery Security',               'backup-recovery-security',               'monthly',  5),

    -- 05 Digital Risk Protection
    ('05', 'Brand & Digital Risk Monitoring',          'brand-digital-risk-monitoring',          'monthly',  1),
    ('05', 'Executive Digital Protection',             'executive-digital-protection',             'monthly',  2),

    -- 06 Incident Response & Digital Forensics
    ('06', 'Incident Readiness & Response',            'incident-readiness-response',            'one_time', 1),
    ('06', 'Digital Forensics & Investigation',        'digital-forensics-investigation',        'one_time', 2),

    -- 07 Application, Engineering & AI Security
    ('07', 'Application & API Security',               'application-api-security',               'one_time', 1),
    ('07', 'Security Platform Engineering',            'security-platform-engineering',            'one_time', 2),
    ('07', 'AI & Agentic Security',                    'ai-agentic-security',                    'one_time', 3)
) as s(category_code, name, slug, billing_cycle, sort_order)
join public.service_categories c on c.code = s.category_code
on conflict (slug) do update set
  name = excluded.name,
  category = excluded.category,
  category_id = excluded.category_id,
  sort_order = excluded.sort_order,
  updated_at = now();

-- 8.6 SEED DEFAULT CAREER DEPARTMENTS & EMPLOYMENT TYPES

insert into public.career_departments (name, slug, sort_order)
values
  ('Engineering',          'engineering',          1),
  ('Security Operations',  'security-operations',  2),
  ('Cyber Advisory',       'cyber-advisory',       3),
  ('Cloud & Infrastructure','cloud-infrastructure',4)
on conflict (slug) do nothing;

insert into public.career_employment_types (name, slug, sort_order)
values
  ('Full-time',  'full-time',  1),
  ('Part-time',  'part-time',  2),
  ('Contract',   'contract',   3),
  ('Internship', 'internship', 4)
on conflict (slug) do nothing;

-- 9. SEED ADMIN ACCOUNT: admin@firewall7.com / @Firewall7

do $$
declare
  admin_id uuid;
  admin_role_id uuid;
begin
  perform set_config('search_path', 'public, extensions', true);

  select id into admin_role_id from public.roles where name = 'Admin' limit 1;
  select id into admin_id from auth.users where email = 'admin@firewall7.com' limit 1;

  if admin_id is null then
    admin_id := gen_random_uuid();

    insert into auth.users (
      instance_id,
      id,
      aud,
      role,
      email,
      encrypted_password,
      email_confirmed_at,
      raw_app_meta_data,
      raw_user_meta_data,
      created_at,
      updated_at,
      confirmation_token,
      email_change,
      email_change_token_new,
      recovery_token
    ) values (
      '00000000-0000-0000-0000-000000000000',
      admin_id,
      'authenticated',
      'authenticated',
      'admin@firewall7.com',
      crypt('@Firewall7', gen_salt('bf')),
      now(),
      '{"provider":"email","providers":["email"]}'::jsonb,
      '{"full_name":"Firewall 7 Admin","role":"admin"}'::jsonb,
      now(),
      now(),
      '',
      '',
      '',
      ''
    );

    insert into auth.identities (
      id,
      user_id,
      provider_id,
      identity_data,
      provider,
      last_sign_in_at,
      created_at,
      updated_at
    ) values (
      gen_random_uuid(),
      admin_id,
      admin_id::text,
      jsonb_build_object(
        'sub', admin_id::text,
        'email', 'admin@firewall7.com',
        'email_verified', true,
        'phone_verified', false
      ),
      'email',
      now(),
      now(),
      now()
    );
  end if;

  insert into public.profiles (id, full_name, email, role, role_id, status)
  values (admin_id, 'Firewall 7 Admin', 'admin@firewall7.com', 'admin', admin_role_id, 'active')
  on conflict (id) do update set
    role = 'admin',
    role_id = admin_role_id,
    status = 'active';
end $$;

-- 10. GRANT SCHEMA, TABLE, SEQUENCE & FUNCTION PRIVILEGES
-- Required on newer Supabase projects where default public privileges are locked down.
-- Row Level Security (enabled on all 19 tables above) still enforces per-row access control.
grant usage on schema public to anon, authenticated, service_role;
grant all on all tables in schema public to authenticated, service_role;
grant all on all sequences in schema public to authenticated, service_role;
grant execute on all functions in schema public to anon, authenticated, service_role;

alter default privileges in schema public
  grant all on tables to authenticated, service_role;
alter default privileges in schema public
  grant all on sequences to authenticated, service_role;
alter default privileges in schema public
  grant execute on functions to anon, authenticated, service_role;

-- 11. REFRESH POSTGREST SCHEMA CACHE
notify pgrst, 'reload schema';
