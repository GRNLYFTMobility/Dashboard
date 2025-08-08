import { NextRequest, NextResponse } from 'next/server';
import { supabaseServer } from '../../../lib/supabaseServerClient';

import { validatePermission, getSession } from '../../../lib/auth';

// GET /api/vehicles - Get all vehicles with optional filtering
export async function GET(request: NextRequest) {
  try {
    const session = await getSession();
    if (!session || !session.user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    // Check if user has permission to view vehicles
    const permissionCheck = await validatePermission(request, 'vehicles.read');
    if (permissionCheck) {
      return permissionCheck;
    }

    // Parse query parameters
    const searchParams = request.nextUrl.searchParams;
    const status = searchParams.get('status');
    const serviceType = searchParams.get('service_type');
    const driverId = searchParams.get('driver_id');
    const fleetId = searchParams.get('fleet_id');
    const limit = parseInt(searchParams.get('limit') || '100');
    const offset = parseInt(searchParams.get('offset') || '0');
    const sort = searchParams.get('sort') || 'created_at';
    const order = searchParams.get('order') || 'desc';

    // Build query
    let query = supabaseServer
      .from('vehicles')
      .select(`
        *,
        drivers:driver_id (id, name, phone),
        fleets:fleet_id (id, name)
      `, { count: 'exact' });

    // Apply filters
    if (status) {
      query = query.eq('status', status);
    }

    if (serviceType) {
      query = query.eq('service_type', serviceType);
    }

    if (driverId) {
      query = query.eq('driver_id', driverId);
    }

    if (fleetId) {
      query = query.eq('fleet_vehicles.fleet_id', fleetId);
    }

    // Apply pagination and sorting
    query = query
      .order(sort, { ascending: order === 'asc' })
      .range(offset, offset + limit - 1);

    const { data, count, error } = await query;

    if (error) {
      if (process.env.NODE_ENV !== "production") {
        console.error('Error fetching vehicles:', error);
      }
      return NextResponse.json({ error: 'Failed to fetch vehicles' }, { status: 500 });
    }

    return NextResponse.json({ 
      vehicles: data, 
      count,
      pagination: {
        limit,
        offset,
        total: count
      }
    });
  } catch (error) {
    if (process.env.NODE_ENV !== "production") {
      console.error('Error in vehicles endpoint:', error);
    }
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}

// POST /api/vehicles - Create a new vehicle
export async function POST(request: NextRequest) {
  try {
    const session = await getSession();
    if (!session || !session.user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    // Check if user has permission to create vehicles
    const permissionCheck = await validatePermission(request, 'vehicles.create');
    if (permissionCheck) {
      return permissionCheck;
    }

    const body = await request.json();
    
    // Validate required fields
    const requiredFields = ['make', 'model', 'license_plate', 'service_type'];
    for (const field of requiredFields) {
      if (!body[field]) {
        return NextResponse.json({ error: `Missing required field: ${field}` }, { status: 400 });
      }
    }

    // Validate service type
    const validServiceTypes = ['cab', 'bike', 'auto', 'toto'];
    if (!validServiceTypes.includes(body.service_type)) {
      return NextResponse.json({ 
        error: `Invalid service type. Must be one of: ${validServiceTypes.join(', ')}` 
      }, { status: 400 });
    }

    // Set default status if not provided
    if (!body.status) {
      body.status = 'inactive';
    }

    // Format features if provided
    if (body.features && typeof body.features === 'string') {
      try {
        body.features = JSON.parse(body.features);
      } catch (e) {
        return NextResponse.json({ error: 'Invalid features format' }, { status: 400 });
      }
    }

    // Check if vehicle with same license plate exists
    const { data: existingVehicle, error: checkError } = await supabaseServer
      .from('vehicles')
      .select('id')
      .eq('license_plate', body.license_plate)
      .is('deleted_at', null)
      .maybeSingle();

    if (existingVehicle) {
      return NextResponse.json({ error: 'Vehicle with the same license plate already exists' }, { status: 400 });
    }

    // Create the vehicle
    const { data: vehicle, error } = await supabaseServer
      .from('vehicles')
      .insert({
        ...body,
        created_at: new Date().toISOString(),
        created_by: session.user.email
      })
      .select()
      .single();

    if (error) {
      if (process.env.NODE_ENV !== "production") {
        console.error('Error creating vehicle:', error);
      }
      return NextResponse.json({ error: 'Failed to create vehicle' }, { status: 500 });
    }

    // If fleet_id is provided, add the vehicle to the fleet
    if (body.fleet_id) {
      const { error: fleetError } = await supabaseServer
        .from('fleet_vehicles')
        .insert([{
          fleet_id: body.fleet_id,
          vehicle_id: vehicle.id,
          assigned_at: new Date().toISOString()
        }]);

      if (fleetError) {
        if (process.env.NODE_ENV !== "production") {
          console.error('Error assigning vehicle to fleet:', fleetError);
        }
        // Don't fail the request, just log the error
      }
    }

    return NextResponse.json({ 
      message: 'Vehicle created successfully', 
      vehicle 
    }, { status: 201 });
  } catch (error) {
    if (process.env.NODE_ENV !== "production") {
      console.error('Error in create vehicle endpoint:', error);
    }
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
} 
