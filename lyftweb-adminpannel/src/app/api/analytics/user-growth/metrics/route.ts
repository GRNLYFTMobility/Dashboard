import { NextRequest, NextResponse } from 'next/server';
import { getUserGrowthMetrics, AnalyticsFilters } from '../../../../../services/analyticsService';

export async function GET(request: NextRequest) {
  try {
    // Parse query params
    const searchParams = request.nextUrl.searchParams;
    const timeRange = searchParams.get('timeRange') || 'today';
    const city = searchParams.get('city') || '';
    
    // Apply filters
    const filters: AnalyticsFilters = {
      timeRange: timeRange as 'today' | 'week' | 'month' | 'year' | 'custom',
      city,
    };
    
    const metrics = await getUserGrowthMetrics(filters);
    
    return NextResponse.json(metrics);
  } catch (error) {
    if (process.env.NODE_ENV !== "production") {
      console.error('Error getting user growth metrics:', error);
    }
    return NextResponse.json(
      { error: 'Failed to fetch user growth metrics' },
      { status: 500 }
    );
  }
} 
