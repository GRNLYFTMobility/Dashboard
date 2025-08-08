'use server';

import { createClient } from '@supabase/supabase-js';

// Create Supabase client with environment variables
const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!;
const supabaseKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!;
const supabase = createClient(supabaseUrl, supabaseKey);

// Type definitions
export type PricingRegion = {
  id: string;
  name: string;
  description: string | null;
  is_active: boolean;
  polygon_coordinates: any; // GeoJSON polygon
  city_id: string | null; // Add city_id to link regions to cities
  created_at: string;
  updated_at: string;
};

export type VehicleType = {
  id: string;
  name: string;
  description: string | null;
  capacity: number;
  is_active: boolean;
  created_at: string;
  updated_at: string;
};

export type BaseFare = {
  id: string;
  vehicle_type_id: string;
  region_id: string;
  base_amount: number;
  per_km_rate: number;
  per_minute_rate: number;
  minimum_fare: number;
  cancellation_fee: number;
  waiting_charge_per_minute: number;
  is_active: boolean;
  created_at: string;
  updated_at: string;
};

export type TimeMultiplier = {
  id: string;
  name: string;
  description: string | null;
  region_id: string;
  start_time: string; // Format: HH:MM
  end_time: string; // Format: HH:MM
  day_of_week: number[]; // 0 = Sunday, 1 = Monday, ..., 6 = Saturday
  multiplier: number;
  is_active: boolean;
  created_at: string;
  updated_at: string;
};

export type SurgeConfig = {
  id: string;
  name: string;
  description: string | null;
  region_id: string;
  threshold_demand: number;
  min_multiplier: number;
  max_multiplier: number;
  increment_step: number;
  is_active: boolean;
  created_at: string;
  updated_at: string;
};

export type DistanceThreshold = {
  id: string;
  vehicle_type_id: string;
  region_id: string;
  min_distance: number;
  max_distance: number;
  multiplier: number;
  is_active: boolean;
  created_at: string;
  updated_at: string;
};

export type RouteOverride = {
  id: string;
  name: string;
  description: string | null;
  from_region_id: string;
  to_region_id: string;
  vehicle_type_id: string;
  fixed_fare: number | null;
  multiplier: number | null;
  is_active: boolean;
  created_at: string;
  updated_at: string;
};

export type ZoneOverride = {
  id: string;
  name: string;
  description: string | null;
  region_id: string;
  vehicle_type_id: string;
  fixed_fare: number | null;
  multiplier: number | null;
  is_active: boolean;
  polygon_coordinates: any; // GeoJSON polygon
  created_at: string;
  updated_at: string;
};

// Parameters for fare estimation
export interface FareEstimationParams {
  origin: {
    latitude: number;
    longitude: number;
  };
  destination: {
    latitude: number;
    longitude: number;
  };
  distance_km: number;
  estimated_duration_minutes: number;
  vehicle_type_id: string;
  timestamp: string; // ISO date string
  user_id?: string; // Optional, for personalized pricing
}

// Full fare calculation result
export interface FareCalculation {
  base_fare: number;
  distance_fare: number;
  time_fare: number;
  waiting_charge: number;
  surge_multiplier: number;
  time_multiplier: number;
  distance_multiplier: number;
  route_override_multiplier: number | null;
  zone_override_multiplier: number | null;
  fixed_fare_override: number | null;
  sub_total: number;
  taxes: number;
  booking_fee: number;
  total_fare: number;
  currency: string;
  breakdown: {
    base_fare: {
      amount: number;
      description: string;
    };
    distance_fare: {
      amount: number;
      description: string;
      rate_per_km: number;
      distance_km: number;
    };
    time_fare: {
      amount: number;
      description: string;
      rate_per_minute: number;
      duration_minutes: number;
    };
    fees: {
      name: string;
      amount: number;
      description: string;
    }[];
    taxes: {
      name: string;
      amount: number;
      rate: number;
    }[];
    applied_multipliers: {
      name: string;
      value: number;
      description: string;
    }[];
  };
}

/**
 * Get all pricing regions with optional city filtering
 */
export async function getAllPricingRegions(cityId?: string) {
  let query = supabase
    .from('pricing_regions')
    .select('*, cities(id, name, code)')
  
  if (cityId) {
    query = query.eq('city_id', cityId);
  }
  
  const { data, error } = await query.order('name');
  
  if (error) {
    throw new Error(`Error fetching pricing regions: ${error.message}`);
  }
  
  return data as (PricingRegion & { cities: { id: string, name: string, code: string } })[];
}

/**
 * Get a pricing region by ID
 */
export async function getPricingRegionById(id: string) {
  const { data, error } = await supabase
    .from('pricing_regions')
    .select('*')
    .eq('id', id)
    .single();
  
  if (error) {
    throw new Error(`Error fetching pricing region: ${error.message}`);
  }
  
  return data as PricingRegion;
}

/**
 * Create a new pricing region
 */
export async function createPricingRegion(region: Omit<PricingRegion, 'id' | 'created_at' | 'updated_at'>) {
  try {
    const { data, error } = await supabase
      .from('pricing_regions')
      .insert({
        name: region.name,
        description: region.description,
        is_active: region.is_active,
        polygon_coordinates: region.polygon_coordinates,
        city_id: region.city_id
      })
      .select()
      .single();

    if (error) {
      throw error;
    }

    return data as PricingRegion;
  } catch (error: any) {
    console.error('Error creating pricing region:', error);
    throw new Error(`Failed to create pricing region: ${error.message}`);
  }
}

/**
 * Update a pricing region
 */
export async function updatePricingRegion(id: string, region: Partial<PricingRegion>) {
  const { data, error } = await supabase
    .from('pricing_regions')
    .update({
      ...region,
      updated_at: new Date().toISOString(),
    })
    .eq('id', id)
    .select()
    .single();
  
  if (error) {
    throw new Error(`Error updating pricing region: ${error.message}`);
  }
  
  return data as PricingRegion;
}

/**
 * Get all vehicle types
 */
export async function getAllVehicleTypes() {
  const { data, error } = await supabase
    .from('vehicle_types')
    .select('*')
    .order('name');
  
  if (error) {
    throw new Error(`Error fetching vehicle types: ${error.message}`);
  }
  
  return data as VehicleType[];
}

/**
 * Get base fare for a specific vehicle type and region
 */
export async function getBaseFare(vehicleTypeId: string, regionId: string) {
  const { data, error } = await supabase
    .from('base_fares')
    .select('*')
    .eq('vehicle_type_id', vehicleTypeId)
    .eq('region_id', regionId)
    .eq('is_active', true)
    .single();
  
  if (error) {
    throw new Error(`Error fetching base fare: ${error.message}`);
  }
  
  return data as BaseFare;
}

/**
 * Create or update a base fare
 */
export async function upsertBaseFare(fare: Omit<BaseFare, 'id' | 'created_at' | 'updated_at'>) {
  // Check if a base fare already exists for this vehicle type and region
  const { data: existingFare, error: checkError } = await supabase
    .from('base_fares')
    .select('id')
    .eq('vehicle_type_id', fare.vehicle_type_id)
    .eq('region_id', fare.region_id)
    .maybeSingle();
  
  if (checkError) {
    throw new Error(`Error checking existing fare: ${checkError.message}`);
  }
  
  if (existingFare) {
    // Update the existing fare
    const { data, error } = await supabase
      .from('base_fares')
      .update({
        ...fare,
        updated_at: new Date().toISOString(),
      })
      .eq('id', existingFare.id)
      .select()
      .single();
    
    if (error) {
      throw new Error(`Error updating base fare: ${error.message}`);
    }
    
    return data as BaseFare;
  } else {
    // Create a new fare
    const { data, error } = await supabase
      .from('base_fares')
      .insert([fare])
      .select()
      .single();
    
    if (error) {
      throw new Error(`Error creating base fare: ${error.message}`);
    }
    
    return data as BaseFare;
  }
}

/**
 * Get all time multipliers for a region
 */
export async function getTimeMultipliers(regionId: string) {
  const { data, error } = await supabase
    .from('time_multipliers')
    .select('*')
    .eq('region_id', regionId)
    .eq('is_active', true)
    .order('start_time');
  
  if (error) {
    throw new Error(`Error fetching time multipliers: ${error.message}`);
  }
  
  return data as TimeMultiplier[];
}

/**
 * Create or update a time multiplier
 */
export async function upsertTimeMultiplier(multiplier: Omit<TimeMultiplier, 'id' | 'created_at' | 'updated_at'>) {
  // If ID is provided, update, otherwise create
  if ('id' in multiplier) {
    const id = (multiplier as any).id;
    
    const { data, error } = await supabase
      .from('time_multipliers')
      .update({
        ...multiplier,
        updated_at: new Date().toISOString(),
      })
      .eq('id', id)
      .select()
      .single();
    
    if (error) {
      throw new Error(`Error updating time multiplier: ${error.message}`);
    }
    
    return data as TimeMultiplier;
  } else {
    const { data, error } = await supabase
      .from('time_multipliers')
      .insert([multiplier])
      .select()
      .single();
    
    if (error) {
      throw new Error(`Error creating time multiplier: ${error.message}`);
    }
    
    return data as TimeMultiplier;
  }
}

/**
 * Get surge configuration for a region
 */
export async function getSurgeConfig(regionId: string) {
  const { data, error } = await supabase
    .from('surge_configs')
    .select('*')
    .eq('region_id', regionId)
    .eq('is_active', true)
    .order('created_at', { ascending: false });
  
  if (error) {
    throw new Error(`Error fetching surge configuration: ${error.message}`);
  }
  
  return data as SurgeConfig[];
}

/**
 * Get distance thresholds for a vehicle type and region
 */
export async function getDistanceThresholds(vehicleTypeId: string, regionId: string) {
  const { data, error } = await supabase
    .from('distance_thresholds')
    .select('*')
    .eq('vehicle_type_id', vehicleTypeId)
    .eq('region_id', regionId)
    .eq('is_active', true)
    .order('min_distance');
  
  if (error) {
    throw new Error(`Error fetching distance thresholds: ${error.message}`);
  }
  
  return data as DistanceThreshold[];
}

/**
 * Get route overrides
 */
export async function getRouteOverrides(
  fromRegionId: string,
  toRegionId: string,
  vehicleTypeId: string
) {
  const { data, error } = await supabase
    .from('route_overrides')
    .select('*')
    .eq('from_region_id', fromRegionId)
    .eq('to_region_id', toRegionId)
    .eq('vehicle_type_id', vehicleTypeId)
    .eq('is_active', true)
    .single();
  
  if (error) {
    if (error.code === 'PGRST116') { // No results error
      return null;
    }
    throw new Error(`Error fetching route overrides: ${error.message}`);
  }
  
  return data as RouteOverride;
}

/**
 * Check if a point is within a zone
 */
export async function checkPointInZone(latitude: number, longitude: number, zoneId: string) {
  // This would be a PostGIS query in real implementation
  // For simplicity, we're using a direct query
  const { data, error } = await supabase.rpc('is_point_in_zone', {
    lat: latitude,
    lng: longitude,
    zone_id: zoneId
  });
  
  if (error) {
    throw new Error(`Error checking point in zone: ${error.message}`);
  }
  
  return data as boolean;
}

/**
 * Get zone overrides that apply to a point
 */
export async function getZoneOverridesForPoint(
  latitude: number,
  longitude: number,
  vehicleTypeId: string,
  regionId: string
) {
  // This would use a PostGIS query in a real implementation
  // For simplicity, we'll simulate the behavior
  const { data, error } = await supabase.rpc('get_zone_overrides_for_point', {
    lat: latitude,
    lng: longitude,
    vehicle_type_id: vehicleTypeId,
    region_id: regionId
  });
  
  if (error) {
    throw new Error(`Error fetching zone overrides: ${error.message}`);
  }
  
  return data as ZoneOverride[];
}

/**
 * Determine the region for a given point
 */
export async function getRegionForPoint(latitude: number, longitude: number) {
  // This would use a PostGIS query in a real implementation
  const { data, error } = await supabase.rpc('get_region_for_point', {
    lat: latitude,
    lng: longitude
  });
  
  if (error) {
    throw new Error(`Error determining region: ${error.message}`);
  }
  
  return data as string; // Returns region_id or null
}

/**
 * Calculate the current surge multiplier for a region
 */
export async function calculateSurgeMultiplier(regionId: string) {
  // In a real implementation, this would check ride demand, driver availability, etc.
  // For now, we're returning a simulated value
  const { data, error } = await supabase.rpc('calculate_surge_multiplier', {
    region_id: regionId
  });
  
  if (error) {
    throw new Error(`Error calculating surge multiplier: ${error.message}`);
  }
  
  return data as number;
}

/**
 * Get the time multiplier for a specific time
 */
export async function getTimeMultiplierForTimestamp(regionId: string, timestamp: string) {
  const date = new Date(timestamp);
  const dayOfWeek = date.getDay(); // 0 = Sunday, 1 = Monday, ..., 6 = Saturday
  
  // Format the time as HH:MM in 24-hour format
  const hours = date.getHours().toString().padStart(2, '0');
  const minutes = date.getMinutes().toString().padStart(2, '0');
  const timeString = `${hours}:${minutes}`;
  
  // Get all applicable time multipliers
  const { data, error } = await supabase
    .from('time_multipliers')
    .select('*')
    .eq('region_id', regionId)
    .eq('is_active', true);
  
  if (error) {
    throw new Error(`Error fetching time multipliers: ${error.message}`);
  }
  
  // Find the matching multiplier
  const multipliers = data as TimeMultiplier[];
  for (const multiplier of multipliers) {
    // Check if the current day is included
    if (!multiplier.day_of_week.includes(dayOfWeek)) continue;
    
    // Check if the current time is within the range
    if (timeString >= multiplier.start_time && timeString <= multiplier.end_time) {
      return multiplier.multiplier;
    }
  }
  
  // If no multiplier applies, return 1.0 (no change)
  return 1.0;
}

/**
 * Get distance multiplier for a specific distance
 */
export async function getDistanceMultiplierForDistance(
  vehicleTypeId: string,
  regionId: string,
  distanceKm: number
) {
  // Get all applicable distance thresholds
  const thresholds = await getDistanceThresholds(vehicleTypeId, regionId);
  
  // Find the matching threshold
  for (const threshold of thresholds) {
    if (distanceKm >= threshold.min_distance && 
        (threshold.max_distance === null || distanceKm <= threshold.max_distance)) {
      return threshold.multiplier;
    }
  }
  
  // If no threshold applies, return 1.0 (no change)
  return 1.0;
}

/**
 * Calculate fare estimate
 */
export async function calculateFareEstimate(params: FareEstimationParams): Promise<FareCalculation> {
  try {
    // Step 1: Determine the regions for origin and destination
    const originRegionId = await getRegionForPoint(
      params.origin.latitude,
      params.origin.longitude
    );
    
    const destinationRegionId = await getRegionForPoint(
      params.destination.latitude,
      params.destination.longitude
    );
    
    if (!originRegionId) {
      throw new Error('Origin is outside of service area');
    }
    
    // Step 2: Check for route override (fixed fare between regions)
    let routeOverride = null;
    if (destinationRegionId) {
      routeOverride = await getRouteOverrides(
        originRegionId,
        destinationRegionId,
        params.vehicle_type_id
      );
    }
    
    // Step 3: Check for zone overrides
    const originZoneOverrides = await getZoneOverridesForPoint(
      params.origin.latitude,
      params.origin.longitude,
      params.vehicle_type_id,
      originRegionId
    );
    
    const destinationZoneOverrides = destinationRegionId 
      ? await getZoneOverridesForPoint(
          params.destination.latitude,
          params.destination.longitude,
          params.vehicle_type_id,
          destinationRegionId
        )
      : [];
    
    // Step 4: Get base fare
    const baseFare = await getBaseFare(params.vehicle_type_id, originRegionId);
    
    // Step 5: Calculate multipliers
    // Surge multiplier
    const surgeMultiplier = await calculateSurgeMultiplier(originRegionId);
    
    // Time multiplier
    const timeMultiplier = await getTimeMultiplierForTimestamp(
      originRegionId,
      params.timestamp
    );
    
    // Distance multiplier
    const distanceMultiplier = await getDistanceMultiplierForDistance(
      params.vehicle_type_id,
      originRegionId,
      params.distance_km
    );
    
    // Step 6: Calculate fare components
    let baseFareAmount = baseFare.base_amount;
    let distanceFare = params.distance_km * baseFare.per_km_rate * distanceMultiplier;
    let timeFare = params.estimated_duration_minutes * baseFare.per_minute_rate;
    
    // Step 7: Apply fixed fare override if applicable
    let fixedFareOverride = null;
    let zoneOverrideMultiplier = null;
    let routeOverrideMultiplier = null;
    
    if (routeOverride?.fixed_fare) {
      fixedFareOverride = routeOverride.fixed_fare;
    } else if (routeOverride?.multiplier) {
      routeOverrideMultiplier = routeOverride.multiplier;
    }
    
    // Apply zone overrides
    const allZoneOverrides = [...originZoneOverrides, ...destinationZoneOverrides];
    
    if (allZoneOverrides.length > 0) {
      // Sort by multiplier (higher takes precedence)
      allZoneOverrides.sort((a, b) => {
        if (a.fixed_fare && b.fixed_fare) {
          return b.fixed_fare - a.fixed_fare; // Higher fixed fare takes precedence
        }
        if (a.fixed_fare) return -1; // Fixed fare takes precedence over multiplier
        if (b.fixed_fare) return 1;
        
        return (b.multiplier || 1) - (a.multiplier || 1); // Higher multiplier takes precedence
      });
      
      const highestPriorityZone = allZoneOverrides[0];
      
      if (highestPriorityZone.fixed_fare) {
        fixedFareOverride = highestPriorityZone.fixed_fare;
      } else if (highestPriorityZone.multiplier) {
        zoneOverrideMultiplier = highestPriorityZone.multiplier;
      }
    }
    
    // Step 8: Calculate subtotal
    let subTotal = 0;
    
    if (fixedFareOverride !== null) {
      // If there's a fixed fare override, use that as the subtotal
      subTotal = fixedFareOverride;
    } else {
      // Calculate normal fare
      let calculatedFare = baseFareAmount + distanceFare + timeFare;
      
      // Apply multipliers
      const effectiveMultiplier = 
        surgeMultiplier * 
        timeMultiplier * 
        (routeOverrideMultiplier || 1) * 
        (zoneOverrideMultiplier || 1);
      
      calculatedFare *= effectiveMultiplier;
      
      // Apply minimum fare if necessary
      subTotal = Math.max(calculatedFare, baseFare.minimum_fare);
    }
    
    // Step 9: Add taxes and fees
    // This would typically come from a configuration or database
    const bookingFee = 20; // Example booking fee
    const taxRate = 0.05; // Example 5% tax rate
    
    const taxes = subTotal * taxRate;
    const totalFare = subTotal + taxes + bookingFee;
    
    // Step 10: Build the detailed response
    const fareCalculation: FareCalculation = {
      base_fare: baseFareAmount,
      distance_fare: distanceFare,
      time_fare: timeFare,
      waiting_charge: 0, // Not calculated in this example
      surge_multiplier: surgeMultiplier,
      time_multiplier: timeMultiplier,
      distance_multiplier: distanceMultiplier,
      route_override_multiplier: routeOverrideMultiplier,
      zone_override_multiplier: zoneOverrideMultiplier,
      fixed_fare_override: fixedFareOverride,
      sub_total: subTotal,
      taxes: taxes,
      booking_fee: bookingFee,
      total_fare: totalFare,
      currency: 'INR',
      breakdown: {
        base_fare: {
          amount: baseFareAmount,
          description: 'Base fare',
        },
        distance_fare: {
          amount: distanceFare,
          description: `Distance (${params.distance_km.toFixed(1)} km)`,
          rate_per_km: baseFare.per_km_rate,
          distance_km: params.distance_km,
        },
        time_fare: {
          amount: timeFare,
          description: `Time (${params.estimated_duration_minutes} min)`,
          rate_per_minute: baseFare.per_minute_rate,
          duration_minutes: params.estimated_duration_minutes,
        },
        fees: [
          {
            name: 'Booking Fee',
            amount: bookingFee,
            description: 'Platform booking fee'
          }
        ],
        taxes: [
          {
            name: 'GST',
            amount: taxes,
            rate: taxRate
          }
        ],
        applied_multipliers: []
      }
    };
    
    // Add applied multipliers to the breakdown
    if (surgeMultiplier > 1) {
      fareCalculation.breakdown.applied_multipliers.push({
        name: 'Surge Pricing',
        value: surgeMultiplier,
        description: 'High demand in your area'
      });
    }
    
    if (timeMultiplier > 1) {
      fareCalculation.breakdown.applied_multipliers.push({
        name: 'Time of Day',
        value: timeMultiplier,
        description: 'Peak hour pricing'
      });
    }
    
    if (distanceMultiplier > 1) {
      fareCalculation.breakdown.applied_multipliers.push({
        name: 'Long Distance',
        value: distanceMultiplier,
        description: 'Long trip adjustment'
      });
    }
    
    if (routeOverrideMultiplier && routeOverrideMultiplier > 1) {
      fareCalculation.breakdown.applied_multipliers.push({
        name: 'Route Adjustment',
        value: routeOverrideMultiplier,
        description: 'Special route pricing'
      });
    }
    
    if (zoneOverrideMultiplier && zoneOverrideMultiplier > 1) {
      fareCalculation.breakdown.applied_multipliers.push({
        name: 'Zone Adjustment',
        value: zoneOverrideMultiplier,
        description: 'Special zone pricing'
      });
    }
    
    return fareCalculation;
  } catch (error: any) {
    console.error('Error calculating fare estimate:', error);
    throw new Error(`Failed to calculate fare estimate: ${error.message}`);
  }
}

/**
 * Calculate final fare for a completed ride
 */
export async function calculateFinalFare(
  rideId: string,
  actualDistanceKm: number,
  actualDurationMinutes: number,
  waitingTimeMinutes: number = 0
) {
  try {
    // Fetch the ride details
    const { data: ride, error } = await supabase
      .from('rides')
      .select(`
        id,
        rider_id,
        driver_id,
        vehicle_type_id,
        origin_lat,
        origin_lng,
        destination_lat,
        destination_lng,
        created_at
      `)
      .eq('id', rideId)
      .single();
    
    if (error) {
      throw new Error(`Error fetching ride details: ${error.message}`);
    }
    
    // Calculate the fare using our estimation function
    const fareEstimate = await calculateFareEstimate({
      origin: {
        latitude: ride.origin_lat,
        longitude: ride.origin_lng
      },
      destination: {
        latitude: ride.destination_lat,
        longitude: ride.destination_lng
      },
      distance_km: actualDistanceKm,
      estimated_duration_minutes: actualDurationMinutes,
      vehicle_type_id: ride.vehicle_type_id,
      timestamp: ride.created_at,
      user_id: ride.rider_id
    });
    
    // Add waiting time charge if applicable
    if (waitingTimeMinutes > 0) {
      // Get the base fare to determine waiting charge rate
      const originRegionId = await getRegionForPoint(
        ride.origin_lat,
        ride.origin_lng
      );
      
      if (!originRegionId) {
        throw new Error('Origin is outside of service area');
      }
      
      const baseFare = await getBaseFare(ride.vehicle_type_id, originRegionId);
      const waitingCharge = waitingTimeMinutes * baseFare.waiting_charge_per_minute;
      
      // Update the fare calculation with waiting charge
      fareEstimate.waiting_charge = waitingCharge;
      fareEstimate.sub_total += waitingCharge;
      fareEstimate.total_fare += waitingCharge;
      
      // Add to breakdown
      fareEstimate.breakdown.fees.push({
        name: 'Waiting Time',
        amount: waitingCharge,
        description: `Waiting time (${waitingTimeMinutes} min)`
      });
    }
    
    // Save the final fare to the database
    const { error: updateError } = await supabase
      .from('ride_fares')
      .upsert({
        ride_id: rideId,
        base_fare: fareEstimate.base_fare,
        distance_fare: fareEstimate.distance_fare,
        time_fare: fareEstimate.time_fare,
        waiting_charge: fareEstimate.waiting_charge,
        surge_multiplier: fareEstimate.surge_multiplier,
        time_multiplier: fareEstimate.time_multiplier,
        subtotal: fareEstimate.sub_total,
        taxes: fareEstimate.taxes,
        booking_fee: fareEstimate.booking_fee,
        total_fare: fareEstimate.total_fare,
        currency: fareEstimate.currency,
        breakdown: fareEstimate.breakdown,
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString()
      });
    
    if (updateError) {
      throw new Error(`Error saving fare details: ${updateError.message}`);
    }
    
    return fareEstimate;
  } catch (error: any) {
    console.error('Error calculating final fare:', error);
    throw new Error(`Failed to calculate final fare: ${error.message}`);
  }
}

/**
 * Get fare history for a ride
 */
export async function getRideFare(rideId: string) {
  const { data, error } = await supabase
    .from('ride_fares')
    .select('*')
    .eq('ride_id', rideId)
    .single();
  
  if (error) {
    throw new Error(`Error fetching ride fare: ${error.message}`);
  }
  
  return data;
}

/**
 * Get all pricing settings for a region (for admin dashboard)
 */
export async function getAllPricingSettingsForRegion(regionId: string) {
  try {
    // Get base fares for all vehicle types in this region
    const { data: baseFares, error: baseFaresError } = await supabase
      .from('base_fares')
      .select(`
        *,
        vehicle_types(id, name)
      `)
      .eq('region_id', regionId);
    
    if (baseFaresError) {
      throw new Error(`Error fetching base fares: ${baseFaresError.message}`);
    }
    
    // Get time multipliers
    const { data: timeMultipliers, error: timeMultipliersError } = await supabase
      .from('time_multipliers')
      .select('*')
      .eq('region_id', regionId);
    
    if (timeMultipliersError) {
      throw new Error(`Error fetching time multipliers: ${timeMultipliersError.message}`);
    }
    
    // Get surge configs
    const { data: surgeConfigs, error: surgeConfigsError } = await supabase
      .from('surge_configs')
      .select('*')
      .eq('region_id', regionId);
    
    if (surgeConfigsError) {
      throw new Error(`Error fetching surge configs: ${surgeConfigsError.message}`);
    }
    
    // Get distance thresholds for all vehicle types
    const { data: distanceThresholds, error: distanceThresholdsError } = await supabase
      .from('distance_thresholds')
      .select(`
        *,
        vehicle_types(id, name)
      `)
      .eq('region_id', regionId);
    
    if (distanceThresholdsError) {
      throw new Error(`Error fetching distance thresholds: ${distanceThresholdsError.message}`);
    }
    
    // Get zone overrides
    const { data: zoneOverrides, error: zoneOverridesError } = await supabase
      .from('zone_overrides')
      .select(`
        *,
        vehicle_types(id, name)
      `)
      .eq('region_id', regionId);
    
    if (zoneOverridesError) {
      throw new Error(`Error fetching zone overrides: ${zoneOverridesError.message}`);
    }
    
    // Get route overrides where this region is the origin
    const { data: routeOverrides, error: routeOverridesError } = await supabase
      .from('route_overrides')
      .select(`
        *,
        vehicle_types(id, name),
        from_region:from_region_id(id, name),
        to_region:to_region_id(id, name)
      `)
      .eq('from_region_id', regionId);
    
    if (routeOverridesError) {
      throw new Error(`Error fetching route overrides: ${routeOverridesError.message}`);
    }
    
    return {
      baseFares,
      timeMultipliers,
      surgeConfigs,
      distanceThresholds,
      zoneOverrides,
      routeOverrides
    };
  } catch (error: any) {
    console.error('Error fetching pricing settings:', error);
    throw new Error(`Failed to fetch pricing settings: ${error.message}`);
  }
} 
