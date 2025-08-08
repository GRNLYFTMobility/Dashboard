'use client';

import { createClient as createSupabaseClient } from '@supabase/supabase-js';

// TypeScript interface for our Supabase database schema
export type Database = {
  public: {
    Tables: {
      users: {
        Row: {
          id: string;
          email: string;
          role: string;
          created_at: string;
          updated_at: string;
          full_name?: string;
        };
      };
      drivers: {
        Row: {
          id: string;
          user_id: string;
          status: string;
          service_type: string;
          vehicle_id?: string;
          created_at: string;
          updated_at: string;
        };
      };
      rides: {
        Row: {
          id: string;
          rider_id: string;
          driver_id?: string;
          status: string;
          service_type: string;
          created_at: string;
          updated_at: string;
        };
      };
    };
  };
};

// Create a Supabase client for client components (browser-side)
export const createClient = () => {
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!;
  const supabaseKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!;
  return createSupabaseClient<Database>(supabaseUrl, supabaseKey);
};

// Helper function to check if a user is an admin
export const isAdmin = (userRole?: string) => {
  return userRole === 'admin' || userRole === 'super_admin';
};

// Format display name
export const formatName = (fullName?: string, email?: string) => {
  if (fullName) return fullName;
  if (email) return email.split('@')[0];
  return 'User';
}; 
