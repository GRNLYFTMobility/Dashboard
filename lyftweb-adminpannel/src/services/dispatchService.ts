import { createClient } from '@supabase/supabase-js';
import { RideStatus, ServiceType } from '../constants';
import { notifyRideAssignment } from './notificationService';
import { checkServiceAvailabilityInZone, getZonesForPoint } from './zoneService';

// Create Supabase client with environment variables
const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!;
const supabaseKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!;
const supabase = createClient(supabaseUrl, supabaseKey);

/**
 * Find nearby available drivers for a ride
 */
export async function findNearbyDrivers(
  pickupLatitude: number,
  pickupLongitude: number,
  serviceType: string,
  maxDistanceKm: number = 5
) {
  try {
    // First, check if service is available in any zones at the pickup location
    const zones = await getZonesForPoint({
      latitude: pickupLatitude,
      longitude: pickupLongitude
    });
    
    // Check service availability in all matching zones
    if (zones && zones.length > 0) {
      // Check each zone for service availability restrictions
      for (const zone of zones) {
        const availability = await checkServiceAvailabilityInZone(
          zone.id,
          serviceType,
          new Date() // current time
        );
        
        if (!availability.isAvailable) {
          return {
            drivers: [],
            error: availability.reason || 'Service is not available in this zone',
            unavailableZone: {
              id: zone.id,
              name: zone.name,
              reason: availability.reason
            }
          };
        }
      }
    }
    
    // If service is available, proceed with driver search
    const { data: drivers, error } = await supabase.rpc(
      'find_nearby_drivers',
      {
        p_latitude: pickupLatitude,
        p_longitude: pickupLongitude,
        p_radius_km: maxDistanceKm,
        p_service_type: serviceType
      }
    );

    if (error) throw error;
    return { drivers, error: null };
  } catch (error: any) {
    console.error('Error finding nearby drivers:', error);
    return { drivers: null, error: error.message };
  }
}

/**
 * Automatically select the best driver for a ride based on proximity and rating
 */
export function selectBestDriver(drivers: any[], useSmartRouting: boolean = false, maxDistanceKm: number = 5) {
  if (!drivers || drivers.length === 0) {
    return null;
  }
  
  let selectedDriver;
  
  if (useSmartRouting) {
    // Sort by rating and distance (weighted algorithm)
    selectedDriver = [...drivers].sort((a, b) => {
      // Normalize distance (closer is better)
      const distanceA = a.distance || 99999;
      const distanceB = b.distance || 99999;
      const normalizedDistanceA = Math.min(distanceA / maxDistanceKm, 1);
      const normalizedDistanceB = Math.min(distanceB / maxDistanceKm, 1);
      
      // Normalize rating (higher is better)
      const ratingA = a.rating || 0;
      const ratingB = b.rating || 0;
      const normalizedRatingA = ratingA / 5;
      const normalizedRatingB = ratingB / 5;
      
      // Calculate score (70% distance, 30% rating)
      const scoreA = (1 - normalizedDistanceA) * 0.7 + normalizedRatingA * 0.3;
      const scoreB = (1 - normalizedDistanceB) * 0.7 + normalizedRatingB * 0.3;
      
      return scoreB - scoreA; // Higher score first
    })[0];
  } else {
    // Simple algorithm: just take the closest driver
    selectedDriver = [...drivers].sort((a, b) => {
      return (a.distance || 99999) - (b.distance || 99999);
    })[0];
  }
  
  return selectedDriver;
}

/**
 * Assign a driver to a ride and update the database
 */
export async function assignDriverToRide(rideId: string, driverId: string, adminId?: string) {
  try {
    // Update the ride status
    const { error: updateError } = await supabase
      .from('rides')
      .update({ 
        driver_id: driverId,
        status: RideStatus.ACCEPTED,
        updated_at: new Date().toISOString(),
      })
      .eq('id', rideId);
    
    if (updateError) throw updateError;
    
    // Log the assignment if admin ID is provided (manual assignment)
    if (adminId) {
      await supabase
        .from('admin_actions')
        .insert({
          action_type: 'manual_driver_assignment',
          admin_id: adminId,
          details: { rideId, driverId },
          created_at: new Date().toISOString()
        });
    }
    
    // Notify the driver and rider
    const notificationSent = await notifyRideAssignment(rideId, driverId);
    
    return { success: true, notificationSent };
  } catch (error: any) {
    console.error('Error assigning driver to ride:', error);
    return { success: false, error: error.message };
  }
}

/**
 * Check if driver and ride service types are compatible
 */
export async function validateServiceTypeMatch(rideId: string, driverId: string) {
  try {
    // Get ride service type
    const { data: ride, error: rideError } = await supabase
      .from('rides')
      .select('service_type')
      .eq('id', rideId)
      .single();
    
    if (rideError) throw rideError;
    
    // Get driver service type
    const { data: driver, error: driverError } = await supabase
      .from('drivers')
      .select('service_type')
      .eq('id', driverId)
      .single();
    
    if (driverError) throw driverError;
    
    // Check if service types match
    const isMatch = ride.service_type === driver.service_type;
    
    return { 
      isMatch, 
      rideServiceType: ride.service_type, 
      driverServiceType: driver.service_type 
    };
  } catch (error: any) {
    console.error('Error validating service type match:', error);
    return { 
      isMatch: false, 
      error: error.message 
    };
  }
} 
