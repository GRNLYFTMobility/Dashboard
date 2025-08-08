import { NextRequest, NextResponse } from 'next/server';
import { checkServiceAvailability } from '../../../../services/locationService';

// GET /api/location/service-availability - Check if a service is available at a given location
export async function GET(request: NextRequest) {
  try {
    // Get query parameters
    const url = new URL(request.url);
    const latitude = parseFloat(url.searchParams.get('latitude') || '');
    const longitude = parseFloat(url.searchParams.get('longitude') || '');
    const serviceType = url.searchParams.get('service_type') || '';
    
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
    
    // Check service availability
    const result = await checkServiceAvailability({
      latitude,
      longitude,
      serviceType
    });
    
    return NextResponse.json({
      is_available: result.isAvailable,
      reason: result.reason,
      zone: result.zone
    });
  } catch (error: any) {
    if (process.env.NODE_ENV !== "production") {
      console.error('Error checking service availability:', error);
    }
    return NextResponse.json(
      { error: `Failed to check service availability: ${error.message}` },
      { status: 500 }
    );
  }
}

// POST /api/location/service-availability - Check service availability with POST data
export async function POST(request: NextRequest) {
  try {
    const data = await request.json();
    
    // Validate required fields
    if (typeof data.latitude !== 'number' || typeof data.longitude !== 'number' || !data.service_type) {
      return NextResponse.json(
        { error: 'Missing or invalid required fields: latitude, longitude, service_type' },
        { status: 400 }
      );
    }
    
    // Check service availability
    const result = await checkServiceAvailability({
      latitude: data.latitude,
      longitude: data.longitude,
      serviceType: data.service_type
    });
    
    return NextResponse.json({
      is_available: result.isAvailable,
      reason: result.reason,
      zone: result.zone
    });
  } catch (error: any) {
    if (process.env.NODE_ENV !== "production") {
      console.error('Error checking service availability:', error);
    }
    return NextResponse.json(
      { error: `Failed to check service availability: ${error.message}` },
      { status: 500 }
    );
  }
} 
