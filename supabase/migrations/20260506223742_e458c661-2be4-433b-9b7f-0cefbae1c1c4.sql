
ALTER TABLE public.medical_records ADD COLUMN IF NOT EXISTS is_deleted boolean NOT NULL DEFAULT false;
ALTER TABLE public.medical_records ADD COLUMN IF NOT EXISTS updated_at timestamptz NOT NULL DEFAULT now();

DROP TRIGGER IF EXISTS update_medical_records_updated_at ON public.medical_records;
CREATE TRIGGER update_medical_records_updated_at
BEFORE UPDATE ON public.medical_records
FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

DROP POLICY IF EXISTS "Doctors or hospital admins update records" ON public.medical_records;
CREATE POLICY "Doctors or hospital admins update records"
ON public.medical_records
FOR UPDATE
USING (
  is_caller_approved() AND (
    (has_role(auth.uid(), 'doctor'::app_role) AND hospital_id = current_hospital_id())
    OR (has_role(auth.uid(), 'hospital_admin'::app_role) AND hospital_id = current_hospital_id())
    OR has_role(auth.uid(), 'super_admin'::app_role)
  )
);
