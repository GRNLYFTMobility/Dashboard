import { NextRequest, NextResponse } from 'next/server';
import { createServerClient } from '@supabase/ssr';
import { cookies } from 'next/headers';

// Assign a role to a user
export async function POST(request: NextRequest) {
  try {
    const cookieStore = cookies();
    const supabase = createServerClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL!,
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
      {
        cookies: {
          get(name: string) {
            return cookieStore.get(name)?.value;
          },
        },
      }
    );
    
    const { data: { session } } = await supabase.auth.getSession();
    
    if (!session) {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 }
      );
    }
    
    // Check if user is super_admin
    const { data: userData, error: userError } = await supabase
      .from('users')
      .select('role')
      .eq('id', session.user.id)
      .single();
      
    if (userError || !userData) {
      return NextResponse.json(
        { error: 'User not found' },
        { status: 404 }
      );
    }
    
    if (userData.role !== 'super_admin') {
      return NextResponse.json(
        { error: 'Only super admins can assign roles' },
        { status: 403 }
      );
    }
    
    // Parse request body
    const { userId, roleName } = await request.json();
    
    if (!userId || !roleName) {
      return NextResponse.json(
        { error: 'User ID and role name are required' },
        { status: 400 }
      );
    }
    
    // Verify the role exists
    const { data: role, error: roleError } = await supabase
      .from('roles')
      .select('name')
      .eq('name', roleName)
      .single();
      
    if (roleError || !role) {
      return NextResponse.json(
        { error: 'Role not found' },
        { status: 404 }
      );
    }
    
    // Verify the user exists
    const { data: userToUpdate, error: userToUpdateError } = await supabase
      .from('users')
      .select('id, email, role')
      .eq('id', userId)
      .single();
      
    if (userToUpdateError || !userToUpdate) {
      return NextResponse.json(
        { error: 'User to update not found' },
        { status: 404 }
      );
    }
    
    // Don't allow changing the last super_admin role
    if (userToUpdate.role === 'super_admin' && roleName !== 'super_admin') {
      // Check if this is the last super_admin
      const { data: superAdmins, error: countError } = await supabase
        .from('users')
        .select('id')
        .eq('role', 'super_admin');
        
      if (!countError && superAdmins && superAdmins.length <= 1) {
        return NextResponse.json(
          { error: 'Cannot change the role of the last super admin' },
          { status: 403 }
        );
      }
    }
    
    // Update the user's role
    const { data: updatedUser, error: updateError } = await supabase
      .from('users')
      .update({ role: roleName })
      .eq('id', userId)
      .select('id, email, role, full_name')
      .single();
      
    if (updateError) {
      return NextResponse.json(
        { error: updateError.message },
        { status: 500 }
      );
    }
    
    return NextResponse.json({ user: updatedUser });
  } catch (error) {
    if (process.env.NODE_ENV !== "production") {
      console.error('Error assigning role to user:', error);
    }
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
} 
