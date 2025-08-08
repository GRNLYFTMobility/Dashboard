import { NextRequest, NextResponse } from 'next/server';
import { createServerClient } from '@supabase/ssr';
import { cookies } from 'next/headers';

// Get a single passenger's details
export async function GET(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const { id } = params;
    
    if (!id) {
      return NextResponse.json(
        { error: 'Passenger ID is required' },
        { status: 400 }
      );
    }
    
    // Create server-side Supabase client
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
    
    // Verify user is authenticated and authorized
    const { data: { session } } = await supabase.auth.getSession();
    
    if (!session) {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 }
      );
    }
    
    // Check if user has admin permissions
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
    
    if (!['super_admin', 'admin', 'operations_manager'].includes(userData.role)) {
      return NextResponse.json(
        { error: 'Insufficient permissions' },
        { status: 403 }
      );
    }
    
    // Fetch passenger details
    const { data: passenger, error } = await supabase
      .from('riders')
      .select('*')
      .eq('id', id)
      .single();
      
    if (error) {
      return NextResponse.json(
        { error: error.message },
        { status: 500 }
      );
    }
    
    if (!passenger) {
      return NextResponse.json(
        { error: 'Passenger not found' },
        { status: 404 }
      );
    }
    
    // Get passenger statistics
    const { data: stats, error: statsError } = await supabase
      .rpc('get_passenger_statistics', { passenger_id: id });
      
    if (statsError) {
      if (process.env.NODE_ENV !== "production") {
      console.error('Error fetching passenger statistics:', statsError);
      }
      // Continue anyway, but without stats
    }
    
    return NextResponse.json({
      passenger,
      statistics: stats || {},
    });
  } catch (error) {
    if (process.env.NODE_ENV !== "production") {
      console.error('Error fetching passenger details:', error);
    }
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}

// Update passenger status (block/unblock)
export async function PATCH(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const { id } = params;
    
    if (!id) {
      return NextResponse.json(
        { error: 'Passenger ID is required' },
        { status: 400 }
      );
    }
    
    // Create server-side Supabase client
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
    
    // Verify user is authenticated and authorized
    const { data: { session } } = await supabase.auth.getSession();
    
    if (!session) {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 }
      );
    }
    
    // Check if user has admin permissions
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
    
    if (!['super_admin', 'admin'].includes(userData.role)) {
      return NextResponse.json(
        { error: 'Insufficient permissions' },
        { status: 403 }
      );
    }
    
    // Parse request body
    const { is_blocked, block_reason } = await request.json();
    
    if (is_blocked === undefined) {
      return NextResponse.json(
        { error: 'is_blocked status is required' },
        { status: 400 }
      );
    }
    
    // Check if passenger exists
    const { data: existingPassenger, error: checkError } = await supabase
      .from('riders')
      .select('id')
      .eq('id', id)
      .single();
      
    if (checkError || !existingPassenger) {
      return NextResponse.json(
        { error: 'Passenger not found' },
        { status: 404 }
      );
    }
    
    // Update passenger status
    const updateData: any = {
      is_blocked,
      updated_at: new Date().toISOString()
    };
    
    // Include block reason if provided and passenger is being blocked
    if (is_blocked && block_reason) {
      updateData.block_reason = block_reason;
    }
    
    // If unblocking, clear the block reason
    if (!is_blocked) {
      updateData.block_reason = null;
    }
    
    const { data: updatedPassenger, error } = await supabase
      .from('riders')
      .update(updateData)
      .eq('id', id)
      .select()
      .single();
      
    if (error) {
      return NextResponse.json(
        { error: error.message },
        { status: 500 }
      );
    }
    
    // Log the action
    await supabase
      .from('admin_activity_logs')
      .insert({
        user_id: session.user.id,
        action: is_blocked ? 'block_passenger' : 'unblock_passenger',
        resource_type: 'passenger',
        resource_id: id,
        details: is_blocked 
          ? { reason: block_reason || 'No reason provided' }
          : { action: 'Unblocked passenger' },
      });
    
    return NextResponse.json({ passenger: updatedPassenger });
  } catch (error) {
    if (process.env.NODE_ENV !== "production") {
      console.error('Error updating passenger status:', error);
    }
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
} 