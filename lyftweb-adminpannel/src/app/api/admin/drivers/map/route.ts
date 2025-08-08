import { NextRequest, NextResponse } from 'next/server';
import { createServerClient } from '@supabase/ssr';
import { cookies } from 'next/headers';

export async function GET(request: NextRequest) {
  try {
    // Create server-side Supabase client
    const cookieStore = cookies();
    const supabase = createServerClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL!,
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
      {
        cookies: {
          get(name: string) {
            return cookieStore.get(name)?.value;
          },
        },
      }
    );
    
    // Verify user is authenticated and authorized
    const { data: { session } } = await supabase.auth.getSession();
    
    if (!session) {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 }
      );
    }
    
    // Check if user has admin permissions
    const { data: userData, error: userError } = await supabase
      .from('users')
      .select('role')
      .eq('id', session.user.id)
      .single();
      
    if (userError || !userData) {
      return NextResponse.json(
        { error: 'User not found' },
        { status: 404 }
      );
    }
    
    if (!['super_admin', 'admin', 'operations_manager'].includes(userData.role)) {
      return NextResponse.json(
        { error: 'Insufficient permissions' },
        { status: 403 }
      );
    }

    // Get optional status filter from URL
    const url = new URL(request.url);
    const status = url.searchParams.get('status');
    const onlineOnly = url.searchParams.get('online') === 'true';
    
    // Build query to get drivers with location data
    let query = supabase
      .from('drivers')
      .select(`
        id,
        full_name,
        status,
        is_online,
        current_location,
        service_type,
        rating,
        vehicle:vehicle_id (
          make,
          model,
          license_plate
        ),
        current_ride:rides!driver_id(
          id,
          status,
          pickup_address,
          dropoff_address
        )
      `);

    // Only fetch drivers with location data
    query = query.not('current_location', 'is', null);
    
    // Add filters if provided
    if (status) {
      query = query.eq('status', status);
    }
    
    if (onlineOnly) {
      query = query.eq('is_online', true);
    }
    
    // Execute query
    const { data, error } = await query;
    
    if (error) {
      return NextResponse.json(
        { error: error.message },
        { status: 500 }
      );
    }

    // Format the data for map display
    const driversWithLocation = data.filter(driver => driver.current_location);
    
    return NextResponse.json({
      drivers: driversWithLocation,
      total: driversWithLocation.length
    });
  } catch (error) {
    if (process.env.NODE_ENV !== "production") {
      console.error('Error fetching driver locations:', error);
    }
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
} 