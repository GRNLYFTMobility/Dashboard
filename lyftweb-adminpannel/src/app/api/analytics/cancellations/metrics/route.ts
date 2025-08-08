import { NextRequest, NextResponse } from 'next/server';
import { getCancellationsMetrics, AnalyticsFilters } from '../../../../../services/analyticsService';

export async function GET(request: NextRequest) {
  try {
    // Parse query params
    const searchParams = request.nextUrl.searchParams;
    const timeRange = searchParams.get('timeRange') || 'today';
    const city = searchParams.get('city') || '';
    const serviceType = searchParams.get('serviceType') || '';
    
    // Apply filters
    const filters: AnalyticsFilters = {
      timeRange: timeRange as 'today' | 'week' | 'month' | 'year' | 'custom',
      city,
      serviceType,
    };
    
    const metrics = await getCancellationsMetrics(filters);
    
    return NextResponse.json(metrics);
  } catch (error) {
    if (process.env.NODE_ENV !== "production") {
      console.error('Error getting cancellations metrics:', error);
    }
    return NextResponse.json(
      { error: 'Failed to fetch cancellations metrics' },
      { status: 500 }
    );
  }
} 
