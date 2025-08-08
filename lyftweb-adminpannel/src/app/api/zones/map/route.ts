import { NextRequest, NextResponse } from 'next/server';
import { getZonesForMap } from '@/services/zoneService';

// GET /api/zones/map - Get zones optimized for map display
export async function GET(request: NextRequest) {
  try {
    // Parse query parameters
    const url = new URL(request.url);
    const regionId = url.searchParams.get('region_id') || undefined;
    
    // This endpoint can be public or authenticated depending on your app's requirements
    // For public access, we don't check permissions here
    
    const zones = await getZonesForMap(regionId);
    return NextResponse.json(zones);
  } catch (error: any) {
    if (process.env.NODE_ENV !== "production") {
      console.error('Error fetching zones for map:', error);
    }
    return NextResponse.json(
      { error: `Failed to fetch zones for map: ${error.message}` },
      { status: 500 }
    );
  }
} 
