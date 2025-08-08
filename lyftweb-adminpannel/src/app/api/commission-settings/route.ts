import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';
import { checkPermission } from '../../../services/permissionService';
import * as commissionService from '../../../services/commissionService';

// Create Supabase client
const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!;
const supabaseKey = process.env.SUPABASE_SERVICE_ROLE_KEY!;
const supabase = createClient(supabaseUrl, supabaseKey);

// Get all commission settings with optional filters
export async function GET(request: NextRequest) {
  try {
    // Check if user has permission
    const { allowed, error: permError } = await checkPermission(
      request,
      ['super_admin', 'admin', 'finance', 'dispatcher', 'operator']
    );

    if (!allowed) {
      return NextResponse.json({ error: permError || 'Unauthorized' }, { status: 403 });
    }

    // Parse query parameters
    const searchParams = request.nextUrl.searchParams;
    const cityId = searchParams.get('city_id') || undefined;
    const serviceType = searchParams.get('service_type') || undefined;
    const vehicleType = searchParams.get('vehicle_type') || undefined;
    const isActive = searchParams.has('is_active') ? searchParams.get('is_active') === 'true' : undefined;
    const effectiveDate = searchParams.get('effective_date') || undefined;

    const filters = {
      city_id: cityId,
      service_type: serviceType,
      vehicle_type: vehicleType,
      is_active: isActive,
      effective_date: effectiveDate
    };

    const { data, error } = await commissionService.getCityCommissionSettings(filters);

    if (error) {
      return NextResponse.json({ error }, { status: 500 });
    }

    return NextResponse.json({ data });
  } catch (error: any) {
    if (process.env.NODE_ENV !== "production") {
      console.error('Error in commission settings API:', error);
    }
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

// Create a new commission setting
export async function POST(request: NextRequest) {
  try {
    // Check if user has permission
    const { allowed, user, error: permError } = await checkPermission(
      request,
      ['super_admin', 'admin']
    );

    if (!allowed) {
      return NextResponse.json({ error: permError || 'Unauthorized' }, { status: 403 });
    }

    // Parse request body
    const body = await request.json();

    // Validate required fields
    const requiredFields = [
      'city_id', 'service_type', 'commission_percentage', 
      'base_fare', 'per_km_rate', 'per_minute_rate', 
      'minimum_fare', 'cancellation_fee', 'driver_cancellation_fee',
      'rider_cancellation_fee', 'waiting_charge_per_minute',
      'effective_from'
    ];

    for (const field of requiredFields) {
      if (!body[field] && body[field] !== 0) {
        return NextResponse.json({ error: `Missing required field: ${field}` }, { status: 400 });
      }
    }

    // Add user ID as created_by
    const settingData = {
      ...body,
      created_by: user?.id
    };

    const { data, error } = await commissionService.createCommissionSetting(settingData);

    if (error) {
      return NextResponse.json({ error }, { status: 500 });
    }

    return NextResponse.json({ data }, { status: 201 });
  } catch (error: any) {
    if (process.env.NODE_ENV !== "production") {
      console.error('Error in create commission setting API:', error);
    }
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
} 
