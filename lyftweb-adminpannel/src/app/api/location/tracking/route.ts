import { NextRequest, NextResponse } from 'next/server';
import { updateDriverLocation, getRideLocation } from '../../../../services/locationService';

// POST /api/location/tracking - Update driver location in real-time
export async function POST(request: NextRequest) {
  try {
    const data = await request.json();
    
    // Validate required fields
    if (!data.driver_id || typeof data.latitude !== 'number' || typeof data.longitude !== 'number') {
      return NextResponse.json(
        { error: 'Missing or invalid required fields: driver_id, latitude, longitude' },
        { status: 400 }
      );
    }
    
    // Update driver location
    const result = await updateDriverLocation({
      driverId: data.driver_id,
      latitude: data.latitude,
      longitude: data.longitude,
      accuracy: data.accuracy,
      heading: data.heading,
      speed: data.speed,
      timestamp: data.timestamp,
      rideId: data.ride_id
    });
    
    if (!result.success) {
      return NextResponse.json(
        { error: result.error },
        { status: 500 }
      );
    }
    
    return NextResponse.json({
      success: true,
      timestamp: result.timestamp,
      current_zones: result.current_zones
    });
  } catch (error: any) {
    if (process.env.NODE_ENV !== "production") {
      console.error('Error updating driver location:', error);
    }
    return NextResponse.json(
      { error: `Failed to update location: ${error.message}` },
      { status: 500 }
    );
  }
}

// GET /api/location/tracking - Get latest location for a ride
export async function GET(request: NextRequest) {
  try {
    // Get query parameters
    const url = new URL(request.url);
    const rideId = url.searchParams.get('ride_id');
    
    if (!rideId) {
      return NextResponse.json(
        { error: 'Missing required parameter: ride_id' },
        { status: 400 }
      );
    }
    
    // Get ride location
    const result = await getRideLocation(rideId);
    
    if (result.error) {
      return NextResponse.json(
        { error: result.error },
        { status: result.location ? 200 : 404 }
      );
    }
    
    return NextResponse.json({
      location: result.location,
      ride_status: result.ride_status
    });
  } catch (error: any) {
    if (process.env.NODE_ENV !== "production") {
      console.error('Error getting ride location:', error);
    }
    return NextResponse.json(
      { error: `Failed to retrieve location: ${error.message}` },
      { status: 500 }
    );
  }
} 
