import { NextRequest, NextResponse } from 'next/server';
import { getDriverPerformanceMetrics, AnalyticsFilters } from '../../../../../services/analyticsService';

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
    
    const { drivers, totalDrivers } = await getDriverPerformanceMetrics(filters);
    
    return NextResponse.json({
      drivers,
      totalDrivers
    });
  } catch (error) {
    if (process.env.NODE_ENV !== "production") {
      console.error('Error getting top drivers:', error);
    }
    return NextResponse.json(
      { error: 'Failed to fetch top drivers' },
      { status: 500 }
    );
  }
} 
