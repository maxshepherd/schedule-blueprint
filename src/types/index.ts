import type { SupabaseClient } from '@supabase/supabase-js';

/**
 * Database schema types
 */
export interface Database {
  public: {
    Tables: {
      activities: {
        Row: Activity;
        Insert: Omit<Activity, 'id' | 'created_at'>;
        Update: Partial<Omit<Activity, 'id' | 'created_at'>>;
      };
      activity_slots: {
        Row: ActivitySlot;
        Insert: Omit<ActivitySlot, 'id' | 'created_at'>;
        Update: Partial<Omit<ActivitySlot, 'id' | 'created_at'>>;
      };
    };
  };
}

/**
 * Activity represents a reusable activity template
 */
export interface Activity {
  id: string;
  user_id: string;
  description: string;
  color: string;
  created_at: string;
}

/**
 * ActivitySlot represents a scheduled instance of an activity
 */
export interface ActivitySlot {
  id: string;
  activity_id: string;
  user_id: string;
  day_of_week: DayOfWeek;
  start_time: string; // HH:MM format
  end_time: string; // HH:MM format
  created_at: string;
}

/**
 * Days of the week
 */
export type DayOfWeek = 'monday' | 'tuesday' | 'wednesday' | 'thursday' | 'friday' | 'saturday' | 'sunday';

/**
 * Combined slot with activity details for display
 */
export interface SlotWithActivity extends ActivitySlot {
  activity: Activity;
}

/**
 * User context from JWT claims
 */
export interface User {
  sub: string;
  email?: string;
  user_metadata?: {
    avatar_url?: string;
    full_name?: string;
  };
}

/**
 * Typed Supabase client
 */
export type TypedSupabaseClient = SupabaseClient<Database>;
