import { NextRequest, NextResponse } from 'next/server';
import { supabaseServer } from '../../../../../lib/supabaseServerClient';

import { validatePermission, getSession } from '../../../../../lib/auth';

// GET /api/vehicles/[id]/maintenance - Get maintenance records for a vehicle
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

    // Verify vehicle exists
    const { data: vehicle, error: vehicleError } = await supabaseServer
      .from('vehicles')
      .select('id')
      .eq('id', id)
      .single();

    if (vehicleError) {
      if (vehicleError.code === 'PGRST116') {
        return NextResponse.json({ error: 'Vehicle not found' }, { status: 404 });
      }
      if (process.env.NODE_ENV !== "production") {
      console.error('Error checking vehicle:', vehicleError);
      }
      return NextResponse.json({ error: 'Failed to fetch maintenance records' }, { status: 500 });
    }

    // Get maintenance records
    const { data: maintenanceRecords, error } = await supabaseServer
      .from('vehicle_maintenance')
      .select('*')
      .eq('vehicle_id', id)
      .order('performed_at', { ascending: false });

    if (error) {
      if (process.env.NODE_ENV !== "production") {
      console.error('Error fetching maintenance records:', error);
      }
      return NextResponse.json({ error: 'Failed to fetch maintenance records' }, { status: 500 });
    }

    return NextResponse.json({ maintenance: maintenanceRecords || [] });
  } catch (error) {
    if (process.env.NODE_ENV !== "production") {
      console.error('Error in get maintenance records endpoint:', error);
    }
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}

// POST /api/vehicles/[id]/maintenance - Add a maintenance record for a vehicle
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

    // Verify vehicle exists
    const { data: vehicle, error: vehicleError } = await supabaseServer
      .from('vehicles')
      .select('id')
      .eq('id', id)
      .single();

    if (vehicleError) {
      if (vehicleError.code === 'PGRST116') {
        return NextResponse.json({ error: 'Vehicle not found' }, { status: 404 });
      }
      if (process.env.NODE_ENV !== "production") {
      console.error('Error checking vehicle:', vehicleError);
      }
      return NextResponse.json({ error: 'Failed to add maintenance record' }, { status: 500 });
    }

    // Validate required fields
    const requiredFields = ['maintenance_type', 'performed_at'];
    for (const field of requiredFields) {
      if (!body[field]) {
        return NextResponse.json({ error: `Missing required field: ${field}` }, { status: 400 });
      }
    }

    // Validate maintenance type
    const validTypes = ['regular', 'repair', 'inspection'];
    if (!validTypes.includes(body.maintenance_type)) {
      return NextResponse.json({ 
        error: `Invalid maintenance type. Must be one of: ${validTypes.join(', ')}` 
      }, { status: 400 });
    }

    // Add vehicle_id to the maintenance record
    const maintenanceRecord = {
      ...body,
      vehicle_id: id
    };

    // Create the maintenance record
    const { data: record, error } = await supabaseServer
      .from('vehicle_maintenance')
      .insert([maintenanceRecord])
      .select()
      .single();

    if (error) {
      if (process.env.NODE_ENV !== "production") {
      console.error('Error creating maintenance record:', error);
      }
      return NextResponse.json({ error: 'Failed to create maintenance record' }, { status: 500 });
    }

    // Update the vehicle's last maintenance date
    const updates: any = {
      last_maintenance_date: maintenanceRecord.service_date
    };
    
    // If next service date is provided, update that too
    if (maintenanceRecord.next_service_date) {
      updates.next_maintenance_date = maintenanceRecord.next_service_date;
    }

    // Update the vehicle
    const { error: updateError } = await supabaseServer
      .from('vehicles')
      .update(updates)
      .eq('id', id);

    if (updateError) {
      if (process.env.NODE_ENV !== "production") {
      console.error('Error updating vehicle maintenance dates:', updateError);
      }
      // Don't fail the request, just log the error
    }

    return NextResponse.json({ 
      message: 'Maintenance record added successfully', 
      maintenance: record 
    }, { status: 201 });
  } catch (error) {
    if (process.env.NODE_ENV !== "production") {
      console.error('Error in add maintenance record endpoint:', error);
    }
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
} 