
DO $$ BEGIN
  CREATE TYPE public.consultation_status AS ENUM ('pending_lab','lab_completed','finalized');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE TYPE public.lab_test_status AS ENUM ('pending','in_progress','completed');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

CREATE TABLE IF NOT EXISTS public.consultations (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  patient_id uuid NOT NULL,
  hospital_id uuid NOT NULL,
  doctor_id uuid NOT NULL,
  symptoms text,
  provisional_diagnosis text,
  consultation_notes text,
  status public.consultation_status NOT NULL DEFAULT 'pending_lab',
  final_record_id uuid,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_consultations_hospital ON public.consultations(hospital_id);
CREATE INDEX IF NOT EXISTS idx_consultations_doctor ON public.consultations(doctor_id);
CREATE INDEX IF NOT EXISTS idx_consultations_patient ON public.consultations(patient_id);
CREATE INDEX IF NOT EXISTS idx_consultations_status ON public.consultations(status);

DROP TRIGGER IF EXISTS trg_consultations_updated_at ON public.consultations;
CREATE TRIGGER trg_consultations_updated_at
BEFORE UPDATE ON public.consultations
FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

ALTER TABLE public.consultations ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Approved users read consultations in own hospital" ON public.consultations;
CREATE POLICY "Approved users read consultations in own hospital"
  ON public.consultations FOR SELECT
  USING (
    public.is_caller_approved() AND (
      public.has_role(auth.uid(),'super_admin')
      OR hospital_id = public.current_hospital_id()
    )
  );

DROP POLICY IF EXISTS "Doctors create consultations in own hospital" ON public.consultations;
CREATE POLICY "Doctors create consultations in own hospital"
  ON public.consultations FOR INSERT
  WITH CHECK (
    public.has_role(auth.uid(),'doctor')
    AND public.is_caller_approved()
    AND doctor_id = auth.uid()
    AND hospital_id = public.current_hospital_id()
  );

DROP POLICY IF EXISTS "Doctor or hospital admin updates consultations" ON public.consultations;
CREATE POLICY "Doctor or hospital admin updates consultations"
  ON public.consultations FOR UPDATE
  USING (
    public.is_caller_approved() AND (
      public.has_role(auth.uid(),'super_admin')
      OR (public.has_role(auth.uid(),'doctor') AND hospital_id = public.current_hospital_id())
      OR (public.has_role(auth.uid(),'hospital_admin') AND hospital_id = public.current_hospital_id())
    )
  );

CREATE TABLE IF NOT EXISTS public.lab_tests (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  consultation_id uuid NOT NULL REFERENCES public.consultations(id) ON DELETE CASCADE,
  patient_id uuid NOT NULL,
  hospital_id uuid NOT NULL,
  doctor_id uuid NOT NULL,
  test_name text NOT NULL,
  status public.lab_test_status NOT NULL DEFAULT 'pending',
  result_notes text,
  result_file_url text,
  requested_at timestamptz NOT NULL DEFAULT now(),
  completed_at timestamptz,
  completed_by uuid,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_lab_tests_hospital ON public.lab_tests(hospital_id);
CREATE INDEX IF NOT EXISTS idx_lab_tests_consultation ON public.lab_tests(consultation_id);
CREATE INDEX IF NOT EXISTS idx_lab_tests_status ON public.lab_tests(status);

DROP TRIGGER IF EXISTS trg_lab_tests_updated_at ON public.lab_tests;
CREATE TRIGGER trg_lab_tests_updated_at
BEFORE UPDATE ON public.lab_tests
FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

ALTER TABLE public.lab_tests ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Approved users read lab tests in own hospital" ON public.lab_tests;
CREATE POLICY "Approved users read lab tests in own hospital"
  ON public.lab_tests FOR SELECT
  USING (
    public.is_caller_approved() AND (
      public.has_role(auth.uid(),'super_admin')
      OR hospital_id = public.current_hospital_id()
    )
  );

DROP POLICY IF EXISTS "Doctors create lab test requests in own hospital" ON public.lab_tests;
CREATE POLICY "Doctors create lab test requests in own hospital"
  ON public.lab_tests FOR INSERT
  WITH CHECK (
    public.has_role(auth.uid(),'doctor')
    AND public.is_caller_approved()
    AND doctor_id = auth.uid()
    AND hospital_id = public.current_hospital_id()
  );

DROP POLICY IF EXISTS "Lab tech or doctor updates lab tests in own hospital" ON public.lab_tests;
CREATE POLICY "Lab tech or doctor updates lab tests in own hospital"
  ON public.lab_tests FOR UPDATE
  USING (
    public.is_caller_approved()
    AND hospital_id = public.current_hospital_id()
    AND (
      public.has_role(auth.uid(),'lab_technician')
      OR public.has_role(auth.uid(),'doctor')
      OR public.has_role(auth.uid(),'hospital_admin')
    )
  );

ALTER TABLE public.medical_records
  ADD COLUMN IF NOT EXISTS consultation_id uuid;
CREATE INDEX IF NOT EXISTS idx_medical_records_consultation ON public.medical_records(consultation_id);

INSERT INTO storage.buckets (id, name, public)
VALUES ('lab-results','lab-results', false)
ON CONFLICT (id) DO NOTHING;

DROP POLICY IF EXISTS "Lab results: read in own hospital" ON storage.objects;
CREATE POLICY "Lab results: read in own hospital"
  ON storage.objects FOR SELECT
  USING (
    bucket_id = 'lab-results'
    AND public.is_caller_approved()
    AND (
      public.has_role(auth.uid(),'super_admin')
      OR (storage.foldername(name))[1] = public.current_hospital_id()::text
    )
  );

DROP POLICY IF EXISTS "Lab results: insert in own hospital" ON storage.objects;
CREATE POLICY "Lab results: insert in own hospital"
  ON storage.objects FOR INSERT
  WITH CHECK (
    bucket_id = 'lab-results'
    AND public.is_caller_approved()
    AND (storage.foldername(name))[1] = public.current_hospital_id()::text
    AND (
      public.has_role(auth.uid(),'lab_technician')
      OR public.has_role(auth.uid(),'doctor')
      OR public.has_role(auth.uid(),'hospital_admin')
    )
  );

DROP POLICY IF EXISTS "Lab results: update in own hospital" ON storage.objects;
CREATE POLICY "Lab results: update in own hospital"
  ON storage.objects FOR UPDATE
  USING (
    bucket_id = 'lab-results'
    AND public.is_caller_approved()
    AND (storage.foldername(name))[1] = public.current_hospital_id()::text
  );
