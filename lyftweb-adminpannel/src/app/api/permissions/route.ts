import { NextRequest, NextResponse } from 'next/server';
import { createServerClient } from '@supabase/ssr';
import { cookies } from 'next/headers';

// Get all permissions
export async function GET(request: NextRequest) {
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
    
    // Check if user is super_admin or admin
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
    
    if (userData.role !== 'super_admin' && userData.role !== 'admin') {
      return NextResponse.json(
        { error: 'Insufficient permissions' },
        { status: 403 }
      );
    }
    
    // Fetch all permissions
    const { data: permissions, error } = await supabase
      .from('role_permissions')
      .select('*')
      .order('role', { ascending: true })
      .order('resource', { ascending: true })
      .order('action', { ascending: true });
      
    if (error) {
      return NextResponse.json(
        { error: error.message },
        { status: 500 }
      );
    }
    
    return NextResponse.json({ permissions });
  } catch (error) {
    if (process.env.NODE_ENV !== "production") {
      console.error('Error fetching permissions:', error);
    }
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}

// Create a new permission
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
        { error: 'Only super admins can create permissions' },
        { status: 403 }
      );
    }
    
    // Parse request body
    const { role, resource, action } = await request.json();
    
    if (!role || !resource || !action) {
      return NextResponse.json(
        { error: 'Role, resource, and action are required' },
        { status: 400 }
      );
    }
    
    // Check if permission already exists
    const { data: existingPermission, error: checkError } = await supabase
      .from('role_permissions')
      .select('id')
      .match({ role, resource, action })
      .maybeSingle();
      
    if (existingPermission) {
      return NextResponse.json(
        { error: 'Permission already exists' },
        { status: 409 }
      );
    }
    
    // Create new permission
    const { data: newPermission, error } = await supabase
      .from('role_permissions')
      .insert({
        role,
        resource,
        action,
      })
      .select()
      .single();
      
    if (error) {
      return NextResponse.json(
        { error: error.message },
        { status: 500 }
      );
    }
    
    return NextResponse.json({ permission: newPermission }, { status: 201 });
  } catch (error) {
    if (process.env.NODE_ENV !== "production") {
      console.error('Error creating permission:', error);
    }
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}

// Delete a permission
export async function DELETE(request: NextRequest) {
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
        { error: 'Only super admins can delete permissions' },
        { status: 403 }
      );
    }
    
    // Parse URL to get permission ID
    const url = new URL(request.url);
    const id = url.searchParams.get('id');
    
    if (!id) {
      return NextResponse.json(
        { error: 'Permission ID is required' },
        { status: 400 }
      );
    }
    
    // Check if this is a critical permission
    const { data: permission, error: permissionError } = await supabase
      .from('role_permissions')
      .select('role, resource, action')
      .eq('id', id)
      .single();
      
    if (permissionError || !permission) {
      return NextResponse.json(
        { error: 'Permission not found' },
        { status: 404 }
      );
    }
    
    // Prevent deletion of critical permissions
    if (
      (permission.role === 'super_admin' && permission.resource === '*' && permission.action === '*') ||
      (permission.role === 'admin' && permission.resource === '*' && permission.action === '*')
    ) {
      return NextResponse.json(
        { error: 'Cannot delete critical system permissions' },
        { status: 403 }
      );
    }
    
    // Delete permission
    const { error } = await supabase
      .from('role_permissions')
      .delete()
      .eq('id', id);
      
    if (error) {
      return NextResponse.json(
        { error: error.message },
        { status: 500 }
      );
    }
    
    return NextResponse.json({ success: true });
  } catch (error) {
    if (process.env.NODE_ENV !== "production") {
      console.error('Error deleting permission:', error);
    }
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
} 
