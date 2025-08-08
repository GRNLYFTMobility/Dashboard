import { NextRequest, NextResponse } from 'next/server';
import { getTopDrivers, DashboardFilters } from '../../../../services/dashboardService.server';

export async function GET(request: NextRequest) {
  try {
    // Parse query params for filtering and pagination
    const searchParams = request.nextUrl.searchParams;
    const timeRange = searchParams.get('timeRange') || 'week';
    const city = searchParams.get('city') || '';
    const page = searchParams.get('page') ? parseInt(searchParams.get('page') as string, 10) : 1;
    const pageSize = searchParams.get('pageSize') ? parseInt(searchParams.get('pageSize') as string, 10) : 10;
    const sortBy = searchParams.get('sortBy') || 'totalRides';
    
    // Apply filters
    const filters: DashboardFilters = {
      timeRange: timeRange as 'today' | 'week' | 'month' | 'year',
      city,
      page,
      pageSize
    };
    
    const { drivers, totalCount } = await getTopDrivers(filters);
    
    // Sort by the specified field if needed
    if (sortBy === 'rating') {
      drivers.sort((a, b) => b.rating - a.rating);
    } else if (sortBy === 'name') {
      drivers.sort((a, b) => a.name.localeCompare(b.name));
    }
    // Default sorting is by totalRides which is already done in the service
    
    return NextResponse.json({
      drivers,
      totalCount,
      page,
      pageSize,
      totalPages: Math.ceil(totalCount / pageSize)
    });
  } catch (error) {
    if (process.env.NODE_ENV !== "production") {
      console.error('Error fetching top drivers:', error);
    }
    return NextResponse.json(
      { error: 'Failed to fetch top drivers' },
      { status: 500 }
    );
  }
} 
