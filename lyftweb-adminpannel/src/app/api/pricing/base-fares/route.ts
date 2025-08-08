import { NextRequest, NextResponse } from 'next/server';
import { upsertBaseFare, getBaseFare } from '@/services/pricingService';
import { verifyAdminPermission } from '@/services/permissionService';

// POST /api/pricing/base-fares - Create or update a base fare
export async function POST(request: NextRequest) {
  try {
    // Check admin permission
    const userId = request.headers.get('x-user-id');
    const hasPermission = await verifyAdminPermission(userId, 'pricing.create');
    
    if (!hasPermission) {
      return NextResponse.json(
        { error: 'Unauthorized. You do not have permission to modify base fares.' },
        { status: 403 }
      );
    }
    
    const data = await request.json();
    
    // Validate required fields
    const requiredFields = [
      'vehicle_type_id', 
      'region_id', 
      'base_amount', 
      'per_km_rate', 
      'per_minute_rate', 
      'minimum_fare', 
      'cancellation_fee',
      'waiting_charge_per_minute'
    ];
    
    const missingFields = requiredFields.filter(field => data[field] === undefined);
    
    if (missingFields.length > 0) {
      return NextResponse.json(
        { error: `Missing required fields: ${missingFields.join(', ')}` },
        { status: 400 }
      );
    }
    
    // Validate numeric fields
    const numericFields = [
      'base_amount', 
      'per_km_rate', 
      'per_minute_rate', 
      'minimum_fare', 
      'cancellation_fee',
      'waiting_charge_per_minute'
    ];
    
    for (const field of numericFields) {
      if (typeof data[field] !== 'number' || data[field] < 0) {
        return NextResponse.json(
          { error: `${field} must be a non-negative number` },
          { status: 400 }
        );
      }
    }
    
    const baseFare = await upsertBaseFare({
      vehicle_type_id: data.vehicle_type_id,
      region_id: data.region_id,
      base_amount: data.base_amount,
      per_km_rate: data.per_km_rate,
      per_minute_rate: data.per_minute_rate,
      minimum_fare: data.minimum_fare,
      cancellation_fee: data.cancellation_fee,
      waiting_charge_per_minute: data.waiting_charge_per_minute,
      is_active: data.is_active !== undefined ? data.is_active : true
    });
    
    return NextResponse.json(baseFare, { status: 201 });
  } catch (error: any) {
    if (process.env.NODE_ENV !== "production") {
      console.error('Error creating/updating base fare:', error);
    }
    return NextResponse.json(
      { error: `Failed to create/update base fare: ${error.message}` },
      { status: 500 }
    );
  }
}

// GET /api/pricing/base-fares - Get a base fare by vehicle type and region
export async function GET(request: NextRequest) {
  try {
    // Check admin permission (can be relaxed for fare estimation needs)
    const userId = request.headers.get('x-user-id');
    const hasPermission = await verifyAdminPermission(userId, 'pricing.read');
    
    if (!hasPermission) {
      return NextResponse.json(
        { error: 'Unauthorized. You do not have permission to view base fares.' },
        { status: 403 }
      );
    }
    
    // Get query parameters
    const url = new URL(request.url);
    const vehicleTypeId = url.searchParams.get('vehicle_type_id');
    const regionId = url.searchParams.get('region_id');
    
    // Validate required query parameters
    if (!vehicleTypeId || !regionId) {
      return NextResponse.json(
        { error: 'Missing required query parameters: vehicle_type_id and region_id are required' },
        { status: 400 }
      );
    }
    
    const baseFare = await getBaseFare(vehicleTypeId, regionId);
    return NextResponse.json(baseFare);
  } catch (error: any) {
    if (process.env.NODE_ENV !== "production") {
      console.error('Error fetching base fare:', error);
    }
    return NextResponse.json(
      { error: `Failed to fetch base fare: ${error.message}` },
      { status: 500 }
    );
  }
} 
