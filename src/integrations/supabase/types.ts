export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export type Database = {
  // Allows to automatically instantiate createClient with right options
  // instead of createClient<Database, { PostgrestVersion: 'XX' }>(URL, KEY)
  __InternalSupabase: {
    PostgrestVersion: "14.5"
  }
  public: {
    Tables: {
      consultations: {
        Row: {
          consultation_notes: string | null
          created_at: string
          doctor_id: string
          final_record_id: string | null
          hospital_id: string
          id: string
          patient_id: string
          provisional_diagnosis: string | null
          status: Database["public"]["Enums"]["consultation_status"]
          symptoms: string | null
          updated_at: string
        }
        Insert: {
          consultation_notes?: string | null
          created_at?: string
          doctor_id: string
          final_record_id?: string | null
          hospital_id: string
          id?: string
          patient_id: string
          provisional_diagnosis?: string | null
          status?: Database["public"]["Enums"]["consultation_status"]
          symptoms?: string | null
          updated_at?: string
        }
        Update: {
          consultation_notes?: string | null
          created_at?: string
          doctor_id?: string
          final_record_id?: string | null
          hospital_id?: string
          id?: string
          patient_id?: string
          provisional_diagnosis?: string | null
          status?: Database["public"]["Enums"]["consultation_status"]
          symptoms?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "consultations_doctor_id_fkey"
            columns: ["doctor_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "consultations_final_record_id_fkey"
            columns: ["final_record_id"]
            isOneToOne: false
            referencedRelation: "medical_records"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "consultations_hospital_id_fkey"
            columns: ["hospital_id"]
            isOneToOne: false
            referencedRelation: "hospitals"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "consultations_patient_id_fkey"
            columns: ["patient_id"]
            isOneToOne: false
            referencedRelation: "patients"
            referencedColumns: ["id"]
          },
        ]
      }
      hospitals: {
        Row: {
          contact_phone: string
          created_at: string
          document_path: string | null
          email: string
          id: string
          issuing_authority: string
          license_expiry: string
          license_number: string
          location: string
          name: string
          status: Database["public"]["Enums"]["hospital_status"]
        }
        Insert: {
          contact_phone: string
          created_at?: string
          document_path?: string | null
          email: string
          id?: string
          issuing_authority: string
          license_expiry: string
          license_number: string
          location: string
          name: string
          status?: Database["public"]["Enums"]["hospital_status"]
        }
        Update: {
          contact_phone?: string
          created_at?: string
          document_path?: string | null
          email?: string
          id?: string
          issuing_authority?: string
          license_expiry?: string
          license_number?: string
          location?: string
          name?: string
          status?: Database["public"]["Enums"]["hospital_status"]
        }
        Relationships: []
      }
      lab_tests: {
        Row: {
          completed_at: string | null
          completed_by: string | null
          consultation_id: string
          created_at: string
          doctor_id: string
          hospital_id: string
          id: string
          patient_id: string
          requested_at: string
          result_file_url: string | null
          result_notes: string | null
          status: Database["public"]["Enums"]["lab_test_status"]
          test_name: string
          updated_at: string
        }
        Insert: {
          completed_at?: string | null
          completed_by?: string | null
          consultation_id: string
          created_at?: string
          doctor_id: string
          hospital_id: string
          id?: string
          patient_id: string
          requested_at?: string
          result_file_url?: string | null
          result_notes?: string | null
          status?: Database["public"]["Enums"]["lab_test_status"]
          test_name: string
          updated_at?: string
        }
        Update: {
          completed_at?: string | null
          completed_by?: string | null
          consultation_id?: string
          created_at?: string
          doctor_id?: string
          hospital_id?: string
          id?: string
          patient_id?: string
          requested_at?: string
          result_file_url?: string | null
          result_notes?: string | null
          status?: Database["public"]["Enums"]["lab_test_status"]
          test_name?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "lab_tests_completed_by_fkey"
            columns: ["completed_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "lab_tests_consultation_id_fkey"
            columns: ["consultation_id"]
            isOneToOne: false
            referencedRelation: "consultations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "lab_tests_doctor_id_fkey"
            columns: ["doctor_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "lab_tests_hospital_id_fkey"
            columns: ["hospital_id"]
            isOneToOne: false
            referencedRelation: "hospitals"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "lab_tests_patient_id_fkey"
            columns: ["patient_id"]
            isOneToOne: false
            referencedRelation: "patients"
            referencedColumns: ["id"]
          },
        ]
      }
      medical_records: {
        Row: {
          allergies: string | null
          consultation_id: string | null
          created_at: string
          diagnosis: string
          doctor_id: string
          hospital_id: string
          id: string
          is_deleted: boolean
          patient_id: string
          symptoms: string | null
          treatment: string | null
          updated_at: string
          visit_date: string
        }
        Insert: {
          allergies?: string | null
          consultation_id?: string | null
          created_at?: string
          diagnosis: string
          doctor_id: string
          hospital_id: string
          id?: string
          is_deleted?: boolean
          patient_id: string
          symptoms?: string | null
          treatment?: string | null
          updated_at?: string
          visit_date: string
        }
        Update: {
          allergies?: string | null
          consultation_id?: string | null
          created_at?: string
          diagnosis?: string
          doctor_id?: string
          hospital_id?: string
          id?: string
          is_deleted?: boolean
          patient_id?: string
          symptoms?: string | null
          treatment?: string | null
          updated_at?: string
          visit_date?: string
        }
        Relationships: [
          {
            foreignKeyName: "medical_records_consultation_id_fkey"
            columns: ["consultation_id"]
            isOneToOne: false
            referencedRelation: "consultations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "medical_records_hospital_id_fkey"
            columns: ["hospital_id"]
            isOneToOne: false
            referencedRelation: "hospitals"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "medical_records_patient_id_fkey"
            columns: ["patient_id"]
            isOneToOne: false
            referencedRelation: "patients"
            referencedColumns: ["id"]
          },
        ]
      }
      patients: {
        Row: {
          address: string | null
          created_at: string
          date_of_birth: string | null
          full_name: string
          gender: string | null
          hospital_id: string | null
          id: string
          is_deleted: boolean
          phone: string
          updated_at: string
        }
        Insert: {
          address?: string | null
          created_at?: string
          date_of_birth?: string | null
          full_name: string
          gender?: string | null
          hospital_id?: string | null
          id?: string
          is_deleted?: boolean
          phone: string
          updated_at?: string
        }
        Update: {
          address?: string | null
          created_at?: string
          date_of_birth?: string | null
          full_name?: string
          gender?: string | null
          hospital_id?: string | null
          id?: string
          is_deleted?: boolean
          phone?: string
          updated_at?: string
        }
        Relationships: []
      }
      profiles: {
        Row: {
          created_at: string
          email: string
          full_name: string
          hospital_id: string | null
          id: string
          is_active: boolean
          language_preference: Database["public"]["Enums"]["language_pref"]
          phone: string | null
        }
        Insert: {
          created_at?: string
          email: string
          full_name?: string
          hospital_id?: string | null
          id: string
          is_active?: boolean
          language_preference?: Database["public"]["Enums"]["language_pref"]
          phone?: string | null
        }
        Update: {
          created_at?: string
          email?: string
          full_name?: string
          hospital_id?: string | null
          id?: string
          is_active?: boolean
          language_preference?: Database["public"]["Enums"]["language_pref"]
          phone?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "profiles_hospital_id_fkey"
            columns: ["hospital_id"]
            isOneToOne: false
            referencedRelation: "hospitals"
            referencedColumns: ["id"]
          },
        ]
      }
      user_roles: {
        Row: {
          created_at: string
          id: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        Insert: {
          created_at?: string
          id?: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          role?: Database["public"]["Enums"]["app_role"]
          user_id?: string
        }
        Relationships: []
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      current_hospital_id: { Args: never; Returns: string }
      has_role: {
        Args: {
          _role: Database["public"]["Enums"]["app_role"]
          _user_id: string
        }
        Returns: boolean
      }
      is_caller_approved: { Args: never; Returns: boolean }
    }
    Enums: {
      app_role: "super_admin" | "hospital_admin" | "doctor" | "lab_technician"
      consultation_status: "pending_lab" | "lab_completed" | "finalized"
      hospital_status: "pending" | "approved" | "rejected"
      lab_test_status: "pending" | "in_progress" | "completed"
      language_pref: "en" | "fr"
    }
    CompositeTypes: {
      [_ in never]: never
    }
  }
}

type DatabaseWithoutInternals = Omit<Database, "__InternalSupabase">

type DefaultSchema = DatabaseWithoutInternals[Extract<keyof Database, "public">]

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] &
        DefaultSchema["Views"])
    ? (DefaultSchema["Tables"] &
        DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
        Row: infer R
      }
      ? R
      : never
    : never

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Insert: infer I
    }
    ? I
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Insert: infer I
      }
      ? I
      : never
    : never

export type TablesUpdate<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Update: infer U
    }
    ? U
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Update: infer U
      }
      ? U
      : never
    : never

export type Enums<
  DefaultSchemaEnumNameOrOptions extends
    | keyof DefaultSchema["Enums"]
    | { schema: keyof DatabaseWithoutInternals },
  EnumName extends DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never = never,
> = DefaultSchemaEnumNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema["Enums"]
    ? DefaultSchema["Enums"][DefaultSchemaEnumNameOrOptions]
    : never

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    | keyof DefaultSchema["CompositeTypes"]
    | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never = never,
> = PublicCompositeTypeNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
    ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
    : never

export const Constants = {
  public: {
    Enums: {
      app_role: ["super_admin", "hospital_admin", "doctor", "lab_technician"],
      consultation_status: ["pending_lab", "lab_completed", "finalized"],
      hospital_status: ["pending", "approved", "rejected"],
      lab_test_status: ["pending", "in_progress", "completed"],
      language_pref: ["en", "fr"],
    },
  },
} as const
