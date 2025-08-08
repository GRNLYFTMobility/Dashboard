import { NextRequest, NextResponse } from 'next/server';
import { supabaseServer } from '../../../../../lib/supabaseServerClient';

import { validatePermission, getSession } from '../../../../../lib/auth';

// POST /api/vehicles/[id]/assign - Assign vehicle to a driver
export async function POST(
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

    // Validate driver_id is provided
    if (!body.driver_id) {
      return NextResponse.json({ error: 'Missing required field: driver_id' }, { status: 400 });
    }

    // Verify vehicle exists
    const { data: vehicle, error: vehicleError } = await supabaseServer
      .from('vehicles')
      .select('driver_id, service_type')
      .eq('id', id)
      .single();

    if (vehicleError) {
      if (vehicleError.code === 'PGRST116') {
        return NextResponse.json({ error: 'Vehicle not found' }, { status: 404 });
      }
      if (process.env.NODE_ENV !== "production") {
      console.error('Error checking vehicle:', vehicleError);
      }
      return NextResponse.json({ error: 'Failed to assign vehicle' }, { status: 500 });
    }

    // Check if vehicle is already assigned to another driver
    if (vehicle.driver_id && vehicle.driver_id !== body.driver_id) {
      return NextResponse.json({ 
        error: 'Vehicle is already assigned to another driver. Unassign first.' 
      }, { status: 400 });
    }

    // Verify driver exists and matches service type
    const { data: driver, error: driverError } = await supabaseServer
      .from('drivers')
      .select('id, service_type')
      .eq('id', body.driver_id)
      .single();

    if (driverError) {
      if (driverError.code === 'PGRST116') {
        return NextResponse.json({ error: 'Driver not found' }, { status: 404 });
      }
      if (process.env.NODE_ENV !== "production") {
      console.error('Error checking driver:', driverError);
      }
      return NextResponse.json({ error: 'Failed to assign vehicle' }, { status: 500 });
    }

    // Check if driver and vehicle service types match
    if (driver.service_type !== vehicle.service_type) {
      return NextResponse.json({ 
        error: `Service type mismatch. Driver is ${driver.service_type}, vehicle is ${vehicle.service_type}` 
      }, { status: 400 });
    }

    // Check if driver already has an assigned vehicle
    const { data: driverVehicles, error: driverVehiclesError } = await supabaseServer
      .from('vehicles')
      .select('id')
      .eq('driver_id', body.driver_id);

    if (driverVehiclesError) {
      if (process.env.NODE_ENV !== "production") {
      console.error('Error checking driver vehicles:', driverVehiclesError);
      }
      return NextResponse.json({ error: 'Failed to assign vehicle' }, { status: 500 });
    }

    if (driverVehicles && driverVehicles.length > 0 && driverVehicles[0].id !== id) {
      return NextResponse.json({ 
        error: 'Driver already has an assigned vehicle. Unassign that vehicle first.' 
      }, { status: 400 });
    }

    // Assign vehicle to driver
    const { data: updatedVehicle, error } = await supabaseServer
      .from('vehicles')
      .update({ 
        driver_id: body.driver_id,
        updated_at: new Date().toISOString()
      })
      .eq('id', id)
      .select()
      .single();

    if (error) {
      if (process.env.NODE_ENV !== "production") {
      console.error('Error assigning vehicle:', error);
      }
      return NextResponse.json({ error: 'Failed to assign vehicle' }, { status: 500 });
    }

    return NextResponse.json({ 
      message: 'Vehicle assigned successfully', 
      vehicle: updatedVehicle 
    });
  } catch (error) {
    if (process.env.NODE_ENV !== "production") {
      console.error('Error in assign vehicle endpoint:', error);
    }
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}

// DELETE /api/vehicles/[id]/assign - Unassign vehicle from driver
export async function DELETE(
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

    // Verify vehicle exists and is assigned to a driver
    const { data: vehicle, error: vehicleError } = await supabaseServer
      .from('vehicles')
      .select('driver_id')
      .eq('id', id)
      .single();

    if (vehicleError) {
      if (vehicleError.code === 'PGRST116') {
        return NextResponse.json({ error: 'Vehicle not found' }, { status: 404 });
      }
      if (process.env.NODE_ENV !== "production") {
      console.error('Error checking vehicle:', vehicleError);
      }
      return NextResponse.json({ error: 'Failed to unassign vehicle' }, { status: 500 });
    }

    // Check if vehicle is actually assigned to a driver
    if (!vehicle.driver_id) {
      return NextResponse.json({ error: 'Vehicle is not assigned to any driver' }, { status: 400 });
    }

    // Unassign vehicle from driver
    const { data: updatedVehicle, error } = await supabaseServer
      .from('vehicles')
      .update({ 
        driver_id: null,
        updated_at: new Date().toISOString()
      })
      .eq('id', id)
      .select()
      .single();

    if (error) {
      if (process.env.NODE_ENV !== "production") {
      console.error('Error unassigning vehicle:', error);
      }
      return NextResponse.json({ error: 'Failed to unassign vehicle' }, { status: 500 });
    }

    return NextResponse.json({ 
      message: 'Vehicle unassigned successfully', 
      vehicle: updatedVehicle 
    });
  } catch (error) {
    if (process.env.NODE_ENV !== "production") {
      console.error('Error in unassign vehicle endpoint:', error);
    }
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
} 