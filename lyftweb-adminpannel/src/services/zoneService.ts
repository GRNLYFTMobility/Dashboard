'use server';

import { createClient } from '@supabase/supabase-js';

// Create Supabase client with environment variables
const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!;
const supabaseKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!;
const supabase = createClient(supabaseUrl, supabaseKey);

// Type definitions
export type Zone = {
  id: string;
  name: string;
  description: string | null;
  region_id: string;
  vehicle_type_id: string; // Not optional, required field
  fixed_fare: number | null;
  multiplier: number | null;
  is_active: boolean;
  polygon_coordinates: any; // GeoJSON polygon
  service_availability: boolean;
  dispatch_restrictions: any | null; // JSON containing any dispatch restrictions
  // Add new fields for service types availability
  service_types_availability: {
    [key: string]: boolean; // Maps service types (cab, bike, auto, toto) to availability
  } | null;
  // Time-based restrictions
  time_restrictions: {
    days_of_week?: number[]; // 0-6, where 0 is Sunday
    start_time?: string; // Format: "HH:MM", 24-hour
    end_time?: string; // Format: "HH:MM", 24-hour
    service_types?: string[]; // Restricted service types during this time
    message?: string; // Optional message to show users
  }[] | null;
  created_at: string;
  updated_at: string;
};

export type ZoneQueryParams = {
  name?: string;
  region_id?: string;
  vehicle_type_id?: string;
  is_active?: boolean;
  city_id?: string; // Add city_id for filtering zones by city
};

export type PointQuery = {
  latitude: number;
  longitude: number;
};

/**
 * Get all zones with optional filtering
 */
export async function getAllZones(params?: ZoneQueryParams) {
  let query = supabase
    .from('zone_overrides')
    .select(`
      *,
      pricing_regions (id, name, city_id),
      vehicle_types (id, name)
    `);
  
  if (params) {
    if (params.name) query = query.ilike('name', `%${params.name}%`);
    if (params.region_id) query = query.eq('region_id', params.region_id);
    if (params.vehicle_type_id) query = query.eq('vehicle_type_id', params.vehicle_type_id);
    if (params.is_active !== undefined) query = query.eq('is_active', params.is_active);
    
    // If city_id is provided, filter pricing_regions by city_id
    if (params.city_id) {
      // We need to use a different approach when filtering by city since it's in a related table
      query = query.filter('pricing_regions.city_id', 'eq', params.city_id);
    }
  }
  
  const { data, error } = await query.order('name');
  
  if (error) {
    throw new Error(`Error fetching zones: ${error.message}`);
  }
  
  return data as (Zone & { pricing_regions: any, vehicle_types: any })[];
}

/**
 * Get a zone by ID
 */
export async function getZoneById(id: string) {
  const { data, error } = await supabase
    .from('zone_overrides')
    .select(`
      *,
      pricing_regions (id, name),
      vehicle_types (id, name)
    `)
    .eq('id', id)
    .single();
  
  if (error) {
    throw new Error(`Error fetching zone: ${error.message}`);
  }
  
  return data as (Zone & { pricing_regions: any, vehicle_types: any });
}

/**
 * Create a new zone
 */
export async function createZone(zoneData: {
  name: string;
  description: string | null;
  region_id: string;
  vehicle_type_id: string;
  fixed_fare: number | null;
  multiplier: number | null;
  is_active: boolean;
  polygon_coordinates: any;
  service_availability: boolean;
  dispatch_restrictions: any | null;
  service_types_availability?: { [key: string]: boolean } | null;
  time_restrictions?: Array<{
    days_of_week?: number[];
    start_time?: string;
    end_time?: string;
    service_types?: string[];
    message?: string;
  }> | null;
}) {
  try {
    const { data, error } = await supabase
      .from('zone_overrides')
      .insert({
        name: zoneData.name,
        description: zoneData.description,
        region_id: zoneData.region_id,
        vehicle_type_id: zoneData.vehicle_type_id,
        fixed_fare: zoneData.fixed_fare,
        multiplier: zoneData.multiplier,
        is_active: zoneData.is_active,
        polygon_coordinates: zoneData.polygon_coordinates,
        service_availability: zoneData.service_availability,
        dispatch_restrictions: zoneData.dispatch_restrictions,
        service_types_availability: zoneData.service_types_availability || { cab: true, bike: true, auto: true, toto: true },
        time_restrictions: zoneData.time_restrictions
      })
      .select()
      .single();
    
    if (error) {
      throw error;
    }
    
    return data as Zone;
  } catch (error: any) {
    console.error('Error creating zone:', error);
    throw new Error(`Failed to create zone: ${error.message}`);
  }
}

/**
 * Update an existing zone
 */
export async function updateZone(
  id: string,
  zoneData: {
    name?: string;
    description?: string | null;
    region_id?: string;
    vehicle_type_id?: string;
    fixed_fare?: number | null;
    multiplier?: number | null;
    is_active?: boolean;
    polygon_coordinates?: any;
    service_availability?: boolean;
    dispatch_restrictions?: any | null;
    service_types_availability?: { [key: string]: boolean } | null;
    time_restrictions?: Array<{
      days_of_week?: number[];
      start_time?: string;
      end_time?: string;
      service_types?: string[];
      message?: string;
    }> | null;
  }
) {
  try {
    // Remove undefined values from zoneData
    const cleanZoneData = Object.fromEntries(
      Object.entries(zoneData).filter(([_, v]) => v !== undefined)
    );
    
    const { data, error } = await supabase
      .from('zone_overrides')
      .update({
        ...cleanZoneData,
        updated_at: new Date().toISOString()
      })
      .eq('id', id)
      .select()
      .single();
    
    if (error) {
      throw error;
    }
    
    return data as Zone;
  } catch (error: any) {
    console.error(`Error updating zone ${id}:`, error);
    throw new Error(`Failed to update zone: ${error.message}`);
  }
}

/**
 * Delete a zone
 */
export async function deleteZone(id: string) {
  const { error } = await supabase
    .from('zone_overrides')
    .delete()
    .eq('id', id);
  
  if (error) {
    throw new Error(`Error deleting zone: ${error.message}`);
  }
  
  return true;
}

/**
 * Get zones that contain a specific point
 */
export async function getZonesForPoint(point: PointQuery, vehicleTypeId?: string, regionId?: string) {
  // This would use a PostGIS query in a real implementation
  const { data, error } = await supabase.rpc('get_zones_for_point', {
    lat: point.latitude,
    lng: point.longitude,
    vehicle_type_id: vehicleTypeId || null,
    region_id: regionId || null
  });
  
  if (error) {
    throw new Error(`Error fetching zones for point: ${error.message}`);
  }
  
  return data as Zone[];
}

/**
 * Get all zones for map visualization (optimized format)
 * Returns a simplified version of zones for efficient map rendering
 */
export async function getZonesForMap(regionId?: string) {
  let query = supabase
    .from('zone_overrides')
    .select(`
      id,
      name,
      region_id,
      vehicle_type_id,
      is_active,
      polygon_coordinates,
      service_availability
    `);
  
  if (regionId) {
    query = query.eq('region_id', regionId);
  }
  
  query = query.eq('is_active', true);
  
  const { data, error } = await query;
  
  if (error) {
    throw new Error(`Error fetching zones for map: ${error.message}`);
  }
  
  return data.map(zone => ({
    id: zone.id,
    name: zone.name,
    polygon: zone.polygon_coordinates,
    isActive: zone.is_active,
    serviceAvailable: zone.service_availability
  }));
}

/**
 * Check if a driver is within an active zone
 * Used for real-time tracking and dispatch
 */
export async function isDriverInActiveZone(driverId: string, point: PointQuery) {
  // First get the driver's vehicle type
  const { data: driver, error: driverError } = await supabase
    .from('drivers')
    .select('vehicle_type_id')
    .eq('id', driverId)
    .single();
  
  if (driverError) {
    throw new Error(`Error fetching driver information: ${driverError.message}`);
  }
  
  // Get all zones that contain this point for the vehicle type
  const zones = await getZonesForPoint(point, driver.vehicle_type_id);
  
  // Check if any zones restrict service availability
  return zones.every(zone => zone.service_availability !== false);
}

/**
 * Check if a ride request is valid for zones at pickup and dropoff
 */
export async function validateRideZones(pickup: PointQuery, dropoff: PointQuery, vehicleTypeId: string) {
  // Get zones for pickup and dropoff points
  const pickupZones = await getZonesForPoint(pickup, vehicleTypeId);
  const dropoffZones = await getZonesForPoint(dropoff, vehicleTypeId);
  
  // Check if service is available in all applicable zones
  const pickupAllowed = pickupZones.every(zone => zone.service_availability !== false);
  const dropoffAllowed = dropoffZones.every(zone => zone.service_availability !== false);
  
  // Get any dispatch restrictions
  const restrictions = [...pickupZones, ...dropoffZones]
    .filter(zone => zone.dispatch_restrictions)
    .map(zone => zone.dispatch_restrictions);
  
  return {
    isValid: pickupAllowed && dropoffAllowed,
    pickupAllowed,
    dropoffAllowed,
    restrictions
  };
}

/**
 * Check if a service type is available in a zone at a specific time
 * Returns service availability status and reason if not available
 */
export async function checkServiceAvailabilityInZone(
  zoneId: string,
  serviceType: string,
  timestamp: Date = new Date()
): Promise<{ isAvailable: boolean; reason?: string }> {
  try {
    // Get zone data
    const { data: zone, error } = await supabase
      .from('zone_overrides')
      .select('service_availability, service_types_availability, time_restrictions')
      .eq('id', zoneId)
      .eq('is_active', true)
      .single();
    
    if (error) {
      throw error;
    }
    
    // If zone does not exist or is not active
    if (!zone) {
      return { isAvailable: false, reason: 'Zone not found or not active' };
    }
    
    // Check overall service availability in zone
    if (!zone.service_availability) {
      return { isAvailable: false, reason: 'Service is not available in this zone' };
    }
    
    // Check service type availability
    if (zone.service_types_availability && 
        serviceType in zone.service_types_availability && 
        !zone.service_types_availability[serviceType]) {
      return { 
        isAvailable: false, 
        reason: `${serviceType.charAt(0).toUpperCase() + serviceType.slice(1)} service is not available in this zone` 
      };
    }
    
    // Check time-based restrictions
    if (zone.time_restrictions && zone.time_restrictions.length > 0) {
      const dayOfWeek = timestamp.getDay(); // 0-6, where 0 is Sunday
      const hours = timestamp.getHours();
      const minutes = timestamp.getMinutes();
      const currentTime = `${hours.toString().padStart(2, '0')}:${minutes.toString().padStart(2, '0')}`;
      
      // Check each time restriction
      for (const restriction of zone.time_restrictions) {
        // Skip if days_of_week is specified and the current day is not included
        if (restriction.days_of_week && 
            !restriction.days_of_week.includes(dayOfWeek)) {
          continue;
        }
        
        // Skip if time range is not specified
        if (!restriction.start_time || !restriction.end_time) {
          continue;
        }
        
        // Check if current time is within restricted time range
        const isWithinTimeRange = currentTime >= restriction.start_time && 
                                 currentTime <= restriction.end_time;
        
        // Check if this service type is restricted during this time
        const isServiceRestricted = restriction.service_types && 
                                   restriction.service_types.includes(serviceType);
        
        // If within restricted time range and service is restricted
        if (isWithinTimeRange && isServiceRestricted) {
          return { 
            isAvailable: false, 
            reason: restriction.message || 
                    `${serviceType.charAt(0).toUpperCase() + serviceType.slice(1)} service is not available in this zone from ${restriction.start_time} to ${restriction.end_time}` 
          };
        }
      }
    }
    
    // If no restrictions apply, service is available
    return { isAvailable: true };
  } catch (error: any) {
    console.error(`Error checking service availability for zone ${zoneId}:`, error);
    throw new Error(`Failed to check service availability: ${error.message}`);
  }
} 
