import { NextRequest, NextResponse } from 'next/server';
import { checkPermission } from '../../../services/permissionService';
import * as payoutService from '../../../services/driverPayoutService';

// Get generated payout reports with filtering
export async function GET(request: NextRequest) {
  try {
    // Check if user has permission
    const { allowed, error: permError } = await checkPermission(
      request,
      ['super_admin', 'admin', 'finance']
    );

    if (!allowed) {
      return NextResponse.json({ error: permError || 'Unauthorized' }, { status: 403 });
    }

    // Parse query parameters
    const searchParams = request.nextUrl.searchParams;
    const templateId = searchParams.get('template_id') || undefined;
    const reportType = searchParams.get('report_type') || undefined;
    const periodStart = searchParams.get('period_start') || undefined;
    const periodEnd = searchParams.get('period_end') || undefined;
    const generatedBy = searchParams.get('generated_by') || undefined;

    const filters = {
      template_id: templateId,
      report_type: reportType,
      period_start: periodStart,
      period_end: periodEnd,
      generated_by: generatedBy
    };

    const { data, error } = await payoutService.getGeneratedReports(filters);

    if (error) {
      return NextResponse.json({ error }, { status: 500 });
    }

    return NextResponse.json({ data });
  } catch (error: any) {
    if (process.env.NODE_ENV !== "production") {
      console.error('Error in payout reports API:', error);
    }
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

// Generate a new payout report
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

    // Validate required fields
    if (!body.template_id || !body.report_type) {
      return NextResponse.json({ 
        error: 'Template ID and report type are required' 
      }, { status: 400 });
    }

    if (!user?.id) {
      return NextResponse.json({ 
        error: 'User ID could not be determined' 
      }, { status: 400 });
    }

    // Set up report data
    const reportData = {
      template_id: body.template_id,
      report_type: body.report_type,
      period_start: body.period_start,
      period_end: body.period_end,
      filters: body.filters,
      generated_by: user.id
    };

    const { data, error, message } = await payoutService.generatePayoutReport(reportData);

    if (error) {
      return NextResponse.json({ error }, { status: 500 });
    }

    return NextResponse.json({
      success: true,
      message: message || 'Report generation initiated',
      data
    });
  } catch (error: any) {
    if (process.env.NODE_ENV !== "production") {
      console.error('Error generating payout report:', error);
    }
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
} 
