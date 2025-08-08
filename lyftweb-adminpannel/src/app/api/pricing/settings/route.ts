import { NextRequest, NextResponse } from 'next/server';
import { getAllPricingSettingsForRegion } from '@/services/pricingService';
import { verifyAdminPermission } from '@/services/permissionService';

// GET /api/pricing/settings - Get all pricing settings for a region
export async function GET(request: NextRequest) {
  try {
    // Check admin permission
    const userId = request.headers.get('x-user-id');
    const hasPermission = await verifyAdminPermission(userId, 'pricing.read');
    
    if (!hasPermission) {
      return NextResponse.json(
        { error: 'Unauthorized. You do not have permission to view pricing settings.' },
        { status: 403 }
      );
    }
    
    // Get query parameters
    const url = new URL(request.url);
    const regionId = url.searchParams.get('region_id');
    
    // Validate required parameters
    if (!regionId) {
      return NextResponse.json(
        { error: 'Missing required query parameter: region_id' },
        { status: 400 }
      );
    }
    
    const settings = await getAllPricingSettingsForRegion(regionId);
    return NextResponse.json(settings);
  } catch (error: any) {
    if (process.env.NODE_ENV !== "production") {
      console.error('Error fetching pricing settings:', error);
    }
    return NextResponse.json(
      { error: `Failed to fetch pricing settings: ${error.message}` },
      { status: 500 }
    );
  }
} 
