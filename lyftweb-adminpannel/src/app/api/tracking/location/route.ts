import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';
import { isDriverInActiveZone, getZonesForPoint } from '@/services/zoneService';

// Create Supabase client
const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!;
const supabaseKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!;
const supabase = createClient(supabaseUrl, supabaseKey);

// POST /api/tracking/location - Update driver location and get zone information
export async function POST(request: NextRequest) {
  try {
    const data = await request.json();
    
    // Validate required fields
    if (!data.driver_id || !data.latitude || !data.longitude) {
      return NextResponse.json(
        { error: 'Missing required fields: driver_id, latitude, longitude' },
        { status: 400 }
      );
    }
    
    // Update driver location in the database
    const { error: updateError } = await supabase
      .from('driver_locations')
      .upsert({
        driver_id: data.driver_id,
        latitude: data.latitude,
        longitude: data.longitude,
        timestamp: new Date().toISOString(),
        metadata: data.metadata || null,
        accuracy: data.accuracy || null,
        heading: data.heading || null,
        speed: data.speed || null
      });
    
    if (updateError) {
      throw new Error(`Error updating driver location: ${updateError.message}`);
    }
    
    // Check if driver is in an active zone
    const isInActiveZone = await isDriverInActiveZone(
      data.driver_id,
      { latitude: data.latitude, longitude: data.longitude }
    );
    
    // Get current zones for this location
    const currentZones = await getZonesForPoint(
      { latitude: data.latitude, longitude: data.longitude }
    );
    
    // Prepare response with zone information
    const response = {
      success: true,
      location_updated: true,
      is_in_active_zone: isInActiveZone,
      current_zones: currentZones.map(zone => ({
        id: zone.id,
        name: zone.name,
        service_available: zone.service_availability,
        fare_info: {
          has_fixed_fare: zone.fixed_fare !== null,
          fixed_fare: zone.fixed_fare,
          multiplier: zone.multiplier
        }
      })),
      dispatch_restrictions: currentZones
        .filter(zone => zone.dispatch_restrictions)
        .map(zone => zone.dispatch_restrictions)
    };
    
    return NextResponse.json(response);
  } catch (error: any) {
    if (process.env.NODE_ENV !== "production") {
      console.error('Error updating driver location:', error);
    }
    return NextResponse.json(
      { error: `Failed to update driver location: ${error.message}` },
      { status: 500 }
    );
  }
}

// GET /api/tracking/location - Get drivers in a specific area or zone
export async function GET(request: NextRequest) {
  try {
    // Get query parameters
    const url = new URL(request.url);
    const zoneId = url.searchParams.get('zone_id');
    const regionId = url.searchParams.get('region_id');
    const vehicleTypeId = url.searchParams.get('vehicle_type_id');
    const isActive = url.searchParams.get('is_active') === 'true';
    
    let query = supabase
      .from('driver_locations')
      .select(`
        driver_id,
        latitude,
        longitude,
        timestamp,
        accuracy,
        heading,
        speed,
        drivers(
          id,
          name,
          vehicle_type_id,
          vehicle_types(name),
          is_active,
          current_status
        )
      `)
      .order('timestamp', { ascending: false });
    
    // Filter by active drivers if requested
    if (isActive) {
      query = query.eq('drivers.is_active', true);
    }
    
    // Filter by vehicle type if provided
    if (vehicleTypeId) {
      query = query.eq('drivers.vehicle_type_id', vehicleTypeId);
    }
    
    // This is a simplified implementation 
    // In a real system with PostGIS, you would:
    // 1. If zoneId is provided, filter drivers whose locations are within the zone's polygon
    // 2. If regionId is provided, filter drivers whose locations are within the region's polygon
    
    // For now, just return all drivers with location data
    const { data: drivers, error } = await query;
    
    if (error) {
      throw new Error(`Error fetching driver locations: ${error.message}`);
    }
    
    return NextResponse.json({
      drivers: drivers.map((d: any) => ({
        driver_id: d.driver_id,
        name: d.drivers?.name,
        vehicle_type: d.drivers?.vehicle_types?.name,
        location: {
          latitude: d.latitude,
          longitude: d.longitude
        },
        heading: d.heading,
        speed: d.speed,
        status: d.drivers?.current_status,
        last_updated: d.updated_at
      }))
    });
  } catch (error: any) {
    if (process.env.NODE_ENV !== "production") {
      console.error('Error fetching driver locations:', error);
    }
    return NextResponse.json(
      { error: `Failed to fetch driver locations: ${error.message}` },
      { status: 500 }
    );
  }
} 
