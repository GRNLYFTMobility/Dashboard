import { NextRequest, NextResponse } from 'next/server';
import { estimateRoute } from '../../../../services/locationService';

// POST /api/location/route-estimate - Calculate route estimation with fare
export async function POST(request: NextRequest) {
  try {
    const data = await request.json();
    
    // Validate required fields
    if (!data.origin || !data.destination || !data.service_type || !data.vehicle_type_id) {
      return NextResponse.json(
        { error: 'Missing required fields: origin, destination, service_type, vehicle_type_id' },
        { status: 400 }
      );
    }
    
    // Validate origin and destination coordinates
    if (!data.origin.latitude || !data.origin.longitude || 
        !data.destination.latitude || !data.destination.longitude) {
      return NextResponse.json(
        { error: 'Origin and destination must include valid latitude and longitude' },
        { status: 400 }
      );
    }
    
    // Estimate route
    const result = await estimateRoute({
      origin: {
        latitude: data.origin.latitude,
        longitude: data.origin.longitude,
        address: data.origin.address
      },
      destination: {
        latitude: data.destination.latitude,
        longitude: data.destination.longitude,
        address: data.destination.address
      },
      serviceType: data.service_type,
      vehicleTypeId: data.vehicle_type_id
    });
    
    if (result.error) {
      return NextResponse.json(
        { error: result.error },
        { status: 500 }
      );
    }
    
    return NextResponse.json(result.route);
  } catch (error: any) {
    if (process.env.NODE_ENV !== "production") {
      console.error('Error estimating route:', error);
    }
    return NextResponse.json(
      { error: `Failed to estimate route: ${error.message}` },
      { status: 500 }
    );
  }
}

// GET /api/location/route-estimate - Calculate route estimation with query parameters
export async function GET(request: NextRequest) {
  try {
    // Get query parameters
    const url = new URL(request.url);
    const originLat = parseFloat(url.searchParams.get('origin_lat') || '');
    const originLng = parseFloat(url.searchParams.get('origin_lng') || '');
    const destLat = parseFloat(url.searchParams.get('dest_lat') || '');
    const destLng = parseFloat(url.searchParams.get('dest_lng') || '');
    const serviceType = url.searchParams.get('service_type') || '';
    const vehicleTypeId = url.searchParams.get('vehicle_type_id') || '';
    
    // Validate coordinates
    if (isNaN(originLat) || isNaN(originLng) || isNaN(destLat) || isNaN(destLng)) {
      return NextResponse.json(
        { error: 'Invalid coordinates. Origin and destination coordinates are required.' },
        { status: 400 }
      );
    }
    
    // Validate service type and vehicle type
    if (!serviceType || !vehicleTypeId) {
      return NextResponse.json(
        { error: 'Service type and vehicle type ID are required' },
        { status: 400 }
      );
    }
    
    // Estimate route
    const result = await estimateRoute({
      origin: {
        latitude: originLat,
        longitude: originLng
      },
      destination: {
        latitude: destLat,
        longitude: destLng
      },
      serviceType,
      vehicleTypeId
    });
    
    if (result.error) {
      return NextResponse.json(
        { error: result.error },
        { status: 500 }
      );
    }
    
    return NextResponse.json(result.route);
  } catch (error: any) {
    if (process.env.NODE_ENV !== "production") {
      console.error('Error estimating route:', error);
    }
    return NextResponse.json(
      { error: `Failed to estimate route: ${error.message}` },
      { status: 500 }
    );
  }
} 
