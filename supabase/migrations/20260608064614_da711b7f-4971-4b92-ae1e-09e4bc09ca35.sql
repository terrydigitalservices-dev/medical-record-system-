
-- 1. Patients: scope reads to own hospital
DROP POLICY IF EXISTS "Approved users can read patients" ON public.patients;
CREATE POLICY "Approved users read patients in own hospital"
ON public.patients FOR SELECT
USING (
  is_caller_approved() AND (
    has_role(auth.uid(), 'super_admin'::app_role)
    OR (hospital_id = current_hospital_id())
  )
);

-- 2. Medical records: scope reads to own hospital
DROP POLICY IF EXISTS "Approved users read all medical records" ON public.medical_records;
CREATE POLICY "Approved users read medical records in own hospital"
ON public.medical_records FOR SELECT
USING (
  is_caller_approved() AND (
    has_role(auth.uid(), 'super_admin'::app_role)
    OR (hospital_id = current_hospital_id())
  )
);

-- 3. Hospital registration INSERT: restrict to pending status (avoid USING(true) lint)
DROP POLICY IF EXISTS "Anyone can submit hospital registration" ON public.hospitals;
CREATE POLICY "Anyone can submit hospital registration"
ON public.hospitals FOR INSERT
WITH CHECK (status = 'pending'::hospital_status);

-- 4. user_roles: explicit INSERT/DELETE policies
CREATE POLICY "Super admin manages all roles - insert"
ON public.user_roles FOR INSERT
WITH CHECK (has_role(auth.uid(), 'super_admin'::app_role));

CREATE POLICY "Super admin manages all roles - delete"
ON public.user_roles FOR DELETE
USING (has_role(auth.uid(), 'super_admin'::app_role));

CREATE POLICY "Hospital admin assigns non-admin roles in own hospital"
ON public.user_roles FOR INSERT
WITH CHECK (
  has_role(auth.uid(), 'hospital_admin'::app_role)
  AND role IN ('doctor'::app_role, 'lab_technician'::app_role)
  AND EXISTS (
    SELECT 1 FROM public.profiles p
    WHERE p.id = user_roles.user_id
      AND p.hospital_id = current_hospital_id()
  )
);

CREATE POLICY "Hospital admin removes non-admin roles in own hospital"
ON public.user_roles FOR DELETE
USING (
  has_role(auth.uid(), 'hospital_admin'::app_role)
  AND role IN ('doctor'::app_role, 'lab_technician'::app_role)
  AND EXISTS (
    SELECT 1 FROM public.profiles p
    WHERE p.id = user_roles.user_id
      AND p.hospital_id = current_hospital_id()
  )
);

-- 5. Storage: hospital-documents upload requires auth and self-scoped folder
DROP POLICY IF EXISTS "Anyone can upload hospital documents" ON storage.objects;
CREATE POLICY "Authenticated users upload own hospital documents"
ON storage.objects FOR INSERT
WITH CHECK (
  bucket_id = 'hospital-documents'
  AND auth.uid() IS NOT NULL
  AND (storage.foldername(name))[1] = auth.uid()::text
);

-- 6. Storage: explicit DELETE policies
CREATE POLICY "Super admin deletes hospital documents"
ON storage.objects FOR DELETE
USING (
  bucket_id = 'hospital-documents'
  AND has_role(auth.uid(), 'super_admin'::app_role)
);

CREATE POLICY "Lab results: delete in own hospital"
ON storage.objects FOR DELETE
USING (
  bucket_id = 'lab-results'
  AND is_caller_approved()
  AND (storage.foldername(name))[1] = (current_hospital_id())::text
  AND (
    has_role(auth.uid(), 'super_admin'::app_role)
    OR has_role(auth.uid(), 'hospital_admin'::app_role)
    OR has_role(auth.uid(), 'lab_technician'::app_role)
  )
);

-- 7. Revoke direct EXECUTE on SECURITY DEFINER helpers; RLS evaluation still works (definer rights)
REVOKE EXECUTE ON FUNCTION public.has_role(uuid, app_role) FROM PUBLIC, anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.is_caller_approved() FROM PUBLIC, anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.current_hospital_id() FROM PUBLIC, anon, authenticated;
