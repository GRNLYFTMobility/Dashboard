import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';
import { corsMiddleware, handleOptionsRequest } from '../../cors-middleware';
import { getRecentBookings } from '../../../../services/dashboardService.server';

// Initialize Supabase client
const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!;
const supabaseKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!;
const supabase = createClient(supabaseUrl, supabaseKey);

// Handle OPTIONS request for CORS preflight
export const OPTIONS = (request: NextRequest) => {
  return handleOptionsRequest(request);
};

// GET /api/dashboard/recent-bookings
export const GET = corsMiddleware(async (request: NextRequest) => {
  try {
    // Parse query parameters
    const searchParams = request.nextUrl.searchParams;
    const timeRange = searchParams.get('timeRange') || 'week';
    const page = parseInt(searchParams.get('page') || '1', 10);
    const pageSize = parseInt(searchParams.get('pageSize') || '10', 10);
    const status = searchParams.get('status') || undefined;
    const city = searchParams.get('city') || undefined;
    
    // Get recent bookings with filters
    const { bookings, totalCount } = await getRecentBookings({
      timeRange: timeRange as any,
      page,
      pageSize,
      status,
      city
    });
    
    // Calculate total pages
    const totalPages = Math.ceil(totalCount / pageSize);
    
    // Return formatted response
    return NextResponse.json({
      bookings,
      totalCount,
      totalPages,
      page,
      pageSize
    });
  } catch (error: any) {
    if (process.env.NODE_ENV !== "production") {
      console.error('Error fetching recent bookings:', error);
    }
    return NextResponse.json(
      { error: 'Failed to fetch recent bookings', details: error.message },
      { status: 500 }
    );
  }
}); 
