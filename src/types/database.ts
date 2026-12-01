export type ActivityType = "study" | "wellness" | "break" | "other";
export type SessionStatus = "not_started" | "in_progress" | "done" | "partial" | "skipped";
export type DoubtStatus = "open" | "in_progress" | "resolved";
export type RevisionPriority = "low" | "medium" | "high";
export type RevisionStatus = "pending" | "in_progress" | "completed";

export interface Database {
  public: {
    Tables: {
      profiles: {
        Row: {
          id: string;
          full_name: string;
          avatar_url: string | null;
          timezone: string;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id: string;
          full_name?: string;
          avatar_url?: string | null;
          timezone?: string;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          full_name?: string;
          avatar_url?: string | null;
          timezone?: string;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
      schedule_slots: {
        Row: {
          id: string;
          user_id: string;
          start_time: string;
          end_time: string;
          activity: string;
          activity_type: ActivityType;
          is_active: boolean;
          sort_order: number;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          user_id: string;
          start_time: string;
          end_time: string;
          activity: string;
          activity_type: ActivityType;
          is_active?: boolean;
          sort_order?: number;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          user_id?: string;
          start_time?: string;
          end_time?: string;
          activity?: string;
          activity_type?: ActivityType;
          is_active?: boolean;
          sort_order?: number;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
      study_sessions: {
        Row: {
          id: string;
          user_id: string;
          session_date: string;
          start_time: string;
          end_time: string;
          subject: string;
          topic: string;
          learning_target: string;
          learning_resources: string;
          planned_minutes: number;
          actual_minutes: number;
          focus_score: number | null;
          status: SessionStatus;
          started_at: string | null;
          ended_at: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          user_id: string;
          session_date: string;
          start_time: string;
          end_time: string;
          subject?: string;
          topic?: string;
          learning_target?: string;
          learning_resources?: string;
          planned_minutes: number;
          actual_minutes?: number;
          focus_score?: number | null;
          status?: SessionStatus;
          started_at?: string | null;
          ended_at?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          user_id?: string;
          session_date?: string;
          start_time?: string;
          end_time?: string;
          subject?: string;
          topic?: string;
          learning_target?: string;
          learning_resources?: string;
          planned_minutes?: number;
          actual_minutes?: number;
          focus_score?: number | null;
          status?: SessionStatus;
          started_at?: string | null;
          ended_at?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
      learning_notes: {
        Row: {
          id: string;
          user_id: string;
          session_id: string | null;
          title: string;
          content: string;
          key_takeaway: string;
          example: string;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          user_id: string;
          session_id?: string | null;
          title: string;
          content?: string;
          key_takeaway?: string;
          example?: string;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          user_id?: string;
          session_id?: string | null;
          title?: string;
          content?: string;
          key_takeaway?: string;
          example?: string;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "learning_notes_session_id_fkey";
            columns: ["session_id"];
            isOneToOne: false;
            referencedRelation: "study_sessions";
            referencedColumns: ["id"];
          },
        ];
      };
      doubts: {
        Row: {
          id: string;
          user_id: string;
          session_id: string | null;
          learning_note_id: string | null;
          question: string;
          explanation: string;
          solution: string;
          status: DoubtStatus;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          user_id: string;
          session_id?: string | null;
          learning_note_id?: string | null;
          question: string;
          explanation?: string;
          solution?: string;
          status?: DoubtStatus;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          user_id?: string;
          session_id?: string | null;
          learning_note_id?: string | null;
          question?: string;
          explanation?: string;
          solution?: string;
          status?: DoubtStatus;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "doubts_session_id_fkey";
            columns: ["session_id"];
            isOneToOne: false;
            referencedRelation: "study_sessions";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "doubts_learning_note_id_fkey";
            columns: ["learning_note_id"];
            isOneToOne: false;
            referencedRelation: "learning_notes";
            referencedColumns: ["id"];
          },
        ];
      };
      revision_tasks: {
        Row: {
          id: string;
          user_id: string;
          learning_note_id: string | null;
          topic: string;
          due_date: string;
          priority: RevisionPriority;
          status: RevisionStatus;
          completed_at: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          user_id: string;
          learning_note_id?: string | null;
          topic: string;
          due_date: string;
          priority?: RevisionPriority;
          status?: RevisionStatus;
          completed_at?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          user_id?: string;
          learning_note_id?: string | null;
          topic?: string;
          due_date?: string;
          priority?: RevisionPriority;
          status?: RevisionStatus;
          completed_at?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "revision_tasks_learning_note_id_fkey";
            columns: ["learning_note_id"];
            isOneToOne: false;
            referencedRelation: "learning_notes";
            referencedColumns: ["id"];
          },
        ];
      };
    };
    Views: Record<string, never>;
    Functions: Record<string, never>;
    Enums: Record<string, never>;
    CompositeTypes: Record<string, never>;
  };
}

export type ProfileRow = Database["public"]["Tables"]["profiles"]["Row"];
export type ScheduleSlotRow = Database["public"]["Tables"]["schedule_slots"]["Row"];
export type StudySessionRow = Database["public"]["Tables"]["study_sessions"]["Row"];
export type LearningNoteRow = Database["public"]["Tables"]["learning_notes"]["Row"];
export type DoubtRow = Database["public"]["Tables"]["doubts"]["Row"];
export type RevisionTaskRow = Database["public"]["Tables"]["revision_tasks"]["Row"];
