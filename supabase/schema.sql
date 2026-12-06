-- My Safety Pro - Supabase Database Schema
create extension if not exists "pgcrypto";

create table if not exists public.safety_records (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  reference_code text not null,
  zone_name text not null,
  hazard_title text not null,
  severity text not null check (severity in ('Low', 'Medium', 'High', 'Critical')),
  status text not null default 'Open' check (status in ('Open', 'In Progress', 'Closed')),
  corrective_action text not null default '',
  pi_auth_ref text
);

create table if not exists public.clinic_emergency_logs (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  case_code text not null,
  incident_type text not null check (incident_type in ('First Aid', 'Emergency Drill', 'Medical Check', 'Supply Stock')),
  location_zone text not null,
  summary text not null,
  first_aid_given text not null default '',
  status text not null default 'Resolved' check (status in ('Resolved', 'Follow-up', 'Escalated')),
  pi_auth_ref text
);

alter table public.safety_records enable row level security;
alter table public.clinic_emergency_logs enable row level security;

create policy "Allow read access to safety_records"
  on public.safety_records for select using (true);

create policy "Allow insert access to safety_records"
  on public.safety_records for insert with check (true);

create policy "Allow update access to safety_records"
  on public.safety_records for update using (true);

create policy "Allow delete access to safety_records"
  on public.safety_records for delete using (true);

create policy "Allow read access to clinic_emergency_logs"
  on public.clinic_emergency_logs for select using (true);

create policy "Allow insert access to clinic_emergency_logs"
  on public.clinic_emergency_logs for insert with check (true);

create policy "Allow update access to clinic_emergency_logs"
  on public.clinic_emergency_logs for update using (true);

create policy "Allow delete access to clinic_emergency_logs"
  on public.clinic_emergency_logs for delete using (true);
