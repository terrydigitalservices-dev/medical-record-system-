
ALTER TABLE public.consultations
  ADD CONSTRAINT consultations_patient_id_fkey FOREIGN KEY (patient_id) REFERENCES public.patients(id) ON DELETE CASCADE,
  ADD CONSTRAINT consultations_hospital_id_fkey FOREIGN KEY (hospital_id) REFERENCES public.hospitals(id) ON DELETE CASCADE,
  ADD CONSTRAINT consultations_doctor_id_fkey FOREIGN KEY (doctor_id) REFERENCES public.profiles(id) ON DELETE SET NULL,
  ADD CONSTRAINT consultations_final_record_id_fkey FOREIGN KEY (final_record_id) REFERENCES public.medical_records(id) ON DELETE SET NULL;

ALTER TABLE public.lab_tests
  ADD CONSTRAINT lab_tests_patient_id_fkey FOREIGN KEY (patient_id) REFERENCES public.patients(id) ON DELETE CASCADE,
  ADD CONSTRAINT lab_tests_hospital_id_fkey FOREIGN KEY (hospital_id) REFERENCES public.hospitals(id) ON DELETE CASCADE,
  ADD CONSTRAINT lab_tests_doctor_id_fkey FOREIGN KEY (doctor_id) REFERENCES public.profiles(id) ON DELETE SET NULL,
  ADD CONSTRAINT lab_tests_completed_by_fkey FOREIGN KEY (completed_by) REFERENCES public.profiles(id) ON DELETE SET NULL;

ALTER TABLE public.medical_records
  ADD CONSTRAINT medical_records_consultation_id_fkey FOREIGN KEY (consultation_id) REFERENCES public.consultations(id) ON DELETE SET NULL;
