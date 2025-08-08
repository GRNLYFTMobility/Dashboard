import { NextRequest, NextResponse } from 'next/server';
import { 
  createCampaign,
  getMarketingCampaigns,
  getCampaignTypes
} from '@/services/marketingCampaignService';
import { verifyAdminPermission } from '@/services/permissionService';

// GET /api/marketing/campaigns - Get all marketing campaigns
export async function GET(request: NextRequest) {
  try {
    // Check for admin permission (you should implement proper authentication)
    const userId = request.headers.get('x-user-id');
    const hasPermission = await verifyAdminPermission(userId, 'marketing.read');
    
    if (!hasPermission) {
      return NextResponse.json(
        { error: 'Unauthorized. You do not have permission to view marketing campaigns.' },
        { status: 403 }
      );
    }
    
    // Get filter parameters from query string
    const url = new URL(request.url);
    const isActive = url.searchParams.get('is_active');
    const status = url.searchParams.get('status');
    const campaignTypeId = url.searchParams.get('campaign_type_id');
    const targetAudience = url.searchParams.get('target_audience');
    
    const filters: any = {};
    if (isActive !== null) {
      filters.is_active = isActive === 'true';
    }
    if (status) {
      filters.status = status;
    }
    if (campaignTypeId) {
      filters.campaign_type_id = campaignTypeId;
    }
    if (targetAudience) {
      filters.target_audience = targetAudience;
    }
    
    // Get campaign types as well
    const [campaigns, campaignTypes] = await Promise.all([
      getMarketingCampaigns(filters),
      getCampaignTypes()
    ]);
    
    return NextResponse.json({
      campaigns,
      campaign_types: campaignTypes
    });
  } catch (error: any) {
    if (process.env.NODE_ENV !== "production") {
      console.error('Error fetching marketing campaigns:', error);
    }
    return NextResponse.json(
      { error: `Failed to fetch marketing campaigns: ${error.message}` },
      { status: 500 }
    );
  }
}

// POST /api/marketing/campaigns - Create a new marketing campaign
export async function POST(request: NextRequest) {
  try {
    // Check for admin permission
    const userId = request.headers.get('x-user-id');
    const hasPermission = await verifyAdminPermission(userId, 'marketing.create');
    
    if (!hasPermission) {
      return NextResponse.json(
        { error: 'Unauthorized. You do not have permission to create marketing campaigns.' },
        { status: 403 }
      );
    }
    
    // Parse request body
    const data = await request.json();
    
    // Required fields validation
    const requiredFields = ['name', 'campaign_type_id', 'target_audience', 'start_date', 'end_date', 'created_by'];
    const missingFields = requiredFields.filter(field => !data[field]);
    
    if (missingFields.length > 0) {
      return NextResponse.json(
        { error: `Missing required fields: ${missingFields.join(', ')}` },
        { status: 400 }
      );
    }
    
    // Additional validations
    if (data.target_audience && !['rider', 'driver', 'both'].includes(data.target_audience)) {
      return NextResponse.json(
        { error: 'Target audience must be either "rider", "driver", or "both"' },
        { status: 400 }
      );
    }
    
    // Verify that valid dates are in correct format and end_date is after start_date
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
    
    // Create the campaign
    const campaign = await createCampaign(data);
    
    if (!campaign) {
      return NextResponse.json(
        { error: 'Failed to create marketing campaign' },
        { status: 500 }
      );
    }
    
    return NextResponse.json({
      message: 'Marketing campaign created successfully',
      campaign
    });
  } catch (error: any) {
    if (process.env.NODE_ENV !== "production") {
      console.error('Error creating marketing campaign:', error);
    }
    return NextResponse.json(
      { error: `Failed to create marketing campaign: ${error.message}` },
      { status: 500 }
    );
  }
} 
