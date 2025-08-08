import { NextRequest, NextResponse } from 'next/server';
import { checkPermission } from '../../../../services/permissionService';
import * as payoutService from '../../../../services/driverPayoutService';

// Get report templates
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

    const { data, error } = await payoutService.getReportTemplates();

    if (error) {
      return NextResponse.json({ error }, { status: 500 });
    }

    return NextResponse.json({ data });
  } catch (error: any) {
    if (process.env.NODE_ENV !== "production") {
      console.error('Error in report templates API:', error);
    }
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

// Create a new report template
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
    if (!body.name || !body.format || !body.included_fields) {
      return NextResponse.json({ 
        error: 'Name, format, and included fields are required' 
      }, { status: 400 });
    }

    if (!user?.id) {
      return NextResponse.json({ 
        error: 'User ID could not be determined' 
      }, { status: 400 });
    }

    // Set up template data
    const templateData = {
      name: body.name,
      description: body.description,
      format: body.format,
      included_fields: body.included_fields,
      created_by: user.id,
      is_active: body.is_active !== false // Default to true
    };

    const { data, error } = await payoutService.createReportTemplate(templateData);

    if (error) {
      return NextResponse.json({ error }, { status: 500 });
    }

    return NextResponse.json({
      success: true,
      message: 'Report template created',
      data
    });
  } catch (error: any) {
    if (process.env.NODE_ENV !== "production") {
      console.error('Error creating report template:', error);
    }
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
} 
