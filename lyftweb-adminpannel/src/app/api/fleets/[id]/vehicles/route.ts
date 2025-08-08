import { NextRequest, NextResponse } from 'next/server';
import { supabaseServer } from '../../../../../lib/supabaseServerClient';
import { getSession, validatePermission } from '../../../../../lib/auth';

// GET /api/fleets/[id]/vehicles - Get all vehicles in a fleet
export async function GET(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const session = await getSession();
    if (!session || !session.user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }
    
    // Check permissions
    const permissionCheck = await validatePermission(request, 'fleets.read');
    if (permissionCheck) {
      return permissionCheck;
    }
    
    const fleetId = params.id;
    
    // Fetch fleet vehicles with vehicle details
    const { data, error } = await supabaseServer
      .from('fleet_vehicles')
      .select(`
        fleet_id,
        vehicle:vehicle_id (
          id,
          make,
          model,
          year,
          license_plate,
          color,
          status,
          vin,
          service_type,
          last_maintenance_date,
          created_at
        ),
        assigned_driver:driver_id (
          id,
          name,
          phone,
          status
        ),
        assignment_start,
        assignment_end,
        created_at
      `)
      .eq('fleet_id', fleetId);
    
    if (error) {
      if (process.env.NODE_ENV !== "production") {
      console.error('Error fetching fleet vehicles:', error);
      }
      return NextResponse.json(
        { error: 'Failed to fetch fleet vehicles' },
        { status: 500 }
      );
    }
    
    // Extract vehicle data for easier consumption
    const vehicles = data?.map(item => ({
      ...item.vehicle,
      assigned_driver: item.assigned_driver || null,
      assignment_start: item.assignment_start || null,
      assignment_end: item.assignment_end || null
    })) || [];
    
    return NextResponse.json({ vehicles });
  } catch (error: any) {
    if (process.env.NODE_ENV !== "production") {
      console.error('Error in GET /api/fleets/[id]/vehicles:', error);
    }
    return NextResponse.json(
      { error: 'Internal server error', details: error.message },
      { status: 500 }
    );
  }
}

// POST /api/fleets/[id]/vehicles - Add vehicles to a fleet
export async function POST(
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
    
    const fleetId = params.id;
    const { vehicleIds } = await request.json();
    
    if (!vehicleIds || !Array.isArray(vehicleIds) || vehicleIds.length === 0) {
      return NextResponse.json(
        { error: 'Vehicle IDs array is required' },
        { status: 400 }
      );
    }
    
    // Check if all vehicles exist and are not already assigned to a fleet
    const { data: existingVehicles, error: checkError } = await supabaseServer
      .from('vehicles')
      .select('id, fleet_id')
      .in('id', vehicleIds);
    
    if (checkError) {
      return NextResponse.json(
        { error: 'Failed to check vehicles', details: checkError.message },
        { status: 500 }
      );
    }
    
    // Check which vehicles are already in a fleet
    const alreadyAssigned = existingVehicles
      .filter(v => v.fleet_id !== null && v.fleet_id !== fleetId)
      .map(v => v.id);
    
    if (alreadyAssigned.length > 0) {
      return NextResponse.json({
        error: 'Some vehicles are already assigned to a different fleet',
        alreadyAssigned
      }, { status: 400 });
    }
    
    // Prepare fleet_vehicles entries 
    const fleetVehicles = vehicleIds.map(vehicleId => ({
      fleet_id: fleetId,
      vehicle_id: vehicleId,
      created_at: new Date().toISOString()
    }));
    
    // Insert fleet_vehicles entries
    const { data, error } = await supabaseServer
      .from('fleet_vehicles')
      .upsert(fleetVehicles, { onConflict: 'fleet_id,vehicle_id' });
    
    if (error) {
      return NextResponse.json(
        { error: 'Failed to add vehicles to fleet', details: error.message },
        { status: 500 }
      );
    }
    
    // Update vehicles table to set fleet_id
    const { error: updateError } = await supabaseServer
      .from('vehicles')
      .update({ fleet_id: fleetId })
      .in('id', vehicleIds);
    
    if (updateError) {
      if (process.env.NODE_ENV !== "production") {
      console.error('Error updating vehicles with fleet_id:', updateError);
      }
      // We still consider this a success since the fleet_vehicles entries were created
    }
    
    return NextResponse.json({ 
      success: true, 
      message: 'Vehicles added to fleet successfully',
      count: vehicleIds.length
    });
  } catch (error: any) {
    if (process.env.NODE_ENV !== "production") {
      console.error('Error in POST /api/fleets/[id]/vehicles:', error);
    }
    return NextResponse.json(
      { error: 'Internal server error', details: error.message },
      { status: 500 }
    );
  }
} 