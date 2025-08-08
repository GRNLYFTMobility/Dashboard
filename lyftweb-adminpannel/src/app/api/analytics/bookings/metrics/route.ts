import { NextRequest, NextResponse } from 'next/server';
import { getBookingsMetrics, AnalyticsFilters } from '../../../../../services/analyticsService';

export async function GET(request: NextRequest) {
  try {
    // Parse query params
    const searchParams = request.nextUrl.searchParams;
    const timeRange = searchParams.get('timeRange') || 'today';
    const city = searchParams.get('city') || '';
    const serviceType = searchParams.get('serviceType') || '';
    const status = searchParams.get('status') || '';
    
    // Apply filters
    const filters: AnalyticsFilters = {
      timeRange: timeRange as 'today' | 'week' | 'month' | 'year' | 'custom',
      city,
      serviceType,
      status,
    };
    
    const metrics = await getBookingsMetrics(filters);
    
    return NextResponse.json(metrics);
  } catch (error) {
    if (process.env.NODE_ENV !== "production") {
      console.error('Error getting bookings metrics:', error);
    }
    return NextResponse.json(
      { error: 'Failed to fetch bookings metrics' },
      { status: 500 }
    );
  }
} 