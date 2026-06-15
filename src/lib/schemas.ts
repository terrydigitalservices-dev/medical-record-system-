import { z } from "zod";

export const loginSchema = z.object({
  email: z.string().trim().email().max(255),
  password: z.string().min(1).max(200),
});

export const hospitalRegistrationSchema = z.object({
  hospital_name: z.string().trim().min(1).max(200),
  location: z.string().trim().min(1).max(300),
  contact_phone: z.string().trim().min(3).max(50),
  email: z.string().trim().email().max(255),
  license_number: z.string().trim().min(1).max(100),
  issuing_authority: z.string().trim().min(1).max(200),
  license_expiry: z.string().refine((v) => {
    const d = new Date(v);
    return !isNaN(d.getTime()) && d.getTime() > Date.now();
  }, "License expiry must be a future date"),
  document_path: z.string().nullable().optional(),
  admin_full_name: z.string().trim().min(1).max(200),
  admin_email: z.string().trim().email().max(255),
  admin_password: z.string().min(8).max(200),
});

export const createHospitalAdminSchema = z.object({
  full_name: z.string().trim().min(1).max(200),
  email: z.string().trim().email().max(255),
  password: z.string().min(8).max(200),
  hospital_id: z.string().uuid(),
});

export const createDoctorSchema = z.object({
  full_name: z.string().trim().min(1).max(200),
  email: z.string().trim().email().max(255),
  password: z.string().min(8).max(200),
});

export const createHospitalUserSchema = z.object({
  full_name: z.string().trim().min(1).max(200),
  email: z.string().trim().email().max(255),
  password: z.string().min(8).max(200),
  role: z.enum(["doctor", "lab_technician"]),
});

export const consultationSchema = z.object({
  patient_id: z.string().uuid().nullable().optional(),
  new_patient: z
    .object({
      full_name: z.string().trim().min(1).max(200),
      date_of_birth: z.string().nullable().optional(),
      gender: z.enum(["male", "female", "other"]).nullable().optional(),
      phone: z.string().trim().min(3).max(50),
      address: z.string().trim().max(500).nullable().optional(),
    })
    .nullable()
    .optional(),
  symptoms: z.string().max(2000).nullable().optional(),
  provisional_diagnosis: z.string().max(2000).nullable().optional(),
  consultation_notes: z.string().max(2000).nullable().optional(),
  tests: z.array(z.string().trim().min(1).max(200)).min(1).max(30),
});

export const updateLabTestSchema = z.object({
  id: z.string().uuid(),
  status: z.enum(["pending", "in_progress", "completed"]),
  result_notes: z.string().max(4000).nullable().optional(),
  result_file_url: z.string().max(2000).nullable().optional(),
});

export const finalizeConsultationSchema = z.object({
  consultation_id: z.string().uuid(),
  visit_date: z.string().min(1),
  diagnosis: z.string().trim().min(1).max(2000),
  treatment: z.string().max(2000).nullable().optional(),
  prescription: z.string().max(2000).nullable().optional(),
  allergies: z.string().max(1000).nullable().optional(),
  final_notes: z.string().max(2000).nullable().optional(),
});

export const patientSchema = z.object({
  full_name: z.string().trim().min(1).max(200),
  date_of_birth: z.string().nullable().optional(),
  gender: z.enum(["male", "female", "other"]).nullable().optional(),
  phone: z.string().trim().min(3).max(50),
  address: z.string().trim().max(500).nullable().optional(),
});

export const medicalRecordSchema = z.object({
  patient_id: z.string().uuid(),
  visit_date: z.string().min(1),
  symptoms: z.string().max(2000).nullable().optional(),
  diagnosis: z.string().trim().min(1).max(2000),
  treatment: z.string().max(2000).nullable().optional(),
  allergies: z.string().max(1000).nullable().optional(),
});
