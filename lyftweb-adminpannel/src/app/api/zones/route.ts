import { NextRequest, NextResponse } from 'next/server';
import { getAllZones, createZone } from '@/services/zoneService';
import { verifyAdminPermission } from '@/services/permissionService';

// GET /api/zones - Get all zones with optional filtering
export async function GET(request: NextRequest) {
  try {
    // Check admin permission
    const userId = request.headers.get('x-user-id');
    const hasPermission = await verifyAdminPermission(userId, 'zones.read');
    
    if (!hasPermission) {
      return NextResponse.json(
        { error: 'Unauthorized. You do not have permission to view zones.' },
        { status: 403 }
      );
    }
    
    // Parse query parameters
    const url = new URL(request.url);
    const params = {
      name: url.searchParams.get('name') || undefined,
      region_id: url.searchParams.get('region_id') || undefined,
      vehicle_type_id: url.searchParams.get('vehicle_type_id') || undefined,
      is_active: url.searchParams.has('is_active') 
        ? url.searchParams.get('is_active') === 'true' 
        : undefined
    };
    
    const zones = await getAllZones(params);
    return NextResponse.json(zones);
  } catch (error: any) {
    if (process.env.NODE_ENV !== "production") {
      console.error('Error fetching zones:', error);
    }
    return NextResponse.json(
      { error: `Failed to fetch zones: ${error.message}` },
      { status: 500 }
    );
  }
}

// POST /api/zones - Create a new zone
export async function POST(request: NextRequest) {
  try {
    // Check admin permission
    const userId = request.headers.get('x-user-id');
    const hasPermission = await verifyAdminPermission(userId, 'zones.create');
    
    if (!hasPermission) {
      return NextResponse.json(
        { error: 'Unauthorized. You do not have permission to create zones.' },
        { status: 403 }
      );
    }
    
    const data = await request.json();
    
    // Validate required fields
    const requiredFields = ['name', 'region_id', 'vehicle_type_id', 'polygon_coordinates'];
    const missingFields = requiredFields.filter(field => !data[field]);
    
    if (missingFields.length > 0) {
      return NextResponse.json(
        { error: `Missing required fields: ${missingFields.join(', ')}` },
        { status: 400 }
      );
    }
    
    // Validate that either fixed_fare or multiplier is provided
    if (data.fixed_fare === undefined && data.multiplier === undefined) {
      return NextResponse.json(
        { error: 'Either fixed_fare or multiplier must be provided' },
        { status: 400 }
      );
    }
    
    // Create the zone
    const zone = await createZone({
      name: data.name,
      description: data.description || null,
      region_id: data.region_id,
      vehicle_type_id: data.vehicle_type_id,
      fixed_fare: data.fixed_fare !== undefined ? data.fixed_fare : null,
      multiplier: data.multiplier !== undefined ? data.multiplier : null,
      is_active: data.is_active !== undefined ? data.is_active : true,
      polygon_coordinates: data.polygon_coordinates,
      service_availability: data.service_availability !== undefined ? data.service_availability : true,
      dispatch_restrictions: data.dispatch_restrictions || null
    });
    
    return NextResponse.json(zone, { status: 201 });
  } catch (error: any) {
    if (process.env.NODE_ENV !== "production") {
      console.error('Error creating zone:', error);
    }
    return NextResponse.json(
      { error: `Failed to create zone: ${error.message}` },
      { status: 500 }
    );
  }
} 
