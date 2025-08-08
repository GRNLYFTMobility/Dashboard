import { NextRequest, NextResponse } from 'next/server';
import { applyPromoCode } from '@/services/promoCodeService';

// POST /api/promo-codes/apply - Apply a promo code to a ride
export async function POST(request: NextRequest) {
  try {
    const data = await request.json();
    
    // Validate required fields
    const requiredFields = ['code', 'userId', 'userType', 'rideId', 'rideValue'];
    const missingFields = requiredFields.filter(field => !data[field]);
    
    if (missingFields.length > 0) {
      return NextResponse.json(
        { error: `Missing required fields: ${missingFields.join(', ')}` },
        { status: 400 }
      );
    }
    
    // Validate userType
    if (!['driver', 'rider'].includes(data.userType)) {
      return NextResponse.json(
        { error: 'User type must be either "driver" or "rider"' },
        { status: 400 }
      );
    }
    
    // Validate rideValue
    if (typeof data.rideValue !== 'number' || data.rideValue < 0) {
      return NextResponse.json(
        { error: 'Ride value must be a non-negative number' },
        { status: 400 }
      );
    }
    
    const result = await applyPromoCode({
      code: data.code,
      userId: data.userId,
      userType: data.userType,
      rideId: data.rideId,
      rideValue: data.rideValue,
      rideType: data.rideType,
    });
    
    return NextResponse.json(result);
  } catch (error: any) {
    if (process.env.NODE_ENV !== "production") {
      console.error('Error applying promo code:', error);
    }
    return NextResponse.json(
      { error: `Failed to apply promo code: ${error.message}` },
      { status: 500 }
    );
  }
} 
