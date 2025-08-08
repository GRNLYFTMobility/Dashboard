import { NextRequest, NextResponse } from 'next/server';
import { createRouteHandlerClient } from '@supabase/auth-helpers-nextjs';
import { cookies } from 'next/headers';
import { RideStatus } from '../../../../constants';
import { 
  findNearbyDrivers, 
  selectBestDriver, 
  assignDriverToRide 
} from '../../../../services/dispatchService';
import {
  getGlobalDispatchConfig,
  getDispatchModeForRide
} from '../../../../services/dispatchSettingsService';

// Auto-assign drivers to rides based on matching algorithm
export async function POST(request: NextRequest) {
  try {
    const cookieStore = cookies();
    const supabase = createRouteHandlerClient({ cookies: () => cookieStore });
    
    // Get parameters from request
    const { rideIds, maxDistanceKm = 5, useSmartRouting = false, forceMode = false } = await request.json();
    
    if (!rideIds || !Array.isArray(rideIds) || rideIds.length === 0) {
      return NextResponse.json(
        { error: 'No ride IDs provided for assignment' },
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
    
    // Check global dispatch configuration (unless force mode is specified)
    if (!forceMode) {
      const { data: globalConfig } = await getGlobalDispatchConfig();
      
      if (globalConfig && globalConfig.global_dispatch_mode === 'manual') {
        return NextResponse.json(
          { 
            error: 'Auto-assignment is disabled. The system is currently in manual dispatch mode.',
            dispatch_mode: 'manual' 
          },
          { status: 403 }
        );
      }
    }
    
    // Process each ride for assignment
    const assignmentResults = await Promise.all(
      rideIds.map(async (rideId: string) => {
        // Check ride-specific dispatch mode (unless force mode is specified)
        if (!forceMode) {
          const effectiveMode = await getDispatchModeForRide(rideId);
          
          if (effectiveMode === 'manual') {
            return {
              rideId,
              success: false,
              error: 'This ride is set to manual dispatch mode'
            };
          }
          
          // Use smart routing if the effective mode is 'smart'
          const shouldUseSmartRouting = effectiveMode === 'smart' ? true : useSmartRouting;
          
          // Override useSmartRouting parameter with the effective setting
          if (effectiveMode === 'smart' && !useSmartRouting) {
            // Use smart routing for this ride
          }
        }
        
        // Check if ride exists and is in requested status
        const { data: ride, error: rideError } = await supabase
          .from('rides')
          .select(`
            id, 
            rider_id, 
            status, 
            service_type, 
            pickup_location_id,
            pickup:pickup_location_id (
              latitude,
              longitude,
              address
            )
          `)
          .eq('id', rideId)
          .eq('status', RideStatus.REQUESTED)
          .single();
        
        if (rideError || !ride) {
          return {
            rideId,
            success: false,
            error: rideError?.message || 'Ride not found or not in requested status'
          };
        }
        
        // Make sure pickup location data exists
        if (!ride.pickup || typeof ride.pickup !== 'object') {
          return {
            rideId,
            success: false,
            error: 'Pickup location not found or invalid'
          };
        }
        
        // Extract coordinates and ensure they are valid
        // TypeScript type assertion to handle different possible response shapes
        interface PickupLocation {
          latitude: number;
          longitude: number;
          address?: string;
        }
        
        // Cast to the expected shape
        const pickup = ride.pickup as unknown as PickupLocation;
        
        if (
          typeof pickup.latitude !== 'number' || 
          typeof pickup.longitude !== 'number' ||
          isNaN(pickup.latitude) || 
          isNaN(pickup.longitude)
        ) {
          return {
            rideId,
            success: false,
            error: 'Invalid pickup coordinates'
          };
        }
        
        // Find nearby drivers
        const { drivers, error: driversError } = await findNearbyDrivers(
          pickup.latitude,
          pickup.longitude,
          ride.service_type,
          maxDistanceKm
        );
        
        if (driversError || !drivers || drivers.length === 0) {
          return {
            rideId,
            success: false,
            error: driversError || 'No available drivers found'
          };
        }
        
        // If there's a zone-based availability issue
        if (driversError && drivers.length === 0 && 'unavailableZone' in driversError) {
          return {
            rideId,
            success: false,
            error: driversError.error,
            unavailableZone: driversError.unavailableZone
          };
        }
        
        // Determine if we should use smart routing for this specific ride
        let smartRoutingForThisRide = useSmartRouting;
        if (!forceMode) {
          const effectiveMode = await getDispatchModeForRide(rideId);
          smartRoutingForThisRide = effectiveMode === 'smart' ? true : useSmartRouting;
        }
        
        // Select the best driver
        const selectedDriver = selectBestDriver(drivers, smartRoutingForThisRide, maxDistanceKm);
        
        if (!selectedDriver) {
          return {
            rideId,
            success: false,
            error: 'Could not select a driver after filtering'
          };
        }
        
        // Assign the selected driver to the ride
        const { success, error: assignError } = await assignDriverToRide(
          rideId, 
          selectedDriver.id
        );
        
        if (!success) {
          return {
            rideId,
            success: false,
            error: assignError || 'Failed to assign driver'
          };
        }
        
        return {
          rideId,
          success: true,
          driverId: selectedDriver.id,
          distance: selectedDriver.distance,
          rating: selectedDriver.rating,
          smartRoutingUsed: smartRoutingForThisRide
        };
      })
    );
    
    // Count successful assignments
    const successCount = assignmentResults.filter(result => result.success).length;
    
    return NextResponse.json({
      message: `Successfully assigned ${successCount} out of ${rideIds.length} rides`,
      results: assignmentResults
    });
    
  } catch (error: any) {
    if (process.env.NODE_ENV !== "production") {
      console.error('Auto-assign error:', error);
    }
    return NextResponse.json(
      { error: 'Internal server error', details: error.message },
      { status: 500 }
    );
  }
} 
