
-- Enums
CREATE TYPE public.app_role AS ENUM ('super_admin', 'hospital_admin', 'doctor');
CREATE TYPE public.hospital_status AS ENUM ('pending', 'approved', 'rejected');
CREATE TYPE public.language_pref AS ENUM ('en', 'fr');

-- Hospitals
CREATE TABLE public.hospitals (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  location TEXT NOT NULL,
  contact_phone TEXT NOT NULL,
  email TEXT NOT NULL,
  license_number TEXT NOT NULL UNIQUE,
  issuing_authority TEXT NOT NULL,
  license_expiry DATE NOT NULL,
  document_path TEXT,
  status public.hospital_status NOT NULL DEFAULT 'pending',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
ALTER TABLE public.hospitals ENABLE ROW LEVEL SECURITY;

-- Profiles
CREATE TABLE public.profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  full_name TEXT NOT NULL DEFAULT '',
  email TEXT NOT NULL,
  hospital_id UUID REFERENCES public.hospitals(id) ON DELETE SET NULL,
  is_active BOOLEAN NOT NULL DEFAULT false,
  language_preference public.language_pref NOT NULL DEFAULT 'en',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;

-- User roles
CREATE TABLE public.user_roles (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  role public.app_role NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE(user_id, role)
);
ALTER TABLE public.user_roles ENABLE ROW LEVEL SECURITY;

-- Patients (global)
CREATE TABLE public.patients (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  full_name TEXT NOT NULL,
  date_of_birth DATE,
  gender TEXT,
  phone TEXT NOT NULL UNIQUE,
  address TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
ALTER TABLE public.patients ENABLE ROW LEVEL SECURITY;

-- Medical records
CREATE TABLE public.medical_records (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  patient_id UUID NOT NULL REFERENCES public.patients(id) ON DELETE CASCADE,
  hospital_id UUID NOT NULL REFERENCES public.hospitals(id) ON DELETE RESTRICT,
  doctor_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE RESTRICT,
  visit_date DATE NOT NULL,
  symptoms TEXT,
  diagnosis TEXT NOT NULL,
  treatment TEXT,
  allergies TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
ALTER TABLE public.medical_records ENABLE ROW LEVEL SECURITY;

CREATE INDEX idx_records_patient ON public.medical_records(patient_id);
CREATE INDEX idx_records_hospital ON public.medical_records(hospital_id);
CREATE INDEX idx_records_doctor ON public.medical_records(doctor_id);

-- Helper: has_role (security definer to avoid RLS recursion)
CREATE OR REPLACE FUNCTION public.has_role(_user_id UUID, _role public.app_role)
RETURNS BOOLEAN
LANGUAGE SQL
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.user_roles
    WHERE user_id = _user_id AND role = _role
  )
$$;

-- Helper: current_hospital_id from caller's profile
CREATE OR REPLACE FUNCTION public.current_hospital_id()
RETURNS UUID
LANGUAGE SQL
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT hospital_id FROM public.profiles WHERE id = auth.uid()
$$;

-- Helper: caller is approved (active + (super_admin OR hospital approved))
CREATE OR REPLACE FUNCTION public.is_caller_approved()
RETURNS BOOLEAN
LANGUAGE SQL
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.profiles p
    WHERE p.id = auth.uid()
      AND p.is_active = true
      AND (
        public.has_role(p.id, 'super_admin')
        OR EXISTS (
          SELECT 1 FROM public.hospitals h
          WHERE h.id = p.hospital_id AND h.status = 'approved'
        )
      )
  )
$$;

-- Auto-create profile when a new auth user is created
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  INSERT INTO public.profiles (id, email, full_name)
  VALUES (
    NEW.id,
    NEW.email,
    COALESCE(NEW.raw_user_meta_data->>'full_name', '')
  )
  ON CONFLICT (id) DO NOTHING;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- ============== RLS POLICIES ==============

-- HOSPITALS
CREATE POLICY "Anyone can submit hospital registration"
  ON public.hospitals FOR INSERT
  WITH CHECK (true);

CREATE POLICY "Super admin reads all hospitals"
  ON public.hospitals FOR SELECT
  USING (public.has_role(auth.uid(), 'super_admin'));

CREATE POLICY "Members read own hospital"
  ON public.hospitals FOR SELECT
  USING (id = public.current_hospital_id());

CREATE POLICY "Approved authenticated users can read approved hospitals"
  ON public.hospitals FOR SELECT
  USING (status = 'approved' AND auth.uid() IS NOT NULL);

CREATE POLICY "Super admin updates hospitals"
  ON public.hospitals FOR UPDATE
  USING (public.has_role(auth.uid(), 'super_admin'));

-- PROFILES
CREATE POLICY "Users read own profile"
  ON public.profiles FOR SELECT
  USING (id = auth.uid());

CREATE POLICY "Super admin reads all profiles"
  ON public.profiles FOR SELECT
  USING (public.has_role(auth.uid(), 'super_admin'));

CREATE POLICY "Hospital admin reads same-hospital profiles"
  ON public.profiles FOR SELECT
  USING (
    public.has_role(auth.uid(), 'hospital_admin')
    AND hospital_id = public.current_hospital_id()
  );

CREATE POLICY "Approved users can read profile basic info for joins"
  ON public.profiles FOR SELECT
  USING (auth.uid() IS NOT NULL AND public.is_caller_approved());

CREATE POLICY "Users update own profile"
  ON public.profiles FOR UPDATE
  USING (id = auth.uid());

CREATE POLICY "Super admin updates any profile"
  ON public.profiles FOR UPDATE
  USING (public.has_role(auth.uid(), 'super_admin'));

CREATE POLICY "Hospital admin updates same-hospital profiles"
  ON public.profiles FOR UPDATE
  USING (
    public.has_role(auth.uid(), 'hospital_admin')
    AND hospital_id = public.current_hospital_id()
  );

-- USER_ROLES
CREATE POLICY "Users read own roles"
  ON public.user_roles FOR SELECT
  USING (user_id = auth.uid());

CREATE POLICY "Super admin reads all roles"
  ON public.user_roles FOR SELECT
  USING (public.has_role(auth.uid(), 'super_admin'));

CREATE POLICY "Hospital admin reads roles in their hospital"
  ON public.user_roles FOR SELECT
  USING (
    public.has_role(auth.uid(), 'hospital_admin')
    AND EXISTS (
      SELECT 1 FROM public.profiles p
      WHERE p.id = user_roles.user_id
        AND p.hospital_id = public.current_hospital_id()
    )
  );

-- PATIENTS
CREATE POLICY "Approved users can read patients"
  ON public.patients FOR SELECT
  USING (public.is_caller_approved());

CREATE POLICY "Doctors can create patients"
  ON public.patients FOR INSERT
  WITH CHECK (
    public.has_role(auth.uid(), 'doctor')
    AND public.is_caller_approved()
  );

CREATE POLICY "Doctors can update patients"
  ON public.patients FOR UPDATE
  USING (
    public.has_role(auth.uid(), 'doctor')
    AND public.is_caller_approved()
  );

-- MEDICAL_RECORDS
CREATE POLICY "Approved users read all medical records"
  ON public.medical_records FOR SELECT
  USING (public.is_caller_approved());

CREATE POLICY "Doctors create records for their hospital"
  ON public.medical_records FOR INSERT
  WITH CHECK (
    public.has_role(auth.uid(), 'doctor')
    AND public.is_caller_approved()
    AND doctor_id = auth.uid()
    AND hospital_id = public.current_hospital_id()
  );

-- ============== STORAGE ==============
INSERT INTO storage.buckets (id, name, public)
VALUES ('hospital-documents', 'hospital-documents', false)
ON CONFLICT (id) DO NOTHING;

CREATE POLICY "Anyone can upload hospital documents"
  ON storage.objects FOR INSERT
  WITH CHECK (bucket_id = 'hospital-documents');

CREATE POLICY "Super admin can read hospital documents"
  ON storage.objects FOR SELECT
  USING (
    bucket_id = 'hospital-documents'
    AND public.has_role(auth.uid(), 'super_admin')
  );
