
ALTER TABLE public.patients
  ADD COLUMN IF NOT EXISTS is_deleted boolean NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS updated_at timestamp with time zone NOT NULL DEFAULT now();

CREATE OR REPLACE FUNCTION public.update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SET search_path = public;

DROP TRIGGER IF EXISTS update_patients_updated_at ON public.patients;
CREATE TRIGGER update_patients_updated_at
BEFORE UPDATE ON public.patients
FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

-- Allow hospital admins to also update (edit) patients
DROP POLICY IF EXISTS "Hospital admins can update patients" ON public.patients;
CREATE POLICY "Hospital admins can update patients"
ON public.patients FOR UPDATE
USING (has_role(auth.uid(), 'hospital_admin'::app_role) AND is_caller_approved());
