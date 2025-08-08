import { NextRequest, NextResponse } from 'next/server';
import { createServerClient } from '@supabase/ssr';
import { cookies } from 'next/headers';

// Get driver status
export async function GET(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const { id } = params;
    
    if (!id) {
      return NextResponse.json(
        { error: 'Driver ID is required' },
        { status: 400 }
      );
    }
    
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
    
    if (!['super_admin', 'admin', 'operations_manager', 'support_agent', 'dispatcher'].includes(userData.role)) {
      return NextResponse.json(
        { error: 'Insufficient permissions' },
        { status: 403 }
      );
    }
    
    // Fetch driver status
    const { data: driver, error } = await supabase
      .from('drivers')
      .select('id, is_online, status, last_online_at, current_ride_id')
      .eq('id', id)
      .single();
      
    if (error) {
      return NextResponse.json(
        { error: error.message },
        { status: 500 }
      );
    }
    
    if (!driver) {
      return NextResponse.json(
        { error: 'Driver not found' },
        { status: 404 }
      );
    }
    
    // Get driver location if online
    let location = null;
    if (driver.is_online) {
      const { data: locationData, error: locationError } = await supabase
        .from('driver_locations')
        .select('*')
        .eq('driver_id', id)
        .order('updated_at', { ascending: false })
        .limit(1)
        .single();
        
      if (!locationError && locationData) {
        location = locationData;
      }
    }
    
    // Get current ride if any
    let currentRide = null;
    if (driver.current_ride_id) {
      const { data: rideData, error: rideError } = await supabase
        .from('rides')
        .select(`
          id,
          status,
          service_type,
          rider_id,
          rider:rider_id (
            id,
            full_name,
            phone
          ),
          pickup:pickup_location_id (
            address,
            lat,
            lng
          ),
          dropoff:dropoff_location_id (
            address,
            lat,
            lng
          ),
          created_at,
          accepted_at
        `)
        .eq('id', driver.current_ride_id)
        .single();
        
      if (!rideError && rideData) {
        currentRide = rideData;
      }
    }
    
    return NextResponse.json({
      status: driver.status,
      is_online: driver.is_online,
      last_online_at: driver.last_online_at,
      current_ride: currentRide,
      location
    });
  } catch (error) {
    if (process.env.NODE_ENV !== "production") {
      console.error('Error fetching driver status:', error);
    }
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}

// Update driver status (online/offline)
export async function PATCH(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const { id } = params;
    
    if (!id) {
      return NextResponse.json(
        { error: 'Driver ID is required' },
        { status: 400 }
      );
    }
    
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
    
    // Parse request body
    const { is_online, location } = await request.json();
    
    if (is_online === undefined) {
      return NextResponse.json(
        { error: 'Online status is required' },
        { status: 400 }
      );
    }
    
    // Check if driver exists and is active
    const { data: existingDriver, error: checkError } = await supabase
      .from('drivers')
      .select('id, status, is_verified, is_online')
      .eq('id', id)
      .single();
      
    if (checkError || !existingDriver) {
      return NextResponse.json(
        { error: 'Driver not found' },
        { status: 404 }
      );
    }
    
    // Only allow active drivers to be online
    if (is_online && existingDriver.status !== 'active') {
      return NextResponse.json(
        { error: 'Only active drivers can be set to online status' },
        { status: 400 }
      );
    }
    
    // Update driver status
    const updateData: any = {
      is_online,
      updated_at: new Date().toISOString()
    };
    
    // Set last_online_at if toggling status
    if (is_online) {
      updateData.last_online_at = new Date().toISOString();
    }
    
    const { data: updatedDriver, error } = await supabase
      .from('drivers')
      .update(updateData)
      .eq('id', id)
      .select()
      .single();
      
    if (error) {
      return NextResponse.json(
        { error: error.message },
        { status: 500 }
      );
    }
    
    // If location data is provided and driver is online, update location
    if (is_online && location && location.lat && location.lng) {
      await supabase
        .from('driver_locations')
        .insert({
          driver_id: id,
          lat: location.lat,
          lng: location.lng,
          accuracy: location.accuracy || null,
          heading: location.heading || null,
          speed: location.speed || null,
          updated_at: new Date().toISOString(),
          updated_by: session.user.id
        });
    }
    
    // Log the action
    await supabase
      .from('admin_activity_logs')
      .insert({
        user_id: session.user.id,
        action: is_online ? 'driver_set_online' : 'driver_set_offline',
        resource_type: 'driver',
        resource_id: id,
        details: {
          previous_status: existingDriver.is_online ? 'online' : 'offline',
          new_status: is_online ? 'online' : 'offline',
          location: location ? { lat: location.lat, lng: location.lng } : null
        },
      });
    
    return NextResponse.json({
      success: true,
      status: is_online ? 'online' : 'offline',
      driver: updatedDriver
    });
  } catch (error) {
    if (process.env.NODE_ENV !== "production") {
      console.error('Error updating driver status:', error);
    }
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
} 