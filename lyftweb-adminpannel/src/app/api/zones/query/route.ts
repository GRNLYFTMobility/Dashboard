import { NextRequest, NextResponse } from 'next/server';
import { getZonesForPoint, validateRideZones, isDriverInActiveZone } from '@/services/zoneService';

// POST /api/zones/query - Query zones based on geographical points
export async function POST(request: NextRequest) {
  try {
    const data = await request.json();
    
    // Validate request body based on query type
    if (!data.query_type) {
      return NextResponse.json(
        { error: 'Missing required field: query_type' },
        { status: 400 }
      );
    }
    
    switch (data.query_type) {
      case 'point': {
        // Query for zones that contain a point
        if (!data.point || !data.point.latitude || !data.point.longitude) {
          return NextResponse.json(
            { error: 'Missing point coordinates (latitude, longitude)' },
            { status: 400 }
          );
        }
        
        const zones = await getZonesForPoint(
          {
            latitude: data.point.latitude,
            longitude: data.point.longitude
          },
          data.vehicle_type_id,
          data.region_id
        );
        
        return NextResponse.json({ zones });
      }
      
      case 'ride_validation': {
        // Validate if a ride is allowed between pickup and dropoff points
        if (!data.pickup || !data.pickup.latitude || !data.pickup.longitude ||
            !data.dropoff || !data.dropoff.latitude || !data.dropoff.longitude ||
            !data.vehicle_type_id) {
          return NextResponse.json(
            { error: 'Missing required fields for ride validation' },
            { status: 400 }
          );
        }
        
        const result = await validateRideZones(
          {
            latitude: data.pickup.latitude,
            longitude: data.pickup.longitude
          },
          {
            latitude: data.dropoff.latitude,
            longitude: data.dropoff.longitude
          },
          data.vehicle_type_id
        );
        
        return NextResponse.json(result);
      }
      
      case 'driver_zone_check': {
        // Check if a driver is in an active zone
        if (!data.driver_id || !data.point || !data.point.latitude || !data.point.longitude) {
          return NextResponse.json(
            { error: 'Missing driver_id or point coordinates' },
            { status: 400 }
          );
        }
        
        const isInActiveZone = await isDriverInActiveZone(
          data.driver_id,
          {
            latitude: data.point.latitude,
            longitude: data.point.longitude
          }
        );
        
        return NextResponse.json({ isInActiveZone });
      }
      
      default:
        return NextResponse.json(
          { error: `Unknown query_type: ${data.query_type}` },
          { status: 400 }
        );
    }
  } catch (error: any) {
    if (process.env.NODE_ENV !== "production") {
      console.error('Error querying zones:', error);
    }
    return NextResponse.json(
      { error: `Failed to query zones: ${error.message}` },
      { status: 500 }
    );
  }
} 
