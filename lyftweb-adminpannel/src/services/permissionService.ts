'use server';

import { createClient } from '@supabase/supabase-js';
import { cookies } from 'next/headers';
import { createServerComponentClient } from '@supabase/auth-helpers-nextjs';
import { NextRequest } from 'next/server';

// Create Supabase admin client with service role key for server-side operations
const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!;
const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY!;
const supabase = createClient(supabaseUrl, supabaseServiceKey);

// Type for user role
export type UserRole = 'admin' | 'manager' | 'driver' | 'user';

/**
 * Check if a user has a specific permission
 * @param userId The user ID to check permissions for
 * @param permission The permission to check
 * @returns Promise<boolean> True if user has permission, false otherwise
 */
export async function verifyPermission(userId: string | null, permission: string): Promise<boolean> {
  if (!userId) return false;
  
  try {
    // Check if the user exists and get their role
    const { data: userData, error: userError } = await supabase
      .from('users')
      .select('role')
      .eq('id', userId)
      .single();
    
    if (userError || !userData) {
      console.error('Error fetching user:', userError);
      return false;
    }
    
    const userRole = userData.role;
    
    // Check if the role has the required permission
    const { data: permissionData, error: permissionError } = await supabase
      .from('role_permissions')
      .select('*')
      .eq('role', userRole)
      .eq('permission', permission);
    
    if (permissionError) {
      console.error('Error checking permissions:', permissionError);
      return false;
    }
    
    return permissionData && permissionData.length > 0;
  } catch (error) {
    console.error('Error verifying permission:', error);
    return false;
  }
}

/**
 * Verify if a user has admin permission for a specific action
 * @param userId The ID of the user to check
 * @param permission The permission string to check (e.g., 'marketing.read')
 * @returns boolean indicating if the user has the permission
 */
export async function verifyAdminPermission(userId: string | null, permission: string): Promise<boolean> {
  if (!userId) {
    return false;
  }
  
  try {
    // Get the user's role from the database
    const { data: user, error } = await supabase
      .from('users')
      .select('role')
      .eq('id', userId)
      .single();
    
    if (error || !user) {
      console.error('Error fetching user role:', error);
      return false;
    }
    
    // Check if the user is an admin or super_admin
    if (user.role === 'admin' || user.role === 'super_admin') {
      return true;
    }
    
    // For other roles, check specific permissions in the permissions table
    // This is a more granular approach that could be implemented later
    // const { data: userPermission, error: permissionError } = await supabase
    //   .from('user_permissions')
    //   .select('*')
    //   .eq('user_id', userId)
    //   .eq('permission', permission)
    //   .single();
    
    // return !permissionError && !!userPermission;
    
    // For now, only admins have marketing permissions
    return false;
  } catch (error) {
    console.error('Error verifying admin permission:', error);
    return false;
  }
}

// Check if a user has a specific role
export async function hasRole(userId: string | null, role: UserRole): Promise<boolean> {
  if (!userId) return false;
  
  try {
    const { data: user, error } = await supabase
      .from('users')
      .select('role')
      .eq('id', userId)
      .single();
    
    if (error || !user) {
      console.error('Error fetching user role:', error);
      return false;
    }
    
    return user.role === role;
  } catch (error) {
    console.error('Error checking role:', error);
    return false;
  }
}

/**
 * Check if a request has permission based on user roles
 * @param request The NextRequest object
 * @param allowedRoles Array of roles that are allowed to access this resource
 * @returns Object containing allowed status, user data if available, and error message if applicable
 */
export async function checkPermission(
  request: NextRequest,
  allowedRoles: string[]
): Promise<{
  allowed: boolean;
  user?: any;
  error?: string;
}> {
  try {
    // Get authorization token from header
    const authHeader = request.headers.get('authorization');
    let token;

    if (authHeader && authHeader.startsWith('Bearer ')) {
      token = authHeader.substring(7);
    } else {
      // Alternatively try to get session from cookies
      const cookieStore = cookies();
      const supabase = createServerComponentClient({ cookies: () => cookieStore });
      const { data: { session } } = await supabase.auth.getSession();
      
      if (!session) {
        return { allowed: false, error: 'No authentication token found' };
      }
      
      token = session.access_token;
    }
    
    // Verify the token and get user information
    const adminSupabase = createClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL!,
      process.env.SUPABASE_SERVICE_ROLE_KEY!
    );
    
    const { data: { user }, error: authError } = await adminSupabase.auth.getUser(token);
    
    if (authError || !user) {
      return {
        allowed: false,
        error: authError?.message || 'Invalid authentication token'
      };
    }
    
    // Get user data including role
    const { data: userData, error: userError } = await adminSupabase
      .from('users')
      .select('id, email, role, display_name')
      .eq('id', user.id)
      .single();
    
    if (userError || !userData) {
      return {
        allowed: false,
        error: userError?.message || 'User not found in database'
      };
    }
    
    // Check if user role is in allowed roles
    if (!allowedRoles.includes(userData.role)) {
      return {
        allowed: false,
        user: userData,
        error: 'Insufficient permissions'
      };
    }
    
    return {
      allowed: true,
      user: userData
    };
  } catch (error: any) {
    console.error('Error checking permission:', error);
    return {
      allowed: false,
      error: error.message || 'Error verifying permissions'
    };
  }
} 
