import { NextRequest, NextResponse } from 'next/server';
import { supabaseServer } from '../../../lib/supabaseServerClient';
import { getSession, validatePermission } from '../../../lib/auth';

// GET /api/fleets - Get all fleets
export async function GET(request: NextRequest) {
  try {
    // Check authentication
    const session = await getSession();
    if (!session || !session.user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }
    
    // Check permissions
    const permissionCheck = await validatePermission(request, 'fleets.read');
    if (permissionCheck) {
      return permissionCheck;
    }
    
    // Parse query parameters
    const url = new URL(request.url);
    const cityId = url.searchParams.get('city_id');
    const search = url.searchParams.get('search');
    const ownerId = url.searchParams.get('owner_id');
    const active = url.searchParams.get('active');
    
    let query = supabaseServer
      .from('fleets')
      .select(`
        id,
        name,
        description,
        city_id,
        operation_radius,
        address,
        contact_email,
        contact_phone,
        is_active,
        created_at,
        owner:fleet_owner_id (
          id, 
          name,
          email,
          phone
        )
      `);
    
    // Apply filters
    if (cityId) {
      query = query.eq('city_id', cityId);
    }
    
    if (ownerId) {
      query = query.eq('fleet_owner_id', ownerId);
    }
    
    if (active !== null) {
      query = query.eq('is_active', active === 'true');
    }
    
    if (search) {
      query = query.ilike('name', `%${search}%`);
    }
    
    // Execute query
    const { data, error } = await query.order('name');
    
    if (error) {
      if (process.env.NODE_ENV !== "production") {
        console.error('Error fetching fleets:', error);
      }
      return NextResponse.json(
        { error: 'Failed to fetch fleets' },
        { status: 500 }
      );
    }
    
    return NextResponse.json({ fleets: data });
  } catch (error: any) {
    if (process.env.NODE_ENV !== "production") {
      console.error('Error in GET /api/fleets:', error);
    }
    return NextResponse.json(
      { error: 'Internal server error', details: error.message },
      { status: 500 }
    );
  }
}

// POST /api/fleets - Create a new fleet
export async function POST(request: NextRequest) {
  try {
    // Check authentication
    const session = await getSession();
    if (!session || !session.user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }
    
    // Check permissions
    const permissionCheck = await validatePermission(request, 'fleets.create');
    if (permissionCheck) {
      return permissionCheck;
    }
    
    const fleetData = await request.json();
    
    // Validate required fields
    if (!fleetData.name || !fleetData.city_id) {
      return NextResponse.json(
        { error: 'Name and city_id are required fields' },
        { status: 400 }
      );
    }
    
    // Create the fleet
    const { data, error } = await supabaseServer
      .from('fleets')
      .insert({
        name: fleetData.name,
        description: fleetData.description || '',
        city_id: fleetData.city_id,
        operation_radius: fleetData.operation_radius || 10,
        address: fleetData.address,
        contact_email: fleetData.contact_email,
        contact_phone: fleetData.contact_phone,
        fleet_owner_id: fleetData.fleet_owner_id,
        is_active: fleetData.is_active !== undefined ? fleetData.is_active : true,
        created_at: new Date().toISOString(),
        created_by: session.user.email
      })
      .select()
      .single();
    
    if (error) {
      return NextResponse.json(
        { error: 'Failed to create fleet', details: error.message },
        { status: 500 }
      );
    }
    
    return NextResponse.json({ 
      success: true, 
      message: 'Fleet created successfully',
      fleet: data 
    }, { status: 201 });
  } catch (error: any) {
    if (process.env.NODE_ENV !== "production") {
      console.error('Error in POST /api/fleets:', error);
    }
    return NextResponse.json(
      { error: 'Internal server error', details: error.message },
      { status: 500 }
    );
  }
} 
