import { createClient } from '@supabase/supabase-js';
import { cookies } from 'next/headers';
import { isAdmin } from './authUtils';
import { NextRequest, NextResponse } from 'next/server';

// Create a Supabase client for authentication
const createServerClient = () => {
  const cookieStore = cookies();
  
  const supabase = createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL || '',
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || '',
    {
      auth: {
        persistSession: false
      }
    }
  );
  
  return supabase;
};

// Get the current session
export async function getSession() {
  const supabase = createServerClient();
  
  const {
    data: { session },
  } = await supabase.auth.getSession();
  
  return session;
}

// Check if user has required permissions
export async function checkPermission(permission: string): Promise<boolean> {
  const session = await getSession();
  
  if (!session) {
    return false;
  }
  
  // Get user metadata which includes role
  const userRole = session.user?.user_metadata?.role as string | undefined;
  
  // For now, we'll assume admin role has all permissions
  if (isAdmin(userRole)) {
    return true;
  }
  
  // We can expand this to check specific permissions later
  return false;
}

// Validate permission for API routes
export async function validatePermission(
  req: NextRequest,
  permission: string
): Promise<NextResponse | null> {
  const hasPermission = await checkPermission(permission);
  
  if (!hasPermission) {
    return NextResponse.json(
      { error: 'Unauthorized' },
      { status: 403 }
    );
  }
  
  return null;
}

// Export auth utility functions
export const auth = {
  getSession,
  checkPermission,
  validatePermission,
}; 
