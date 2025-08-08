import { NextRequest, NextResponse } from 'next/server';
import { findNearbyDrivers } from '../../../../services/locationService';
import { checkPermission } from '../../../../services/permissionService';

// GET /api/location/nearby-drivers - Find nearby drivers for a given location
export async function GET(request: NextRequest) {
  try {
    // Get query parameters
    const url = new URL(request.url);
    const latitude = parseFloat(url.searchParams.get('latitude') || '');
    const longitude = parseFloat(url.searchParams.get('longitude') || '');
    const serviceType = url.searchParams.get('service_type') || '';
    const maxDistanceKm = parseFloat(url.searchParams.get('max_distance_km') || '5');
    const limit = parseInt(url.searchParams.get('limit') || '10');
    
    // Validate coordinates
    if (isNaN(latitude) || isNaN(longitude)) {
      return NextResponse.json(
        { error: 'Invalid coordinates. Latitude and longitude are required.' },
        { status: 400 }
      );
    }
    
    // Validate service type
    if (!serviceType) {
      return NextResponse.json(
        { error: 'Service type is required (cab, bike, auto, toto)' },
        { status: 400 }
      );
    }
    
    // Find nearby drivers
    const result = await findNearbyDrivers({
      latitude,
      longitude,
      serviceType,
      maxDistanceKm,
      limit
    });
    
    if (result.error) {
      // If error is due to zone restrictions, return specific code
      if (result.unavailableZone) {
        return NextResponse.json({
          error: result.error,
          unavailable_zone: result.unavailableZone,
          code: 'SERVICE_UNAVAILABLE'
        }, { status: 403 });
      }
      
      return NextResponse.json(
        { error: result.error },
        { status: 500 }
      );
    }
    
    return NextResponse.json({
      drivers: result.drivers.map((driver: any) => ({
        id: driver.id,
        name: driver.full_name,
        service_type: driver.service_type,
        vehicle_type: driver.vehicle_type,
        vehicle: {
          make: driver.vehicle_make,
          model: driver.vehicle_model,
          color: driver.vehicle_color,
          license_plate: driver.license_plate
        },
        location: {
          latitude: driver.latitude,
          longitude: driver.longitude,
          heading: driver.heading,
          last_updated: driver.last_updated
        },
        distance_km: parseFloat(driver.distance.toFixed(2)),
        rating: driver.rating
      })),
      total: result.total
    });
  } catch (error: any) {
    if (process.env.NODE_ENV !== "production") {
      console.error('Error finding nearby drivers:', error);
    }
    return NextResponse.json(
      { error: `Failed to find nearby drivers: ${error.message}` },
      { status: 500 }
    );
  }
}

// POST /api/location/nearby-drivers - Find nearby drivers (alternative when using POST)
export async function POST(request: NextRequest) {
  try {
    const data = await request.json();
    
    // Validate required fields
    if (!data.latitude || !data.longitude || !data.service_type) {
      return NextResponse.json(
        { error: 'Missing required fields: latitude, longitude, service_type' },
        { status: 400 }
      );
    }
    
    // Find nearby drivers
    const result = await findNearbyDrivers({
      latitude: data.latitude,
      longitude: data.longitude,
      serviceType: data.service_type,
      maxDistanceKm: data.max_distance_km || 5,
      limit: data.limit || 10
    });
    
    if (result.error) {
      // If error is due to zone restrictions, return specific code
      if (result.unavailableZone) {
        return NextResponse.json({
          error: result.error,
          unavailable_zone: result.unavailableZone,
          code: 'SERVICE_UNAVAILABLE'
        }, { status: 403 });
      }
      
      return NextResponse.json(
        { error: result.error },
        { status: 500 }
      );
    }
    
    return NextResponse.json({
      drivers: result.drivers.map((driver: any) => ({
        id: driver.id,
        name: driver.full_name,
        service_type: driver.service_type,
        vehicle_type: driver.vehicle_type,
        vehicle: {
          make: driver.vehicle_make,
          model: driver.vehicle_model,
          color: driver.vehicle_color,
          license_plate: driver.license_plate
        },
        location: {
          latitude: driver.latitude,
          longitude: driver.longitude,
          heading: driver.heading,
          last_updated: driver.last_updated
        },
        distance_km: parseFloat(driver.distance.toFixed(2)),
        rating: driver.rating
      })),
      total: result.total
    });
  } catch (error: any) {
    if (process.env.NODE_ENV !== "production") {
      console.error('Error finding nearby drivers:', error);
    }
    return NextResponse.json(
      { error: `Failed to find nearby drivers: ${error.message}` },
      { status: 500 }
    );
  }
} 
