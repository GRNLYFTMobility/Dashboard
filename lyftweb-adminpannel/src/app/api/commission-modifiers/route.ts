import { NextRequest, NextResponse } from 'next/server';
import { checkPermission } from '../../../services/permissionService';
import * as commissionService from '../../../services/commissionService';

// Get time-based commission modifiers with optional filters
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
    const isActive = searchParams.has('is_active') ? searchParams.get('is_active') === 'true' : undefined;
    const effectiveDate = searchParams.get('effective_date') || undefined;

    const filters = {
      city_id: cityId,
      service_type: serviceType,
      is_active: isActive,
      effective_date: effectiveDate
    };

    const { data, error } = await commissionService.getTimeCommissionModifiers(filters);

    if (error) {
      return NextResponse.json({ error }, { status: 500 });
    }

    return NextResponse.json({ data });
  } catch (error: any) {
    if (process.env.NODE_ENV !== "production") {
      console.error('Error in commission modifiers API:', error);
    }
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

// Create a new time-based commission modifier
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
      'city_id', 'service_type', 'name', 'day_of_week',
      'start_time', 'end_time', 'commission_multiplier',
      'fare_multiplier', 'effective_from'
    ];

    for (const field of requiredFields) {
      if (!body[field] && (field !== 'day_of_week' || !Array.isArray(body[field]))) {
        return NextResponse.json({ error: `Missing required field: ${field}` }, { status: 400 });
      }
    }

    // Validate time format
    if (!/^([0-1]?[0-9]|2[0-3]):[0-5][0-9](:[0-5][0-9])?$/.test(body.start_time) ||
        !/^([0-1]?[0-9]|2[0-3]):[0-5][0-9](:[0-5][0-9])?$/.test(body.end_time)) {
      return NextResponse.json({ error: 'Invalid time format. Use HH:MM or HH:MM:SS' }, { status: 400 });
    }

    // Validate day_of_week is an array of numbers 0-6
    if (!Array.isArray(body.day_of_week) || 
        !body.day_of_week.every((day: any) => typeof day === 'number' && day >= 0 && day <= 6)) {
      return NextResponse.json({ 
        error: 'day_of_week must be an array of numbers 0-6 (Sunday to Saturday)' 
      }, { status: 400 });
    }

    // Add user ID as created_by
    const modifierData = {
      ...body,
      created_by: user?.id
    };

    const { data, error } = await commissionService.createTimeModifier(modifierData);

    if (error) {
      return NextResponse.json({ error }, { status: 500 });
    }

    return NextResponse.json({ data }, { status: 201 });
  } catch (error: any) {
    if (process.env.NODE_ENV !== "production") {
      console.error('Error in create commission modifier API:', error);
    }
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
} 
