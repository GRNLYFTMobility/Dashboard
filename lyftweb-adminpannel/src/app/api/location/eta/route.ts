import { NextRequest, NextResponse } from 'next/server';
import { calculateETA } from '../../../../services/locationService';

// POST /api/location/eta - Calculate ETA between two points
export async function POST(request: NextRequest) {
  try {
    const data = await request.json();
    
    // Validate required fields
    if (!data.driver_location || !data.rider_location) {
      return NextResponse.json(
        { error: 'Missing required fields: driver_location, rider_location' },
        { status: 400 }
      );
    }
    
    // Validate location coordinates
    if (!data.driver_location.latitude || !data.driver_location.longitude || 
        !data.rider_location.latitude || !data.rider_location.longitude) {
      return NextResponse.json(
        { error: 'Driver and rider locations must include valid latitude and longitude' },
        { status: 400 }
      );
    }
    
    // Get traffic level if provided, default to medium
    const trafficLevel = data.traffic_level || 'medium';
    
    // Validate traffic level
    if (!['low', 'medium', 'high'].includes(trafficLevel)) {
      return NextResponse.json(
        { error: 'Invalid traffic_level. Must be one of: low, medium, high' },
        { status: 400 }
      );
    }
    
    // Calculate ETA
    const result = await calculateETA({
      driverLocation: {
        latitude: data.driver_location.latitude,
        longitude: data.driver_location.longitude
      },
      riderLocation: {
        latitude: data.rider_location.latitude,
        longitude: data.rider_location.longitude
      },
      trafficLevel
    });
    
    if (result.error) {
      return NextResponse.json(
        { error: result.error },
        { status: 500 }
      );
    }
    
    return NextResponse.json(result.eta);
  } catch (error: any) {
    if (process.env.NODE_ENV !== "production") {
      console.error('Error calculating ETA:', error);
    }
    return NextResponse.json(
      { error: `Failed to calculate ETA: ${error.message}` },
      { status: 500 }
    );
  }
}

// GET /api/location/eta - Calculate ETA with query parameters
export async function GET(request: NextRequest) {
  try {
    // Get query parameters
    const url = new URL(request.url);
    const driverLat = parseFloat(url.searchParams.get('driver_lat') || '');
    const driverLng = parseFloat(url.searchParams.get('driver_lng') || '');
    const riderLat = parseFloat(url.searchParams.get('rider_lat') || '');
    const riderLng = parseFloat(url.searchParams.get('rider_lng') || '');
    const trafficLevel = (url.searchParams.get('traffic_level') || 'medium') as 'low' | 'medium' | 'high';
    
    // Validate coordinates
    if (isNaN(driverLat) || isNaN(driverLng) || isNaN(riderLat) || isNaN(riderLng)) {
      return NextResponse.json(
        { error: 'Invalid coordinates. Driver and rider coordinates are required.' },
        { status: 400 }
      );
    }
    
    // Validate traffic level
    if (!['low', 'medium', 'high'].includes(trafficLevel)) {
      return NextResponse.json(
        { error: 'Invalid traffic_level. Must be one of: low, medium, high' },
        { status: 400 }
      );
    }
    
    // Calculate ETA
    const result = await calculateETA({
      driverLocation: {
        latitude: driverLat,
        longitude: driverLng
      },
      riderLocation: {
        latitude: riderLat,
        longitude: riderLng
      },
      trafficLevel
    });
    
    if (result.error) {
      return NextResponse.json(
        { error: result.error },
        { status: 500 }
      );
    }
    
    return NextResponse.json(result.eta);
  } catch (error: any) {
    if (process.env.NODE_ENV !== "production") {
      console.error('Error calculating ETA:', error);
    }
    return NextResponse.json(
      { error: `Failed to calculate ETA: ${error.message}` },
      { status: 500 }
    );
  }
} 
