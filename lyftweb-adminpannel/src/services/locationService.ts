'use server';

import { createClient } from '@supabase/supabase-js';
import { getZonesForPoint, checkServiceAvailabilityInZone } from './zoneService';
import { calculateFareEstimate } from './pricingService';
import { Location } from '../types';

// Create Supabase client with environment variables
const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!;
const supabaseKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!;
const supabase = createClient(supabaseUrl, supabaseKey);

// Types for location services
export interface NearbyDriversParams {
  latitude: number;
  longitude: number;
  serviceType: string;
  maxDistanceKm?: number;
  limit?: number;
}

export interface RouteEstimationParams {
  origin: Location;
  destination: Location;
  serviceType: string;
  vehicleTypeId: string;
}

export interface ETAParams {
  driverLocation: Location;
  riderLocation: Location;
  trafficLevel?: 'low' | 'medium' | 'high';
}

export interface ServiceAvailabilityParams {
  latitude: number;
  longitude: number;
  serviceType: string;
}

export interface LiveLocationUpdate {
  driverId: string;
  latitude: number;
  longitude: number;
  accuracy?: number;
  heading?: number;
  speed?: number;
  timestamp?: string;
  rideId?: string;
}

/**
 * Find nearby drivers based on rider's location and service type
 */
export async function findNearbyDrivers({
  latitude,
  longitude,
  serviceType,
  maxDistanceKm = 5,
  limit = 10
}: NearbyDriversParams) {
  try {
    // Check service availability in the zone first
    const zones = await getZonesForPoint({ latitude, longitude });
    
    if (zones && zones.length > 0) {
      // Check each zone for service availability restrictions
      for (const zone of zones) {
        const availability = await checkServiceAvailabilityInZone(
          zone.id,
          serviceType,
          new Date()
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
    
    // Find nearby drivers using the PostgreSQL function
    const { data: drivers, error } = await supabase.rpc(
      'find_nearby_drivers',
      {
        p_latitude: latitude,
        p_longitude: longitude,
        p_radius_km: maxDistanceKm,
        p_service_type: serviceType
      }
    );

    if (error) throw error;
    
    // Limit the number of results if specified
    const limitedDrivers = limit ? drivers.slice(0, limit) : drivers;
    
    return { 
      drivers: limitedDrivers,
      error: null,
      total: drivers.length
    };
  } catch (error: any) {
    console.error('Error finding nearby drivers:', error);
    return { drivers: [], error: error.message, total: 0 };
  }
}

/**
 * Calculate ETA based on driver's location to rider's location
 */
export async function calculateETA({
  driverLocation,
  riderLocation,
  trafficLevel = 'medium'
}: ETAParams) {
  try {
    // Calculate direct distance using Haversine formula
    const distance = calculateHaversineDistance(
      driverLocation.latitude,
      driverLocation.longitude,
      riderLocation.latitude,
      riderLocation.longitude
    );
    
    // Define average speeds (km/h) based on traffic conditions
    const speedFactors = {
      low: 30,     // Low traffic: ~30 km/h average
      medium: 20,  // Medium traffic: ~20 km/h average
      high: 12     // High traffic: ~12 km/h average
    };
    
    // Calculate time in minutes: (distance / speed) * 60
    let estimatedMinutes = (distance / speedFactors[trafficLevel]) * 60;
    
    // Add a buffer for pickup preparation (varies by service type)
    estimatedMinutes += 2;
    
    // Round to nearest minute and add range
    const baseMinutes = Math.round(estimatedMinutes);
    const minMinutes = Math.max(1, baseMinutes - 2);
    const maxMinutes = baseMinutes + 3;
    
    return {
      eta: {
        min_minutes: minMinutes,
        max_minutes: maxMinutes,
        text: `${minMinutes}-${maxMinutes} min`,
        distance_km: distance.toFixed(1),
      },
      error: null
    };
  } catch (error: any) {
    console.error('Error calculating ETA:', error);
    return { 
      eta: null, 
      error: error.message 
    };
  }
}

/**
 * Calculate route estimation with distance, duration, and fare preview
 */
export async function estimateRoute({
  origin,
  destination,
  serviceType,
  vehicleTypeId
}: RouteEstimationParams) {
  try {
    // Calculate direct distance between points using Haversine formula
    const directDistanceKm = calculateHaversineDistance(
      origin.latitude,
      origin.longitude,
      destination.latitude,
      destination.longitude
    );
    
    // Apply a route factor to account for real-world routes (not direct lines)
    const routeFactor = 1.3; // Roads are typically ~30% longer than direct distances
    const estimatedDistanceKm = directDistanceKm * routeFactor;
    
    // Estimate travel time based on average speeds by service type
    const averageSpeeds: Record<string, number> = {
      cab: 30,   // km/h
      bike: 25,  // km/h
      auto: 25,  // km/h
      toto: 20   // km/h
    };
    
    const avgSpeed = averageSpeeds[serviceType] || 25;
    const estimatedDurationMinutes = Math.ceil((estimatedDistanceKm / avgSpeed) * 60);
    
    // Calculate fare estimate
    const fareParams = {
      origin: {
        latitude: origin.latitude,
        longitude: origin.longitude
      },
      destination: {
        latitude: destination.latitude,
        longitude: destination.longitude
      },
      distance_km: estimatedDistanceKm,
      estimated_duration_minutes: estimatedDurationMinutes,
      vehicle_type_id: vehicleTypeId,
      timestamp: new Date().toISOString()
    };
    
    const fareEstimate = await calculateFareEstimate(fareParams);
    
    return {
      route: {
        distance_km: Math.round(estimatedDistanceKm * 10) / 10, // Round to 1 decimal place
        duration_minutes: estimatedDurationMinutes,
        fare_estimate: fareEstimate
      },
      error: null
    };
  } catch (error: any) {
    console.error('Error estimating route:', error);
    return { 
      route: null, 
      error: error.message 
    };
  }
}

/**
 * Check service availability in a specific location
 */
export async function checkServiceAvailability({
  latitude,
  longitude,
  serviceType
}: ServiceAvailabilityParams) {
  try {
    const zones = await getZonesForPoint({ latitude, longitude });
    
    if (!zones || zones.length === 0) {
      return {
        isAvailable: false,
        reason: 'Location is outside of our service area',
        zone: null
      };
    }
    
    // Check service availability in all zones at this location
    for (const zone of zones) {
      const availability = await checkServiceAvailabilityInZone(
        zone.id,
        serviceType,
        new Date()
      );
      
      if (availability.isAvailable) {
        return {
          isAvailable: true,
          zone: {
            id: zone.id,
            name: zone.name,
            serviceTypes: zone.service_types_availability,
            multiplier: zone.multiplier
          }
        };
      }
    }
    
    // If we got here, no zones support this service
    return {
      isAvailable: false,
      reason: 'Service is not available in this area at this time',
      zone: zones[0] ? {
        id: zones[0].id,
        name: zones[0].name
      } : null
    };
  } catch (error: any) {
    console.error('Error checking service availability:', error);
    return {
      isAvailable: false,
      reason: `Error checking availability: ${error.message}`,
      zone: null
    };
  }
}

/**
 * Update driver's location in real-time
 */
export async function updateDriverLocation({
  driverId,
  latitude,
  longitude,
  accuracy,
  heading,
  speed,
  timestamp,
  rideId
}: LiveLocationUpdate) {
  try {
    const now = timestamp || new Date().toISOString();
    
    // Update driver location in the database
    const { error: updateError } = await supabase
      .from('driver_locations')
      .upsert({
        driver_id: driverId,
        latitude,
        longitude,
        timestamp: now,
        accuracy: accuracy || null,
        heading: heading || null,
        speed: speed || null,
        is_available: true
      });
    
    if (updateError) {
      throw new Error(`Error updating driver location: ${updateError.message}`);
    }
    
    // If ride ID is provided, also update the ride tracking table
    if (rideId) {
      const { error: rideTrackingError } = await supabase
        .from('ride_tracking')
        .upsert({
          ride_id: rideId,
          driver_id: driverId,
          latitude,
          longitude,
          accuracy: accuracy || null,
          heading: heading || null,
          speed: speed || null,
          timestamp: now
        });
      
      if (rideTrackingError) {
        console.error('Error updating ride tracking:', rideTrackingError);
        // Continue anyway, consider this non-critical
      }
    }
    
    // Check and return current zones
    const currentZones = await getZonesForPoint({ latitude, longitude });
    
    return {
      success: true,
      timestamp: now,
      current_zones: currentZones.map(zone => ({
        id: zone.id,
        name: zone.name,
        service_availability: zone.service_availability
      }))
    };
  } catch (error: any) {
    console.error('Error updating driver location:', error);
    return {
      success: false,
      error: error.message
    };
  }
}

/**
 * Get latest ride tracking information
 */
export async function getRideLocation(rideId: string) {
  try {
    // Get the ride details first to check status and assigned driver
    const { data: ride, error: rideError } = await supabase
      .from('rides')
      .select('id, status, driver_id')
      .eq('id', rideId)
      .single();
    
    if (rideError) throw rideError;
    
    if (!ride || !ride.driver_id) {
      return {
        location: null,
        error: 'No driver assigned to this ride'
      };
    }
    
    // Get the most recent location update for this ride
    const { data: tracking, error: trackingError } = await supabase
      .from('ride_tracking')
      .select('*')
      .eq('ride_id', rideId)
      .order('timestamp', { ascending: false })
      .limit(1)
      .single();
    
    if (trackingError && trackingError.code !== 'PGRST116') { // PGRST116 = not found
      throw trackingError;
    }
    
    // If no tracking data is found, fall back to driver's last known location
    if (!tracking) {
      const { data: driverLocation, error: driverLocationError } = await supabase
        .from('driver_locations')
        .select('*')
        .eq('driver_id', ride.driver_id)
        .single();
      
      if (driverLocationError) throw driverLocationError;
      
      return {
        location: {
          latitude: driverLocation.latitude,
          longitude: driverLocation.longitude,
          accuracy: driverLocation.accuracy,
          heading: driverLocation.heading,
          speed: driverLocation.speed,
          timestamp: driverLocation.timestamp,
          from_driver_location: true
        },
        ride_status: ride.status,
        error: null
      };
    }
    
    return {
      location: {
        latitude: tracking.latitude,
        longitude: tracking.longitude,
        accuracy: tracking.accuracy,
        heading: tracking.heading,
        speed: tracking.speed,
        timestamp: tracking.timestamp
      },
      ride_status: ride.status,
      error: null
    };
  } catch (error: any) {
    console.error('Error getting ride location:', error);
    return {
      location: null,
      error: error.message
    };
  }
}

/**
 * Calculate Haversine distance between two coordinates
 * Returns distance in kilometers
 */
function calculateHaversineDistance(
  lat1: number,
  lon1: number,
  lat2: number,
  lon2: number
): number {
  // Earth's radius in kilometers
  const R = 6371;
  
  const dLat = toRadians(lat2 - lat1);
  const dLon = toRadians(lon2 - lon1);
  
  const a = 
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRadians(lat1)) * Math.cos(toRadians(lat2)) * 
    Math.sin(dLon / 2) * Math.sin(dLon / 2);
  
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  const distance = R * c;
  
  return distance;
}

/**
 * Convert degrees to radians
 */
function toRadians(degrees: number): number {
  return degrees * (Math.PI / 180);
} 
