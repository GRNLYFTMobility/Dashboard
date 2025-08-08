import { NextRequest, NextResponse } from 'next/server';
import {
  getCampaignById,
  updateCampaign,
  changeCampaignStatus,
  updateCampaignTargeting,
  upsertCampaignMetrics
} from '@/services/marketingCampaignService';
import { verifyAdminPermission } from '@/services/permissionService';

// GET /api/marketing/campaigns/[id] - Get a single campaign by ID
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
        { error: 'Unauthorized. You do not have permission to view marketing campaigns.' },
        { status: 403 }
      );
    }
    
    const campaignData = await getCampaignById(id);
    
    if (!campaignData) {
      return NextResponse.json(
        { error: 'Campaign not found' },
        { status: 404 }
      );
    }
    
    return NextResponse.json(campaignData);
  } catch (error: any) {
    if (process.env.NODE_ENV !== "production") {
      console.error(`Error fetching campaign ${params.id}:`, error);
    }
    return NextResponse.json(
      { error: `Failed to fetch campaign: ${error.message}` },
      { status: 500 }
    );
  }
}

// PATCH /api/marketing/campaigns/[id] - Update a campaign
export async function PATCH(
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
        { error: 'Unauthorized. You do not have permission to update marketing campaigns.' },
        { status: 403 }
      );
    }
    
    const data = await request.json();
    
    // Verify valid dates if provided
    if (data.start_date && data.end_date) {
      try {
        const startDate = new Date(data.start_date);
        const endDate = new Date(data.end_date);
        
        if (endDate <= startDate) {
          return NextResponse.json(
            { error: 'End date must be after start date' },
            { status: 400 }
          );
        }
      } catch (e) {
        return NextResponse.json(
          { error: 'Invalid date format' },
          { status: 400 }
        );
      }
    }
    
    // Update targeting criteria if provided
    if (data.targeting_criteria) {
      const targetingSuccess = await updateCampaignTargeting(id, data.targeting_criteria);
      if (!targetingSuccess) {
        return NextResponse.json(
          { error: 'Failed to update targeting criteria' },
          { status: 500 }
        );
      }
      
      // Remove from update data
      delete data.targeting_criteria;
    }
    
    // Update metrics if provided
    if (data.metrics) {
      for (const metric of data.metrics) {
        await upsertCampaignMetrics(id, metric.date, metric);
      }
      
      // Remove from update data
      delete data.metrics;
    }
    
    // Update campaign data
    const updatedCampaign = await updateCampaign({
      id,
      ...data
    });
    
    if (!updatedCampaign) {
      return NextResponse.json(
        { error: 'Failed to update campaign' },
        { status: 500 }
      );
    }
    
    return NextResponse.json({
      message: 'Campaign updated successfully',
      campaign: updatedCampaign
    });
  } catch (error: any) {
    if (process.env.NODE_ENV !== "production") {
      console.error(`Error updating campaign ${params.id}:`, error);
    }
    return NextResponse.json(
      { error: `Failed to update campaign: ${error.message}` },
      { status: 500 }
    );
  }
}

// PUT /api/marketing/campaigns/[id]/status - Update campaign status
export async function PUT(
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
        { error: 'Unauthorized. You do not have permission to update marketing campaigns.' },
        { status: 403 }
      );
    }
    
    const data = await request.json();
    
    if (!data.status) {
      return NextResponse.json(
        { error: 'Status update requires status field' },
        { status: 400 }
      );
    }
    
    // Validate status
    const validStatuses = ['draft', 'scheduled', 'active', 'paused', 'completed', 'cancelled'];
    if (!validStatuses.includes(data.status)) {
      return NextResponse.json(
        { error: `Invalid status. Must be one of: ${validStatuses.join(', ')}` },
        { status: 400 }
      );
    }
    
    const updatedCampaign = await changeCampaignStatus(
      id, 
      data.status, 
      userId || 'unknown'
    );
    
    if (!updatedCampaign) {
      return NextResponse.json(
        { error: 'Failed to update campaign status' },
        { status: 500 }
      );
    }
    
    return NextResponse.json({
      message: 'Campaign status updated successfully',
      campaign: updatedCampaign
    });
  } catch (error: any) {
    if (process.env.NODE_ENV !== "production") {
      console.error(`Error updating campaign status ${params.id}:`, error);
    }
    return NextResponse.json(
      { error: `Failed to update campaign status: ${error.message}` },
      { status: 500 }
    );
  }
} 