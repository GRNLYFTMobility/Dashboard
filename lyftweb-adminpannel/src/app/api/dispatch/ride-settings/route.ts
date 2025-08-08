import { NextRequest, NextResponse } from 'next/server';
import { createRouteHandlerClient } from '@supabase/auth-helpers-nextjs';
import { cookies } from 'next/headers';
import { 
  getRideDispatchSettings, 
  saveRideDispatchSettings,
  getDispatchModeForRide,
  RideDispatchSettings
} from '../../../../services/dispatchSettingsService';

// Get dispatch settings for a specific ride
export async function GET(request: NextRequest) {
  try {
    const cookieStore = cookies();
    const supabase = createRouteHandlerClient({ cookies: () => cookieStore });
    
    // Get ride ID from query parameters
    const searchParams = request.nextUrl.searchParams;
    const rideId = searchParams.get('ride_id');
    
    if (!rideId) {
      return NextResponse.json(
        { error: 'Ride ID is required' },
        { status: 400 }
      );
    }
    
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
    
    const isAdminOrDispatcher = userData?.role && ['admin', 'super_admin', 'dispatcher'].includes(userData.role);
    
    if (!isAdminOrDispatcher) {
      return NextResponse.json({ error: 'Insufficient permissions' }, { status: 403 });
    }
    
    // Verify the ride exists
    const { data: ride, error: rideError } = await supabase
      .from('rides')
      .select('id, status')
      .eq('id', rideId)
      .single();
    
    if (rideError || !ride) {
      return NextResponse.json(
        { error: 'Ride not found' },
        { status: 404 }
      );
    }
    
    // Get ride dispatch settings
    const { data: settings, error: settingsError } = await getRideDispatchSettings(rideId);
    
    if (settingsError) {
      return NextResponse.json(
        { error: 'Failed to fetch ride dispatch settings', details: settingsError },
        { status: 500 }
      );
    }
    
    // Get the effective dispatch mode for this ride (considering hybrid rules)
    const effectiveMode = await getDispatchModeForRide(rideId);
    
    return NextResponse.json({
      settings,
      effective_mode: effectiveMode
    });
    
  } catch (error: any) {
    if (process.env.NODE_ENV !== "production") {
      console.error('Ride settings fetch error:', error);
    }
    return NextResponse.json(
      { error: 'Internal server error', details: error.message },
      { status: 500 }
    );
  }
}

// Update dispatch settings for a specific ride
export async function POST(request: NextRequest) {
  try {
    const cookieStore = cookies();
    const supabase = createRouteHandlerClient({ cookies: () => cookieStore });
    
    // Get parameters from request body
    const { 
      ride_id,
      dispatch_mode,
      priority_factor,
      max_distance_km
    } = await request.json();
    
    if (!ride_id) {
      return NextResponse.json(
        { error: 'Ride ID is required' },
        { status: 400 }
      );
    }
    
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
    
    const isAdminOrDispatcher = userData?.role && ['admin', 'super_admin', 'dispatcher'].includes(userData.role);
    
    if (!isAdminOrDispatcher) {
      return NextResponse.json({ error: 'Insufficient permissions' }, { status: 403 });
    }
    
    // Verify the ride exists
    const { data: ride, error: rideError } = await supabase
      .from('rides')
      .select('id, status')
      .eq('id', ride_id)
      .single();
    
    if (rideError || !ride) {
      return NextResponse.json(
        { error: 'Ride not found' },
        { status: 404 }
      );
    }
    
    // Prepare settings object
    const settings: RideDispatchSettings = {
      ride_id,
      dispatch_mode,
      priority_factor,
      max_distance_km
    };
    
    // Save ride dispatch settings
    const { success, error: saveError } = await saveRideDispatchSettings(settings);
    
    if (!success) {
      return NextResponse.json(
        { error: 'Failed to save ride dispatch settings', details: saveError },
        { status: 500 }
      );
    }
    
    // Get the updated settings
    const { data: updatedSettings } = await getRideDispatchSettings(ride_id);
    
    // Get the effective dispatch mode after the update
    const effectiveMode = await getDispatchModeForRide(ride_id);
    
    return NextResponse.json({
      success: true,
      settings: updatedSettings,
      effective_mode: effectiveMode
    });
    
  } catch (error: any) {
    if (process.env.NODE_ENV !== "production") {
      console.error('Ride settings update error:', error);
    }
    return NextResponse.json(
      { error: 'Internal server error', details: error.message },
      { status: 500 }
    );
  }
} 
