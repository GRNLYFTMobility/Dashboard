import { NextRequest, NextResponse } from 'next/server';
import { checkPermission } from '../../../services/permissionService';
import * as commissionService from '../../../services/commissionService';

// Get driver bonus rules with optional filtering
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
    const isActive = searchParams.has('is_active') ? searchParams.get('is_active') === 'true' : undefined;
    const effectiveDate = searchParams.get('effective_date') || undefined;

    const filters = {
      city_id: cityId,
      is_active: isActive,
      effective_date: effectiveDate
    };

    const { data, error } = await commissionService.getDriverBonusRules(filters);

    if (error) {
      return NextResponse.json({ error }, { status: 500 });
    }

    return NextResponse.json({ data });
  } catch (error: any) {
    if (process.env.NODE_ENV !== "production") {
      console.error('Error in driver bonus rules API:', error);
    }
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

// Create a new driver bonus rule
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
      'city_id', 'name', 'rule_type', 'threshold_value',
      'bonus_amount', 'time_period', 'effective_from'
    ];

    for (const field of requiredFields) {
      if (!body[field] && body[field] !== 0) {
        return NextResponse.json({ error: `Missing required field: ${field}` }, { status: 400 });
      }
    }

    // Validate rule_type
    const validRuleTypes = ['ride_count', 'earnings_target', 'acceptance_rate', 'rating_threshold', 'custom'];
    if (!validRuleTypes.includes(body.rule_type)) {
      return NextResponse.json({ 
        error: `Invalid rule_type. Must be one of: ${validRuleTypes.join(', ')}` 
      }, { status: 400 });
    }

    // Validate time_period
    const validTimePeriods = ['daily', 'weekly', 'monthly', 'custom'];
    if (!validTimePeriods.includes(body.time_period)) {
      return NextResponse.json({ 
        error: `Invalid time_period. Must be one of: ${validTimePeriods.join(', ')}` 
      }, { status: 400 });
    }

    // If custom period, validate custom_period_days
    if (body.time_period === 'custom' && !body.custom_period_days) {
      return NextResponse.json({ 
        error: 'custom_period_days is required when time_period is custom' 
      }, { status: 400 });
    }

    // Add user ID as created_by
    const ruleData = {
      ...body,
      created_by: user?.id
    };

    const { data, error } = await commissionService.createBonusRule(ruleData);

    if (error) {
      return NextResponse.json({ error }, { status: 500 });
    }

    return NextResponse.json({ data }, { status: 201 });
  } catch (error: any) {
    if (process.env.NODE_ENV !== "production") {
      console.error('Error in create bonus rule API:', error);
    }
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
} 
