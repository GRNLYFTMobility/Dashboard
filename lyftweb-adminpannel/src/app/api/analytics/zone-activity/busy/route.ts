import { NextRequest, NextResponse } from 'next/server';
import { getZoneActivityMetrics, AnalyticsFilters } from '../../../../../services/analyticsService';

export async function GET(request: NextRequest) {
  try {
    // Parse query params
    const searchParams = request.nextUrl.searchParams;
    const timeRange = searchParams.get('timeRange') || 'today';
    const city = searchParams.get('city') || '';
    const limit = searchParams.get('limit') ? parseInt(searchParams.get('limit') as string, 10) : 10;
    const page = searchParams.get('page') ? parseInt(searchParams.get('page') as string, 10) : 1;
    const pageSize = searchParams.get('pageSize') ? parseInt(searchParams.get('pageSize') as string, 10) : limit;
    
    // Apply filters
    const filters: AnalyticsFilters = {
      timeRange: timeRange as 'today' | 'week' | 'month' | 'year' | 'custom',
      city,
      page,
      pageSize,
    };
    
    const { zones, totalZones } = await getZoneActivityMetrics(filters);
    
    return NextResponse.json({
      zones,
      totalZones
    });
  } catch (error) {
    if (process.env.NODE_ENV !== "production") {
      console.error('Error getting busy zones:', error);
    }
    return NextResponse.json(
      { error: 'Failed to fetch busy zones' },
      { status: 500 }
    );
  }
} 
