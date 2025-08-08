import { NextRequest, NextResponse } from 'next/server';
import { supabaseServer } from '../../../../lib/supabaseServerClient';
import { getSession } from '../../../../lib/auth';
import { validatePermission } from '../../../../lib/auth';
import { createRouteHandlerClient } from '@supabase/auth-helpers-nextjs';
import { cookies } from 'next/headers';

// GET /api/fleets/[id] - Get fleet by ID
export async function GET(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const cookieStore = cookies();
    const supabase = createRouteHandlerClient({ cookies: () => cookieStore });
    
    // Authorize the request
    const { data: { session } } = await supabaseServer.auth.getSession();
    if (!session) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }
    
    // Check user role for permission
    const { data: userData } = await supabase
      .from('users')
      .select('role')
      .eq('id', session.user.id)
      .single();
    
    if (!userData || !['admin', 'super_admin', 'fleet_manager'].includes(userData.role)) {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    }

    const { id } = params;

    // Get fleet data with vehicles
    const { data: fleet, error } = await supabase
      .from('fleets')
      .select(`
        *,
        vehicles:fleet_vehicles(
          vehicle:vehicle_id(*)
        )
      `)
      .eq('id', id)
      .single();

    if (error) {
      if (error.code === 'PGRST116') {
        return NextResponse.json({ error: 'Fleet not found' }, { status: 404 });
      }
      if (process.env.NODE_ENV !== "production") {
      console.error('Error fetching fleet:', error);
      }
      return NextResponse.json({ error: 'Failed to fetch fleet' }, { status: 500 });
    }

    // Format vehicles data for easier consumption
    const formattedVehicles = fleet.vehicles?.map((item: any) => item.vehicle) || [];

    return NextResponse.json({ 
      fleet: {
        ...fleet,
        vehicles: formattedVehicles
      }
    });
  } catch (error) {
    if (process.env.NODE_ENV !== "production") {
      console.error('Error in get fleet endpoint:', error);
    }
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}

// PUT /api/fleets/[id] - Update fleet by ID
export async function PUT(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const session = await getSession();
    if (!session || !session.user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    // Check permissions
    const permissionCheck = await validatePermission(request, 'fleets.update');
    if (permissionCheck) {
      return permissionCheck;
    }

    const { id } = params;
    const body = await request.json();
    
    // Check if fleet exists
    const { data: existingFleet, error: checkError } = await supabaseServer
      .from('fleets')
      .select('id')
      .eq('id', id)
      .single();

    if (checkError) {
      if (checkError.code === 'PGRST116') {
        return NextResponse.json({ error: 'Fleet not found' }, { status: 404 });
      }
      if (process.env.NODE_ENV !== "production") {
      console.error('Error checking fleet:', checkError);
      }
      return NextResponse.json({ error: 'Failed to update fleet' }, { status: 500 });
    }

    // Update fleet
    const { data: fleet, error } = await supabaseServer
      .from('fleets')
      .update(body)
      .eq('id', id)
      .select()
      .single();

    if (error) {
      if (process.env.NODE_ENV !== "production") {
      console.error('Error updating fleet:', error);
      }
      return NextResponse.json({ error: 'Failed to update fleet' }, { status: 500 });
    }

    return NextResponse.json({ 
      message: 'Fleet updated successfully', 
      fleet 
    });
  } catch (error) {
    if (process.env.NODE_ENV !== "production") {
      console.error('Error in update fleet endpoint:', error);
    }
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}

// DELETE /api/fleets/[id] - Delete fleet by ID
export async function DELETE(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const session = await getSession();
    if (!session || !session.user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    // Check permissions
    const permissionCheck = await validatePermission(request, 'fleets.delete');
    if (permissionCheck) {
      return permissionCheck;
    }

    const { id } = params;

    // Check if fleet has vehicles
    const { count, error: countError } = await supabaseServer
      .from('fleet_vehicles')
      .select('*', { count: 'exact' })
      .eq('fleet_id', id);

    if (countError) {
      if (process.env.NODE_ENV !== "production") {
      console.error('Error checking fleet vehicles:', countError);
      }
      return NextResponse.json({ error: 'Failed to delete fleet' }, { status: 500 });
    }

    // If fleet has vehicles, prevent deletion
    if (count && count > 0) {
      return NextResponse.json({ 
        error: 'Cannot delete fleet that has vehicles. Remove all vehicles first.' 
      }, { status: 400 });
    }

    // Delete the fleet
    const { error } = await supabaseServer
      .from('fleets')
      .delete()
      .eq('id', id);

    if (error) {
      if (process.env.NODE_ENV !== "production") {
      console.error('Error deleting fleet:', error);
      }
      return NextResponse.json({ error: 'Failed to delete fleet' }, { status: 500 });
    }

    return NextResponse.json({ 
      message: 'Fleet deleted successfully' 
    });
  } catch (error) {
    if (process.env.NODE_ENV !== "production") {
      console.error('Error in delete fleet endpoint:', error);
    }
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
} 