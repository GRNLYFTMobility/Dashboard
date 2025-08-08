import { NextRequest, NextResponse } from 'next/server';
import { getRecentActivities, DashboardFilters } from '../../../../services/dashboardService.server';

export async function GET(request: NextRequest) {
  try {
    // Parse query params for filtering and pagination
    const searchParams = request.nextUrl.searchParams;
    const timeRange = searchParams.get('timeRange') || 'today';
    const city = searchParams.get('city') || '';
    const zone = searchParams.get('zone') || '';
    const page = searchParams.get('page') ? parseInt(searchParams.get('page') as string, 10) : 1;
    const pageSize = searchParams.get('pageSize') ? parseInt(searchParams.get('pageSize') as string, 10) : 10;
    const activityType = searchParams.get('activityType') || '';
    
    // Apply filters
    const filters: DashboardFilters = {
      timeRange: timeRange as 'today' | 'week' | 'month' | 'year',
      city,
      zone,
      page,
      pageSize
    };
    
    const { activities, totalCount } = await getRecentActivities(filters);
    
    // Filter by activity type if specified
    const filteredActivities = activityType
      ? activities.filter(activity => activity.type === activityType)
      : activities;
    
    return NextResponse.json({
      activities: filteredActivities,
      totalCount: filteredActivities.length,
      page,
      pageSize,
      totalPages: Math.ceil(filteredActivities.length / pageSize)
    });
  } catch (error) {
    if (process.env.NODE_ENV !== "production") {
      console.error('Error fetching recent activities:', error);
    }
    return NextResponse.json(
      { error: 'Failed to fetch recent activities' },
      { status: 500 }
    );
  }
} 
