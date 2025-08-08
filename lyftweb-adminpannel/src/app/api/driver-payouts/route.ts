import { NextRequest, NextResponse } from 'next/server';
import { createRouteHandlerClient } from '@supabase/auth-helpers-nextjs';
import { cookies } from 'next/headers';
import { 
  getDriverPayouts, 
  createDriverPayout,
  processBulkDriverPayouts,
  DriverPayoutFilters,
  DriverPayoutData
} from '../../../services/driverPayoutService';
import { checkPermission } from '../../../services/permissionService';

// GET - List driver payouts with filtering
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
    const driverId = searchParams.get('driver_id') || undefined;
    const status = searchParams.get('status') || undefined;
    const payoutMethod = searchParams.get('payout_method') || undefined;
    const startDate = searchParams.get('start_date') || undefined;
    const endDate = searchParams.get('end_date') || undefined;
    const cityId = searchParams.get('city_id') || undefined;
    const approvalStatus = searchParams.get('approval_status') || undefined;
    const payoutPeriod = searchParams.get('payout_period') || undefined;
    const page = parseInt(searchParams.get('page') || '1');
    const limit = parseInt(searchParams.get('limit') || '50');

    const filters = {
      driver_id: driverId,
      status,
      payout_method: payoutMethod,
      start_date: startDate,
      end_date: endDate,
      city_id: cityId,
      approval_status: approvalStatus,
      payout_period: payoutPeriod
    };

    const { data, error } = await getDriverPayouts(filters);

    if (error) {
      return NextResponse.json({ error }, { status: 500 });
    }

    // Simple pagination implementation
    const totalCount = data ? data.length : 0;
    const startIndex = (page - 1) * limit;
    const endIndex = startIndex + limit;
    const paginatedData = data ? data.slice(startIndex, endIndex) : [];

    return NextResponse.json({
      data: paginatedData,
      pagination: {
        total: totalCount,
        page,
        limit,
        pages: Math.ceil(totalCount / limit)
      }
    });
  } catch (error: any) {
    if (process.env.NODE_ENV !== "production") {
      console.error('Error in driver payout API:', error);
    }
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

// POST - Create a new driver payout
export async function POST(request: NextRequest) {
  try {
    // Check if user has permission
    const { allowed, user, error: permError } = await checkPermission(
      request,
      ['super_admin', 'admin', 'finance']
    );

    if (!allowed) {
      return NextResponse.json({ error: permError || 'Unauthorized' }, { status: 403 });
    }

    // Parse request body
    const body = await request.json();
    const payoutMethod = body.payout_method;
    const cityId = body.city_id;
    const startDate = body.start_date;
    const endDate = body.end_date;
    const requiresApproval = body.requires_approval !== false; // Default to true

    // Validate payoutMethod
    if (!payoutMethod) {
      return NextResponse.json({ error: 'Payout method is required' }, { status: 400 });
    }

    // Process bulk payouts
    const result = await processBulkDriverPayouts(
      payoutMethod,
      cityId,
      startDate,
      endDate,
      requiresApproval
    );

    if (!result.success) {
      return NextResponse.json({ error: result.message }, { status: 500 });
    }

    return NextResponse.json({
      success: true,
      message: result.message,
      data: result.data
    });
  } catch (error: any) {
    if (process.env.NODE_ENV !== "production") {
      console.error('Error processing bulk driver payouts:', error);
    }
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
} 
