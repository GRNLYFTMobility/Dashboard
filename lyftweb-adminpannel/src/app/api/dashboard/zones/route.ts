import { NextRequest, NextResponse } from 'next/server';
import { getZones } from '../../../../services/dashboardService';

export async function GET(request: NextRequest) {
  try {
    const searchParams = request.nextUrl.searchParams;
    const cityId = searchParams.get('cityId') || undefined;
    
    const zones = await getZones(cityId);
    
    // Ensure we always return an array
    return NextResponse.json(Array.isArray(zones) ? zones : []);
  } catch (error) {
    if (process.env.NODE_ENV !== "production") {
      console.error('Error getting zones:', error);
    }
    return NextResponse.json(
      [], 
      { status: 200 }
    );
  }
} 
