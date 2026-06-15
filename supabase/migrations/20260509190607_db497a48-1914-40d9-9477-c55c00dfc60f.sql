ALTER TABLE public.patients ADD COLUMN IF NOT EXISTS hospital_id uuid;

UPDATE public.patients p
SET hospital_id = sub.hospital_id
FROM (
  SELECT DISTINCT ON (patient_id) patient_id, hospital_id
  FROM public.medical_records
  ORDER BY patient_id, created_at ASC
) sub
WHERE p.id = sub.patient_id AND p.hospital_id IS NULL;

CREATE INDEX IF NOT EXISTS idx_patients_hospital_id ON public.patients(hospital_id);