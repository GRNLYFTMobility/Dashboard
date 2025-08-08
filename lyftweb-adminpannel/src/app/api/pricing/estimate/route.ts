import { NextRequest, NextResponse } from 'next/server';
import { calculateFareEstimate, FareEstimationParams } from '@/services/pricingService';

// POST /api/pricing/estimate - Calculate fare estimate
export async function POST(request: NextRequest) {
  try {
    const data = await request.json();
    
    // Validate required fields
    const requiredFields = [
      'origin', 
      'destination', 
      'distance_km', 
      'estimated_duration_minutes', 
      'vehicle_type_id',
      'timestamp'
    ];
    
    const missingFields = requiredFields.filter(field => !data[field]);
    
    if (missingFields.length > 0) {
      return NextResponse.json(
        { error: `Missing required fields: ${missingFields.join(', ')}` },
        { status: 400 }
      );
    }
    
    // Validate object fields
    if (!data.origin.latitude || !data.origin.longitude || 
        !data.destination.latitude || !data.destination.longitude) {
      return NextResponse.json(
        { error: 'Origin and destination must include latitude and longitude' },
        { status: 400 }
      );
    }
    
    // Validate numeric fields
    if (typeof data.distance_km !== 'number' || data.distance_km <= 0) {
      return NextResponse.json(
        { error: 'distance_km must be a positive number' },
        { status: 400 }
      );
    }
    
    if (typeof data.estimated_duration_minutes !== 'number' || data.estimated_duration_minutes <= 0) {
      return NextResponse.json(
        { error: 'estimated_duration_minutes must be a positive number' },
        { status: 400 }
      );
    }
    
    // Validate timestamp
    try {
      new Date(data.timestamp);
    } catch (e) {
      return NextResponse.json(
        { error: 'Invalid timestamp format. Use ISO 8601 format.' },
        { status: 400 }
      );
    }
    
    // Create fare estimation params
    const fareParams: FareEstimationParams = {
      origin: {
        latitude: data.origin.latitude,
        longitude: data.origin.longitude
      },
      destination: {
        latitude: data.destination.latitude,
        longitude: data.destination.longitude
      },
      distance_km: data.distance_km,
      estimated_duration_minutes: data.estimated_duration_minutes,
      vehicle_type_id: data.vehicle_type_id,
      timestamp: data.timestamp,
      user_id: data.user_id
    };
    
    const fareEstimate = await calculateFareEstimate(fareParams);
    return NextResponse.json(fareEstimate);
  } catch (error: any) {
    if (process.env.NODE_ENV !== "production") {
      console.error('Error calculating fare estimate:', error);
    }
    return NextResponse.json(
      { error: `Failed to calculate fare estimate: ${error.message}` },
      { status: 500 }
    );
  }
} 
