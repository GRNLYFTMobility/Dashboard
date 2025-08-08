import { NextRequest, NextResponse } from 'next/server';
import {
  getCampaignMetrics,
  upsertCampaignMetrics
} from '@/services/marketingCampaignService';
import { verifyAdminPermission } from '@/services/permissionService';

// GET /api/marketing/campaigns/[id]/metrics - Get metrics for a campaign
export async function GET(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const { id } = params;
    
    // Check for admin permission
    const userId = request.headers.get('x-user-id');
    const hasPermission = await verifyAdminPermission(userId, 'marketing.read');
    
    if (!hasPermission) {
      return NextResponse.json(
        { error: 'Unauthorized. You do not have permission to view campaign metrics.' },
        { status: 403 }
      );
    }
    
    // Get date range parameters from query string
    const url = new URL(request.url);
    const startDate = url.searchParams.get('start_date');
    const endDate = url.searchParams.get('end_date');
    
    const metrics = await getCampaignMetrics(id, startDate || undefined, endDate || undefined);
    
    return NextResponse.json({
      campaign_id: id,
      metrics
    });
  } catch (error: any) {
    if (process.env.NODE_ENV !== "production") {
      console.error(`Error fetching campaign metrics ${params.id}:`, error);
    }
    return NextResponse.json(
      { error: `Failed to fetch campaign metrics: ${error.message}` },
      { status: 500 }
    );
  }
}

// POST /api/marketing/campaigns/[id]/metrics - Add metrics for a campaign
export async function POST(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const { id } = params;
    
    // Check for admin permission
    const userId = request.headers.get('x-user-id');
    const hasPermission = await verifyAdminPermission(userId, 'marketing.update');
    
    if (!hasPermission) {
      return NextResponse.json(
        { error: 'Unauthorized. You do not have permission to add campaign metrics.' },
        { status: 403 }
      );
    }
    
    const data = await request.json();
    
    // Required fields validation
    if (!data.date) {
      return NextResponse.json(
        { error: 'Missing required field: date' },
        { status: 400 }
      );
    }
    
    // Validate date format
    try {
      new Date(data.date);
    } catch (e) {
      return NextResponse.json(
        { error: 'Invalid date format' },
        { status: 400 }
      );
    }
    
    // Add or update metrics
    const metric = await upsertCampaignMetrics(id, data.date, {
      impressions: data.impressions,
      clicks: data.clicks,
      conversions: data.conversions,
      redemptions: data.redemptions,
      revenue_generated: data.revenue_generated,
      cost: data.cost
    });
    
    if (!metric) {
      return NextResponse.json(
        { error: 'Failed to add or update metrics' },
        { status: 500 }
      );
    }
    
    return NextResponse.json({
      message: 'Campaign metrics added or updated successfully',
      metric
    });
  } catch (error: any) {
    if (process.env.NODE_ENV !== "production") {
      console.error(`Error adding campaign metrics ${params.id}:`, error);
    }
    return NextResponse.json(
      { error: `Failed to add campaign metrics: ${error.message}` },
      { status: 500 }
    );
  }
} 