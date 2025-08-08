import { NextRequest, NextResponse } from 'next/server';
import { createRouteHandlerClient } from '@supabase/auth-helpers-nextjs';
import { cookies } from 'next/headers';
import { 
  getBookings,
  createBooking,
  BookingFilters,
  BookingData
} from '../../../services/bookingService';

// GET - List bookings with filtering
export async function GET(request: NextRequest) {
  try {
    const cookieStore = cookies();
    const supabase = createRouteHandlerClient({ cookies: () => cookieStore });
    
    // Authorize the request
    const { data: { session } } = await supabase.auth.getSession();
    if (!session) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }
    
    // Check if user role has permission
    const { data: userData } = await supabase
      .from('users')
      .select('role')
      .eq('email', session.user.email)
      .single();
    
    const hasPermission = userData?.role && ['admin', 'super_admin', 'dispatcher', 'operator'].includes(userData.role);
    
    if (!hasPermission) {
      return NextResponse.json({ error: 'Insufficient permissions' }, { status: 403 });
    }
    
    // Get filter parameters from query string
    const searchParams = request.nextUrl.searchParams;
    const filters: BookingFilters = {
      status: searchParams.get('status') || undefined,
      rider_id: searchParams.get('rider_id') || undefined,
      driver_id: searchParams.get('driver_id') || undefined,
      service_type: searchParams.get('service_type') || undefined,
      start_date: searchParams.get('start_date') || undefined,
      end_date: searchParams.get('end_date') || undefined,
      dispatch_mode: searchParams.get('dispatch_mode') || undefined
    };
    
    // Fetch bookings with filters
    const { data, error } = await getBookings(filters);
    
    if (error) {
      return NextResponse.json(
        { error: 'Failed to fetch bookings', details: error },
        { status: 500 }
      );
    }
    
    return NextResponse.json({ bookings: data });
    
  } catch (error: any) {
    if (process.env.NODE_ENV !== "production") {
      console.error('Bookings fetch error:', error);
    }
    return NextResponse.json(
      { error: 'Internal server error', details: error.message },
      { status: 500 }
    );
  }
}

// POST - Create a new booking
export async function POST(request: NextRequest) {
  try {
    const cookieStore = cookies();
    const supabase = createRouteHandlerClient({ cookies: () => cookieStore });
    
    // Authorize the request
    const { data: { session } } = await supabase.auth.getSession();
    if (!session) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }
    
    // Check if user role has permission
    const { data: userData } = await supabase
      .from('users')
      .select('role')
      .eq('email', session.user.email)
      .single();
    
    const hasPermission = userData?.role && ['admin', 'super_admin', 'dispatcher'].includes(userData.role);
    
    if (!hasPermission) {
      return NextResponse.json({ error: 'Insufficient permissions' }, { status: 403 });
    }
    
    // Get booking data from request body
    const bookingData: BookingData = await request.json();
    
    // Validate required fields
    if (!bookingData.rider_id || !bookingData.service_type || !bookingData.status) {
      return NextResponse.json(
        { error: 'Missing required fields' },
        { status: 400 }
      );
    }
    
    // Create the booking
    const { data, error } = await createBooking(bookingData);
    
    if (error) {
      return NextResponse.json(
        { error: 'Failed to create booking', details: error },
        { status: 500 }
      );
    }
    
    return NextResponse.json({ 
      success: true,
      booking: data
    }, { status: 201 });
    
  } catch (error: any) {
    if (process.env.NODE_ENV !== "production") {
      console.error('Booking creation error:', error);
    }
    return NextResponse.json(
      { error: 'Internal server error', details: error.message },
      { status: 500 }
    );
  }
} 
