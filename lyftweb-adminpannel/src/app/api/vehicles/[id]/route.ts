import { NextRequest, NextResponse } from 'next/server';
import { supabaseServer } from '../../../../lib/supabaseServerClient';

import { validatePermission, getSession } from '../../../../lib/auth';

// GET /api/vehicles/[id] - Get vehicle by ID
export async function GET(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const session = await getSession();
    if (!session || !session.user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const permissionCheck = await validatePermission(request, 'vehicles.read');
    if (permissionCheck) {
      return permissionCheck;
    }

    const { id } = params;

    // Get vehicle data with related driver and fleet information
    const { data: vehicle, error } = await supabaseServer
      .from('vehicles')
      .select(`
        *,
        drivers:driver_id (*),
        fleets:fleet_id (*)
      `)
      .eq('id', id)
      .single();

    if (error) {
      if (error.code === 'PGRST116') {
        return NextResponse.json({ error: 'Vehicle not found' }, { status: 404 });
      }
      if (process.env.NODE_ENV !== "production") {
      console.error('Error fetching vehicle:', error);
      }
      return NextResponse.json({ error: 'Failed to fetch vehicle' }, { status: 500 });
    }

    // Get vehicle activity history (rides)
    const { data: activityHistory, error: historyError } = await supabaseServer
      .from('rides')
      .select('*')
      .eq('vehicle_id', id)
      .order('created_at', { ascending: false })
      .limit(10);

    if (historyError) {
      if (process.env.NODE_ENV !== "production") {
      console.error('Error fetching vehicle activity history:', historyError);
      }
    }

    return NextResponse.json({ 
      vehicle,
      activityHistory: activityHistory || []
    });
  } catch (error) {
    if (process.env.NODE_ENV !== "production") {
      console.error('Error in get vehicle endpoint:', error);
    }
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}

// PUT /api/vehicles/[id] - Update vehicle by ID
export async function PUT(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const session = await getSession();
    if (!session || !session.user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const permissionCheck = await validatePermission(request, 'vehicles.update');
    if (permissionCheck) {
      return permissionCheck;
    }

    const { id } = params;
    const body = await request.json();
    
    // Check if vehicle exists
    const { data: existingVehicle, error: fetchError } = await supabaseServer
      .from('vehicles')
      .select('id')
      .eq('id', id)
      .single();

    if (fetchError) {
      if (fetchError.code === 'PGRST116') {
        return NextResponse.json({ error: 'Vehicle not found' }, { status: 404 });
      }
      if (process.env.NODE_ENV !== "production") {
      console.error('Error checking vehicle:', fetchError);
      }
      return NextResponse.json({ error: 'Failed to update vehicle' }, { status: 500 });
    }

    // Handle features object
    if (body.features && typeof body.features === 'string') {
      try {
        body.features = JSON.parse(body.features);
      } catch (e) {
        return NextResponse.json({ error: 'Invalid features format' }, { status: 400 });
      }
    }

    // Update vehicle
    const { data: updatedVehicle, error } = await supabaseServer
      .from('vehicles')
      .update({
        ...body,
        updated_at: new Date().toISOString()
      })
      .eq('id', id)
      .select()
      .single();

    if (error) {
      if (process.env.NODE_ENV !== "production") {
      console.error('Error updating vehicle:', error);
      }
      return NextResponse.json({ error: 'Failed to update vehicle' }, { status: 500 });
    }

    // If fleet_id is provided, update fleet assignment
    if (body.fleet_id !== undefined) {
      // First remove existing fleet assignments
      const { error: removeError } = await supabaseServer
        .from('fleet_vehicles')
        .delete()
        .eq('vehicle_id', id);
      
      if (removeError) {
        if (process.env.NODE_ENV !== "production") {
      console.error('Error removing vehicle from fleet:', removeError);
        }
      }
      
      // If a new fleet_id is provided, add to that fleet
      if (body.fleet_id) {
        const { error: addError } = await supabaseServer
          .from('fleet_vehicles')
          .insert([{
            fleet_id: body.fleet_id,
            vehicle_id: id,
            assigned_at: new Date().toISOString()
          }]);
        
        if (addError) {
          if (process.env.NODE_ENV !== "production") {
      console.error('Error adding vehicle to fleet:', addError);
          }
        }
      }
    }

    return NextResponse.json({ 
      message: 'Vehicle updated successfully', 
      vehicle: updatedVehicle 
    });
  } catch (error) {
    if (process.env.NODE_ENV !== "production") {
      console.error('Error in update vehicle endpoint:', error);
    }
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}

// DELETE /api/vehicles/[id] - Delete vehicle by ID
export async function DELETE(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const session = await getSession();
    if (!session || !session.user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const permissionCheck = await validatePermission(request, 'vehicles.delete');
    if (permissionCheck) {
      return permissionCheck;
    }

    const { id } = params;

    // Check if vehicle is associated with a driver
    const { data: vehicle, error: checkError } = await supabaseServer
      .from('vehicles')
      .select('driver_id')
      .eq('id', id)
      .single();

    if (checkError) {
      if (checkError.code === 'PGRST116') {
        return NextResponse.json({ error: 'Vehicle not found' }, { status: 404 });
      }
      if (process.env.NODE_ENV !== "production") {
      console.error('Error checking vehicle:', checkError);
      }
      return NextResponse.json({ error: 'Failed to delete vehicle' }, { status: 500 });
    }

    // If vehicle is associated with a driver, prevent deletion
    if (vehicle.driver_id) {
      return NextResponse.json({ 
        error: 'Cannot delete vehicle that is assigned to a driver. Unassign the driver first.' 
      }, { status: 400 });
    }

    // Remove from fleet_vehicles first (foreign key constraint)
    const { error: fleetError } = await supabaseServer
      .from('fleet_vehicles')
      .delete()
      .eq('vehicle_id', id);

    if (fleetError) {
      if (process.env.NODE_ENV !== "production") {
      console.error('Error removing vehicle from fleet:', fleetError);
      }
    }

    // Delete vehicle maintenance records
    const { error: maintenanceError } = await supabaseServer
      .from('vehicle_maintenance')
      .delete()
      .eq('vehicle_id', id);

    if (maintenanceError) {
      if (process.env.NODE_ENV !== "production") {
      console.error('Error deleting vehicle maintenance records:', maintenanceError);
      }
    }

    // Delete the vehicle
    const { error } = await supabaseServer
      .from('vehicles')
      .delete()
      .eq('id', id);

    if (error) {
      if (process.env.NODE_ENV !== "production") {
      console.error('Error deleting vehicle:', error);
      }
      return NextResponse.json({ error: 'Failed to delete vehicle' }, { status: 500 });
    }

    return NextResponse.json({ 
      message: 'Vehicle deleted successfully' 
    });
  } catch (error) {
    if (process.env.NODE_ENV !== "production") {
      console.error('Error in delete vehicle endpoint:', error);
    }
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
} 