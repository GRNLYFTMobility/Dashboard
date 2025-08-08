import { NextRequest, NextResponse } from 'next/server';
import { createRouteHandlerClient } from '@supabase/auth-helpers-nextjs';
import { cookies } from 'next/headers';
import { RideStatus } from '../../../../constants';
import { 
  assignDriverToRide, 
  validateServiceTypeMatch 
} from '../../../../services/dispatchService';
import {
  getGlobalDispatchConfig,
  getDispatchModeForRide
} from '../../../../services/dispatchSettingsService';

// Manually assign a driver to a ride
export async function POST(request: NextRequest) {
  try {
    const cookieStore = cookies();
    const supabase = createRouteHandlerClient({ cookies: () => cookieStore });
    
    // Get parameters from request
    const { rideId, driverId, forceMode = false } = await request.json();
    
    if (!rideId || !driverId) {
      return NextResponse.json(
        { error: 'Both ride ID and driver ID are required' },
        { status: 400 }
      );
    }
    
    // Authorize the request - check if user is admin or dispatcher
    const { data: { session } } = await supabase.auth.getSession();
    if (!session) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }
    
    const { data: userData } = await supabase
      .from('users')
      .select('role')
      .eq('email', session.user.email)
      .single();
    
    if (!userData || !['admin', 'super_admin', 'dispatcher'].includes(userData.role)) {
      return NextResponse.json({ error: 'Insufficient permissions' }, { status: 403 });
    }
    
    // Check global and ride-specific dispatch mode (unless force mode is specified)
    if (!forceMode) {
      const { data: globalConfig } = await getGlobalDispatchConfig();
      
      // If global mode is auto or smart, check if we're overriding with manual assignment
      if (globalConfig && ['auto', 'smart'].includes(globalConfig.global_dispatch_mode)) {
        // Check ride-specific effective dispatch mode
        const effectiveMode = await getDispatchModeForRide(rideId);
        
        // If ride is specifically set to auto or smart, show a warning
        if (['auto', 'smart'].includes(effectiveMode)) {
          if (process.env.NODE_ENV !== "production") {
      console.warn(`Manual assignment for ride ${rideId} overrides the current ${effectiveMode} dispatch mode`);
          }
          // We still allow the manual assignment, but log this override
          await supabase
            .from('admin_actions')
            .insert({
              action_type: 'dispatch_mode_override',
              admin_id: session.user.id,
              details: { 
                rideId, 
                driverId, 
                from_mode: effectiveMode, 
                to_mode: 'manual' 
              },
              created_at: new Date().toISOString()
            });
        }
      }
    }
    
    // Validate the ride exists and is in requested status
    const { data: ride, error: rideError } = await supabase
      .from('rides')
      .select('id, status')
      .eq('id', rideId)
      .eq('status', RideStatus.REQUESTED)
      .single();
    
    if (rideError || !ride) {
      return NextResponse.json(
        { error: 'Ride not found or not in requested status' },
        { status: 404 }
      );
    }
    
    // Validate the driver exists and is active
    const { data: driver, error: driverError } = await supabase
      .from('drivers')
      .select('id, status')
      .eq('id', driverId)
      .eq('status', 'active')
      .single();
    
    if (driverError || !driver) {
      return NextResponse.json(
        { error: 'Driver not found or not active' },
        { status: 404 }
      );
    }
    
    // Check service type compatibility
    const { isMatch, rideServiceType, driverServiceType, error: matchError } = 
      await validateServiceTypeMatch(rideId, driverId);
    
    if (matchError) {
      return NextResponse.json(
        { error: 'Error validating service types', details: matchError },
        { status: 500 }
      );
    }
    
    if (!isMatch) {
      return NextResponse.json(
        { 
          error: 'Service type mismatch', 
          details: `Ride requires ${rideServiceType} but driver provides ${driverServiceType}`
        },
        { status: 400 }
      );
    }
    
    // Assign the driver to the ride using the service
    const { success, error: assignError } = await assignDriverToRide(
      rideId, 
      driverId,
      session.user.id // Include admin ID for logging
    );
    
    if (!success) {
      return NextResponse.json(
        { error: 'Failed to assign driver', details: assignError },
        { status: 500 }
      );
    }
    
    return NextResponse.json({
      success: true,
      message: 'Driver successfully assigned to ride',
      ride: {
        id: rideId,
        driver_id: driverId,
        status: RideStatus.ACCEPTED
      }
    });
    
  } catch (error: any) {
    if (process.env.NODE_ENV !== "production") {
      console.error('Manual assignment error:', error);
    }
    return NextResponse.json(
      { error: 'Internal server error', details: error.message },
      { status: 500 }
    );
  }
} 
