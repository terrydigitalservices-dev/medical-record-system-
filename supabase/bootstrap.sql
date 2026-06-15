-- Health Nexus — Schema bootstrap for a fresh Supabase project
-- Run this entire file in the Supabase Dashboard → SQL Editor of your own project.
-- Safe to re-run: uses IF NOT EXISTS / OR REPLACE where possible.

------------------------------------------------------------
-- 1. ENUMS
------------------------------------------------------------
do $$ begin
  create type public.app_role as enum ('super_admin', 'hospital_admin', 'doctor', 'lab_technician');
exception when duplicate_object then null; end $$;

do $$ begin
  create type public.language_pref as enum ('en', 'fr');
exception when duplicate_object then null; end $$;

do $$ begin
  create type public.hospital_status as enum ('pending', 'approved', 'rejected');
exception when duplicate_object then null; end $$;

do $$ begin
  create type public.consultation_status as enum ('pending_lab', 'lab_completed', 'finalized');
exception when duplicate_object then null; end $$;

do $$ begin
  create type public.lab_test_status as enum ('pending', 'in_progress', 'completed');
exception when duplicate_object then null; end $$;

------------------------------------------------------------
-- 2. UTILITY FUNCTION (updated_at)
------------------------------------------------------------
create or replace function public.update_updated_at_column()
returns trigger
language plpgsql
set search_path = public
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

------------------------------------------------------------
-- 3. TABLES
------------------------------------------------------------

-- hospitals (created first; profiles references it)
create table if not exists public.hospitals (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  location text not null,
  contact_phone text not null,
  email text not null,
  license_number text not null unique,
  issuing_authority text not null,
  license_expiry date not null,
  document_path text,
  status public.hospital_status not null default 'pending',
  created_at timestamptz not null default now()
);
grant select, insert, update, delete on public.hospitals to authenticated;
grant select, insert on public.hospitals to anon; -- public hospital registration
grant all on public.hospitals to service_role;
alter table public.hospitals enable row level security;

-- profiles
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text not null default '',
  email text not null,
  hospital_id uuid references public.hospitals(id) on delete set null,
  is_active boolean not null default false,
  language_preference public.language_pref not null default 'en',
  phone text,
  created_at timestamptz not null default now()
);
grant select, insert, update on public.profiles to authenticated;
grant all on public.profiles to service_role;
alter table public.profiles enable row level security;

-- user_roles
create table if not exists public.user_roles (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  role public.app_role not null,
  created_at timestamptz not null default now(),
  unique (user_id, role)
);
grant select on public.user_roles to authenticated;
grant all on public.user_roles to service_role;
alter table public.user_roles enable row level security;

-- patients
create table if not exists public.patients (
  id uuid primary key default gen_random_uuid(),
  full_name text not null,
  date_of_birth date,
  gender text,
  phone text not null unique,
  address text,
  hospital_id uuid references public.hospitals(id) on delete set null,
  is_deleted boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists idx_patients_hospital_id on public.patients(hospital_id);
grant select, insert, update, delete on public.patients to authenticated;
grant all on public.patients to service_role;
alter table public.patients enable row level security;
drop trigger if exists update_patients_updated_at on public.patients;
create trigger update_patients_updated_at before update on public.patients
  for each row execute function public.update_updated_at_column();

-- medical_records (declared before consultations because consultations references it)
create table if not exists public.medical_records (
  id uuid primary key default gen_random_uuid(),
  patient_id uuid not null references public.patients(id) on delete cascade,
  hospital_id uuid not null references public.hospitals(id) on delete restrict,
  doctor_id uuid not null references auth.users(id) on delete restrict,
  visit_date date not null,
  symptoms text,
  diagnosis text not null,
  treatment text,
  allergies text,
  consultation_id uuid,
  is_deleted boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists idx_records_patient on public.medical_records(patient_id);
create index if not exists idx_records_hospital on public.medical_records(hospital_id);
create index if not exists idx_records_doctor on public.medical_records(doctor_id);
create index if not exists idx_medical_records_consultation on public.medical_records(consultation_id);
grant select, insert, update, delete on public.medical_records to authenticated;
grant all on public.medical_records to service_role;
alter table public.medical_records enable row level security;
drop trigger if exists update_medical_records_updated_at on public.medical_records;
create trigger update_medical_records_updated_at before update on public.medical_records
  for each row execute function public.update_updated_at_column();

-- consultations
create table if not exists public.consultations (
  id uuid primary key default gen_random_uuid(),
  patient_id uuid not null references public.patients(id) on delete cascade,
  hospital_id uuid not null references public.hospitals(id) on delete cascade,
  doctor_id uuid not null references public.profiles(id) on delete set null,
  symptoms text,
  provisional_diagnosis text,
  consultation_notes text,
  status public.consultation_status not null default 'pending_lab',
  final_record_id uuid references public.medical_records(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists idx_consultations_patient on public.consultations(patient_id);
create index if not exists idx_consultations_hospital on public.consultations(hospital_id);
create index if not exists idx_consultations_doctor on public.consultations(doctor_id);
create index if not exists idx_consultations_status on public.consultations(status);
grant select, insert, update, delete on public.consultations to authenticated;
grant all on public.consultations to service_role;
alter table public.consultations enable row level security;
drop trigger if exists trg_consultations_updated_at on public.consultations;
create trigger trg_consultations_updated_at before update on public.consultations
  for each row execute function public.update_updated_at_column();

-- finish circular FK from medical_records.consultation_id → consultations.id
do $$ begin
  alter table public.medical_records
    add constraint medical_records_consultation_id_fkey
    foreign key (consultation_id) references public.consultations(id) on delete set null;
exception when duplicate_object then null; end $$;

-- lab_tests
create table if not exists public.lab_tests (
  id uuid primary key default gen_random_uuid(),
  consultation_id uuid not null references public.consultations(id) on delete cascade,
  patient_id uuid not null references public.patients(id) on delete cascade,
  hospital_id uuid not null references public.hospitals(id) on delete cascade,
  doctor_id uuid not null references public.profiles(id) on delete set null,
  test_name text not null,
  status public.lab_test_status not null default 'pending',
  result_notes text,
  result_file_url text,
  requested_at timestamptz not null default now(),
  completed_at timestamptz,
  completed_by uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists idx_lab_tests_consultation on public.lab_tests(consultation_id);
create index if not exists idx_lab_tests_hospital on public.lab_tests(hospital_id);
create index if not exists idx_lab_tests_status on public.lab_tests(status);
grant select, insert, update, delete on public.lab_tests to authenticated;
grant all on public.lab_tests to service_role;
alter table public.lab_tests enable row level security;
drop trigger if exists trg_lab_tests_updated_at on public.lab_tests;
create trigger trg_lab_tests_updated_at before update on public.lab_tests
  for each row execute function public.update_updated_at_column();

------------------------------------------------------------
-- 4. SECURITY-DEFINER HELPER FUNCTIONS
------------------------------------------------------------
create or replace function public.has_role(_user_id uuid, _role public.app_role)
returns boolean
language sql stable security definer set search_path = public
as $$
  select exists (select 1 from public.user_roles where user_id = _user_id and role = _role)
$$;

create or replace function public.current_hospital_id()
returns uuid
language sql stable security definer set search_path = public
as $$
  select hospital_id from public.profiles where id = auth.uid()
$$;

create or replace function public.is_caller_approved()
returns boolean
language sql stable security definer set search_path = public
as $$
  select exists (
    select 1 from public.profiles p
    where p.id = auth.uid()
      and p.is_active = true
      and (
        public.has_role(p.id, 'super_admin')
        or exists (
          select 1 from public.hospitals h
          where h.id = p.hospital_id and h.status = 'approved'
        )
      )
  )
$$;

------------------------------------------------------------
-- 5. NEW-USER TRIGGER (auto-create profile row)
------------------------------------------------------------
create or replace function public.handle_new_user()
returns trigger
language plpgsql security definer set search_path = public
as $$
begin
  insert into public.profiles (id, email, full_name)
  values (
    new.id,
    new.email,
    coalesce(new.raw_user_meta_data->>'full_name', '')
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

------------------------------------------------------------
-- 6. RLS POLICIES
------------------------------------------------------------

-- hospitals
drop policy if exists "Anyone can submit hospital registration" on public.hospitals;
create policy "Anyone can submit hospital registration" on public.hospitals
  for insert with check (status = 'pending');

drop policy if exists "Approved authenticated users can read approved hospitals" on public.hospitals;
create policy "Approved authenticated users can read approved hospitals" on public.hospitals
  for select using (status = 'approved' and auth.uid() is not null);

drop policy if exists "Members read own hospital" on public.hospitals;
create policy "Members read own hospital" on public.hospitals
  for select using (id = public.current_hospital_id());

drop policy if exists "Super admin reads all hospitals" on public.hospitals;
create policy "Super admin reads all hospitals" on public.hospitals
  for select using (public.has_role(auth.uid(), 'super_admin'));

drop policy if exists "Super admin updates hospitals" on public.hospitals;
create policy "Super admin updates hospitals" on public.hospitals
  for update using (public.has_role(auth.uid(), 'super_admin'));

-- profiles
drop policy if exists "Users read own profile" on public.profiles;
create policy "Users read own profile" on public.profiles
  for select using (id = auth.uid());

drop policy if exists "Users update own profile" on public.profiles;
create policy "Users update own profile" on public.profiles
  for update using (id = auth.uid());

drop policy if exists "Super admin reads all profiles" on public.profiles;
create policy "Super admin reads all profiles" on public.profiles
  for select using (public.has_role(auth.uid(), 'super_admin'));

drop policy if exists "Super admin updates any profile" on public.profiles;
create policy "Super admin updates any profile" on public.profiles
  for update using (public.has_role(auth.uid(), 'super_admin'));

drop policy if exists "Hospital admin reads same-hospital profiles" on public.profiles;
create policy "Hospital admin reads same-hospital profiles" on public.profiles
  for select using (public.has_role(auth.uid(), 'hospital_admin') and hospital_id = public.current_hospital_id());

drop policy if exists "Hospital admin updates same-hospital profiles" on public.profiles;
create policy "Hospital admin updates same-hospital profiles" on public.profiles
  for update using (public.has_role(auth.uid(), 'hospital_admin') and hospital_id = public.current_hospital_id());

drop policy if exists "Approved users can read profile basic info for joins" on public.profiles;
create policy "Approved users can read profile basic info for joins" on public.profiles
  for select using (auth.uid() is not null and public.is_caller_approved());

-- user_roles
drop policy if exists "Users read own roles" on public.user_roles;
create policy "Users read own roles" on public.user_roles
  for select using (user_id = auth.uid());

drop policy if exists "Super admin reads all roles" on public.user_roles;
create policy "Super admin reads all roles" on public.user_roles
  for select using (public.has_role(auth.uid(), 'super_admin'));

drop policy if exists "Super admin manages all roles - insert" on public.user_roles;
create policy "Super admin manages all roles - insert" on public.user_roles
  for insert with check (public.has_role(auth.uid(), 'super_admin'));

drop policy if exists "Super admin manages all roles - delete" on public.user_roles;
create policy "Super admin manages all roles - delete" on public.user_roles
  for delete using (public.has_role(auth.uid(), 'super_admin'));

drop policy if exists "Hospital admin reads roles in their hospital" on public.user_roles;
create policy "Hospital admin reads roles in their hospital" on public.user_roles
  for select using (
    public.has_role(auth.uid(), 'hospital_admin') and exists (
      select 1 from public.profiles p
      where p.id = user_roles.user_id and p.hospital_id = public.current_hospital_id()
    )
  );

drop policy if exists "Hospital admin assigns non-admin roles in own hospital" on public.user_roles;
create policy "Hospital admin assigns non-admin roles in own hospital" on public.user_roles
  for insert with check (
    public.has_role(auth.uid(), 'hospital_admin')
    and role in ('doctor', 'lab_technician')
    and exists (
      select 1 from public.profiles p
      where p.id = user_roles.user_id and p.hospital_id = public.current_hospital_id()
    )
  );

drop policy if exists "Hospital admin removes non-admin roles in own hospital" on public.user_roles;
create policy "Hospital admin removes non-admin roles in own hospital" on public.user_roles
  for delete using (
    public.has_role(auth.uid(), 'hospital_admin')
    and role in ('doctor', 'lab_technician')
    and exists (
      select 1 from public.profiles p
      where p.id = user_roles.user_id and p.hospital_id = public.current_hospital_id()
    )
  );

-- patients
drop policy if exists "Approved users read patients in own hospital" on public.patients;
create policy "Approved users read patients in own hospital" on public.patients
  for select using (public.is_caller_approved() and (public.has_role(auth.uid(), 'super_admin') or hospital_id = public.current_hospital_id()));

drop policy if exists "Doctors can create patients" on public.patients;
create policy "Doctors can create patients" on public.patients
  for insert with check (public.has_role(auth.uid(), 'doctor') and public.is_caller_approved());

drop policy if exists "Doctors can update patients" on public.patients;
create policy "Doctors can update patients" on public.patients
  for update using (public.has_role(auth.uid(), 'doctor') and public.is_caller_approved());

drop policy if exists "Hospital admins can update patients" on public.patients;
create policy "Hospital admins can update patients" on public.patients
  for update using (public.has_role(auth.uid(), 'hospital_admin') and public.is_caller_approved());

-- consultations
drop policy if exists "Approved users read consultations in own hospital" on public.consultations;
create policy "Approved users read consultations in own hospital" on public.consultations
  for select using (public.is_caller_approved() and (public.has_role(auth.uid(), 'super_admin') or hospital_id = public.current_hospital_id()));

drop policy if exists "Doctors create consultations in own hospital" on public.consultations;
create policy "Doctors create consultations in own hospital" on public.consultations
  for insert with check (
    public.has_role(auth.uid(), 'doctor') and public.is_caller_approved()
    and doctor_id = auth.uid() and hospital_id = public.current_hospital_id()
  );

drop policy if exists "Doctor or hospital admin updates consultations" on public.consultations;
create policy "Doctor or hospital admin updates consultations" on public.consultations
  for update using (
    public.is_caller_approved() and (
      public.has_role(auth.uid(), 'super_admin')
      or (public.has_role(auth.uid(), 'doctor') and hospital_id = public.current_hospital_id())
      or (public.has_role(auth.uid(), 'hospital_admin') and hospital_id = public.current_hospital_id())
    )
  );

-- lab_tests
drop policy if exists "Approved users read lab tests in own hospital" on public.lab_tests;
create policy "Approved users read lab tests in own hospital" on public.lab_tests
  for select using (public.is_caller_approved() and (public.has_role(auth.uid(), 'super_admin') or hospital_id = public.current_hospital_id()));

drop policy if exists "Doctors create lab test requests in own hospital" on public.lab_tests;
create policy "Doctors create lab test requests in own hospital" on public.lab_tests
  for insert with check (
    public.has_role(auth.uid(), 'doctor') and public.is_caller_approved()
    and doctor_id = auth.uid() and hospital_id = public.current_hospital_id()
  );

drop policy if exists "Lab tech or doctor updates lab tests in own hospital" on public.lab_tests;
create policy "Lab tech or doctor updates lab tests in own hospital" on public.lab_tests
  for update using (
    public.is_caller_approved() and hospital_id = public.current_hospital_id()
    and (public.has_role(auth.uid(), 'lab_technician') or public.has_role(auth.uid(), 'doctor') or public.has_role(auth.uid(), 'hospital_admin'))
  );

-- medical_records
drop policy if exists "Approved users read medical records in own hospital" on public.medical_records;
create policy "Approved users read medical records in own hospital" on public.medical_records
  for select using (public.is_caller_approved() and (public.has_role(auth.uid(), 'super_admin') or hospital_id = public.current_hospital_id()));

drop policy if exists "Doctors create records for their hospital" on public.medical_records;
create policy "Doctors create records for their hospital" on public.medical_records
  for insert with check (
    public.has_role(auth.uid(), 'doctor') and public.is_caller_approved()
    and doctor_id = auth.uid() and hospital_id = public.current_hospital_id()
  );

drop policy if exists "Doctors or hospital admins update records" on public.medical_records;
create policy "Doctors or hospital admins update records" on public.medical_records
  for update using (
    public.is_caller_approved() and (
      (public.has_role(auth.uid(), 'doctor') and hospital_id = public.current_hospital_id())
      or (public.has_role(auth.uid(), 'hospital_admin') and hospital_id = public.current_hospital_id())
      or public.has_role(auth.uid(), 'super_admin')
    )
  );

------------------------------------------------------------
-- 7. STORAGE BUCKETS + POLICIES
------------------------------------------------------------
insert into storage.buckets (id, name, public) values ('hospital-documents', 'hospital-documents', false)
  on conflict (id) do nothing;
insert into storage.buckets (id, name, public) values ('lab-results', 'lab-results', false)
  on conflict (id) do nothing;

-- hospital-documents policies
drop policy if exists "Authenticated users upload own hospital documents" on storage.objects;
create policy "Authenticated users upload own hospital documents" on storage.objects
  for insert with check (
    bucket_id = 'hospital-documents'
    and auth.uid() is not null
    and (storage.foldername(name))[1] = auth.uid()::text
  );

drop policy if exists "Super admin can read hospital documents" on storage.objects;
create policy "Super admin can read hospital documents" on storage.objects
  for select using (bucket_id = 'hospital-documents' and public.has_role(auth.uid(), 'super_admin'));

drop policy if exists "Super admin deletes hospital documents" on storage.objects;
create policy "Super admin deletes hospital documents" on storage.objects
  for delete using (bucket_id = 'hospital-documents' and public.has_role(auth.uid(), 'super_admin'));

-- lab-results policies
drop policy if exists "Lab results: read in own hospital" on storage.objects;
create policy "Lab results: read in own hospital" on storage.objects
  for select using (
    bucket_id = 'lab-results' and public.is_caller_approved()
    and (public.has_role(auth.uid(), 'super_admin') or (storage.foldername(name))[1] = public.current_hospital_id()::text)
  );

drop policy if exists "Lab results: insert in own hospital" on storage.objects;
create policy "Lab results: insert in own hospital" on storage.objects
  for insert with check (
    bucket_id = 'lab-results' and public.is_caller_approved()
    and (storage.foldername(name))[1] = public.current_hospital_id()::text
    and (public.has_role(auth.uid(), 'lab_technician') or public.has_role(auth.uid(), 'doctor') or public.has_role(auth.uid(), 'hospital_admin'))
  );

drop policy if exists "Lab results: update in own hospital" on storage.objects;
create policy "Lab results: update in own hospital" on storage.objects
  for update using (
    bucket_id = 'lab-results' and public.is_caller_approved()
    and (storage.foldername(name))[1] = public.current_hospital_id()::text
  );

drop policy if exists "Lab results: delete in own hospital" on storage.objects;
create policy "Lab results: delete in own hospital" on storage.objects
  for delete using (
    bucket_id = 'lab-results' and public.is_caller_approved()
    and (storage.foldername(name))[1] = public.current_hospital_id()::text
    and (public.has_role(auth.uid(), 'super_admin') or public.has_role(auth.uid(), 'hospital_admin') or public.has_role(auth.uid(), 'lab_technician'))
  );

------------------------------------------------------------
-- DONE. Next steps:
--   1. Sign up your first user through the app.
--   2. Promote them to super_admin (replace the email):
--        insert into public.user_roles (user_id, role)
--        select id, 'super_admin' from auth.users where email = 'you@example.com';
--        update public.profiles set is_active = true where email = 'you@example.com';
------------------------------------------------------------
