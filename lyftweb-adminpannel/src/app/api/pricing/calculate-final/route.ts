import { NextRequest, NextResponse } from 'next/server';
import { calculateFinalFare } from '@/services/pricingService';
import { verifyAdminPermission } from '@/services/permissionService';

// POST /api/pricing/calculate-final - Calculate final fare for a completed ride
export async function POST(request: NextRequest) {
  try {
    // Check permission (typically driver app or admin would call this)
    const userId = request.headers.get('x-user-id');
    const hasPermission = await verifyAdminPermission(userId, 'pricing.create');
    
    if (!hasPermission) {
      return NextResponse.json(
        { error: 'Unauthorized. You do not have permission to calculate final fares.' },
        { status: 403 }
      );
    }
    
    const data = await request.json();
    
    // Validate required fields
    const requiredFields = [
      'ride_id',
      'actual_distance_km',
      'actual_duration_minutes'
    ];
    
    const missingFields = requiredFields.filter(field => !data[field]);
    
    if (missingFields.length > 0) {
      return NextResponse.json(
        { error: `Missing required fields: ${missingFields.join(', ')}` },
        { status: 400 }
      );
    }
    
    // Validate numeric fields
    if (typeof data.actual_distance_km !== 'number' || data.actual_distance_km <= 0) {
      return NextResponse.json(
        { error: 'actual_distance_km must be a positive number' },
        { status: 400 }
      );
    }
    
    if (typeof data.actual_duration_minutes !== 'number' || data.actual_duration_minutes <= 0) {
      return NextResponse.json(
        { error: 'actual_duration_minutes must be a positive number' },
        { status: 400 }
      );
    }
    
    // Optional waiting time
    let waitingTimeMinutes = 0;
    if (data.waiting_time_minutes !== undefined) {
      if (typeof data.waiting_time_minutes !== 'number' || data.waiting_time_minutes < 0) {
        return NextResponse.json(
          { error: 'waiting_time_minutes must be a non-negative number if provided' },
          { status: 400 }
        );
      }
      waitingTimeMinutes = data.waiting_time_minutes;
    }
    
    const finalFare = await calculateFinalFare(
      data.ride_id,
      data.actual_distance_km,
      data.actual_duration_minutes,
      waitingTimeMinutes
    );
    
    return NextResponse.json(finalFare);
  } catch (error: any) {
    if (process.env.NODE_ENV !== "production") {
      console.error('Error calculating final fare:', error);
    }
    return NextResponse.json(
      { error: `Failed to calculate final fare: ${error.message}` },
      { status: 500 }
    );
  }
} 
