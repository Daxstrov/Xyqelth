/* ==========================================================================
   REPUBLIC OF XYQELTH — types/database.ts
   Hand-written Supabase database types. Regenerate with the Supabase CLI
   (`supabase gen types typescript --project-id <id>`) once live credentials
   exist — the shapes here match supabase/migrations exactly.
   ========================================================================== */

export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[];

/* Constitutional roles — permanent hierarchy of the Republic. The internal
   value 'Founder' is the authorisation rank of the National Convener's
   account; it is never shown in the UI (see lib/permissions). */
export type ConstitutionalRole = 'Founder' | 'Administrator' | 'Citizen';

/* Offices (appointments) — held via leadership_history and ministries.
   The National Convener is not an office: that seat belongs to the citizen
   holding the Founder rank. */
export type Office =
  | 'Chancellor'
  | 'Director of National Strategy'
  | 'Director of AI & Digital Development'
  | 'Director of National Finance'
  | 'Director of National Digital Security';

export type ElectionStatus = 'Upcoming' | 'Active' | 'Completed' | 'Cancelled';

export type AnnouncementType = 'official' | 'election' | 'leadership' | 'ministry' | 'notice';

export interface Database {
  __InternalSupabase: {
    PostgrestVersion: '13.0.4';
  };
  public: {
    Tables: {
      citizens: {
        Row: {
          id: string;
          citizen_number: number;
          auth_user_id: string | null;
          full_name: string;
          username: string;
          email: string | null;
          role: ConstitutionalRole;
          title_badge: string | null;
          avatar_url: string | null;
          x_username: string | null;
          insta_username: string | null;
          bio: string | null;
          is_active: boolean;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          citizen_number?: number;
          auth_user_id?: string | null;
          full_name: string;
          username: string;
          email?: string | null;
          role?: ConstitutionalRole;
          title_badge?: string | null;
          avatar_url?: string | null;
          x_username?: string | null;
          insta_username?: string | null;
          bio?: string | null;
          is_active?: boolean;
          created_at?: string;
          updated_at?: string;
        };
        Update: Partial<Database['public']['Tables']['citizens']['Insert']>;
        Relationships: [];
      };
      elections: {
        Row: {
          id: string;
          title: string;
          position: string;
          status: ElectionStatus;
          starts_at: string;
          ends_at: string;
          winner_id: string | null;
          created_by: string | null;
          created_at: string;
        };
        Insert: {
          id?: string;
          title: string;
          position: string;
          status?: ElectionStatus;
          starts_at: string;
          ends_at: string;
          winner_id?: string | null;
          created_by?: string | null;
          created_at?: string;
        };
        Update: Partial<Database['public']['Tables']['elections']['Insert']>;
        Relationships: [];
      };
      candidates: {
        Row: {
          id: string;
          election_id: string;
          citizen_id: string;
          manifesto: string;
          created_at: string;
        };
        Insert: {
          id?: string;
          election_id: string;
          citizen_id: string;
          manifesto: string;
          created_at?: string;
        };
        Update: Partial<Database['public']['Tables']['candidates']['Insert']>;
        Relationships: [];
      };
      votes: {
        Row: {
          id: string;
          election_id: string;
          citizen_id: string;
          candidate_id: string;
          created_at: string;
        };
        Insert: {
          id?: string;
          election_id: string;
          citizen_id: string;
          candidate_id: string;
          created_at?: string;
        };
        Update: Partial<Database['public']['Tables']['votes']['Insert']>;
        Relationships: [];
      };
      announcements: {
        Row: {
          id: string;
          title: string;
          message: string;
          author_id: string | null;
          author_name: string | null;
          author_role: string | null;
          announcement_type: AnnouncementType;
          is_published: boolean;
          created_at: string;
        };
        Insert: {
          id?: string;
          title: string;
          message: string;
          author_id?: string | null;
          author_name?: string | null;
          author_role?: string | null;
          announcement_type?: AnnouncementType;
          is_published?: boolean;
          created_at?: string;
        };
        Update: Partial<Database['public']['Tables']['announcements']['Insert']>;
        Relationships: [];
      };
      ministries: {
        Row: {
          id: string;
          title: string;
          description: string | null;
          minister_id: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          title: string;
          description?: string | null;
          minister_id?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: Partial<Database['public']['Tables']['ministries']['Insert']>;
        Relationships: [];
      };
      leadership_history: {
        Row: {
          id: string;
          citizen_id: string | null;
          previous_role: string | null;
          new_role: string;
          appointed_by: string | null;
          appointment_type: string;
          started_at: string;
          ended_at: string | null;
        };
        Insert: {
          id?: string;
          citizen_id?: string | null;
          previous_role?: string | null;
          new_role: string;
          appointed_by?: string | null;
          appointment_type?: string;
          started_at?: string;
          ended_at?: string | null;
        };
        Update: Partial<Database['public']['Tables']['leadership_history']['Insert']>;
        Relationships: [];
      };
    };
    Views: Record<string, never>;
    Functions: {
      nominate_self: { Args: { p_election_id: string; p_manifesto: string }; Returns: string };
      cast_vote: { Args: { p_election_id: string; p_candidate_id: string }; Returns: string };
      create_election: {
        Args: { p_title: string; p_position: string; p_starts_at: string; p_ends_at: string };
        Returns: string;
      };
      set_election_status: { Args: { p_election_id: string; p_status: string }; Returns: string };
      appoint_office: { Args: { p_citizen_id: string | null; p_office: string }; Returns: string };
      vacate_office: { Args: { p_office: string }; Returns: string };
      create_ministry: { Args: { p_title: string; p_description: string | null }; Returns: string };
      rename_ministry: { Args: { p_ministry_id: string; p_title: string }; Returns: string };
      assign_minister: { Args: { p_ministry_id: string; p_citizen_id: string | null }; Returns: string };
      remove_ministry: { Args: { p_ministry_id: string }; Returns: string };
      upsert_announcement: {
        Args: {
          p_title: string;
          p_message: string;
          p_type: string;
          p_is_published: boolean;
          p_announcement_id?: string | null;
        };
        Returns: string;
      };
      set_announcement_published: {
        Args: { p_announcement_id: string; p_is_published: boolean };
        Returns: string;
      };
      import_completed_election: {
        Args: {
          p_title: string;
          p_position: string;
          p_ended_at: string | null;
          p_winner_name: string | null;
        };
        Returns: string;
      };
      grant_administrator: { Args: { p_citizen_id: string }; Returns: string };
      revoke_administrator: { Args: { p_citizen_id: string }; Returns: string };
      set_citizen_active: { Args: { p_citizen_id: string; p_is_active: boolean }; Returns: string };
      set_title_badge: { Args: { p_citizen_id: string; p_title_badge: string | null }; Returns: string };
      setup_founder: { Args: { p_citizen_id: string }; Returns: string };
      national_stats: { Args: Record<string, never>; Returns: unknown };
      get_own_citizen: { Args: Record<string, never>; Returns: unknown };
      election_results: { Args: { p_election_id: string }; Returns: unknown };
      is_administrator: { Args: Record<string, never>; Returns: boolean };
      is_founder: { Args: Record<string, never>; Returns: boolean };
      current_citizen_id: { Args: Record<string, never>; Returns: string | null };
    };
  };
}
