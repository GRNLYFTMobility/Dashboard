import { NextRequest, NextResponse } from 'next/server';
import { getDriverPerformanceMetrics, AnalyticsFilters } from '../../../../../services/analyticsService';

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
    
    const { averageRating } = await getDriverPerformanceMetrics(filters);
    
    return NextResponse.json({ averageRating });
  } catch (error) {
    if (process.env.NODE_ENV !== "production") {
      console.error('Error getting driver ratings:', error);
    }
    return NextResponse.json(
      { error: 'Failed to fetch driver ratings' },
      { status: 500 }
    );
  }
} 
