'use server';

import { createClient } from '@supabase/supabase-js';

// Create Supabase client with environment variables
const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!;
const supabaseKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!;
const supabase = createClient(supabaseUrl, supabaseKey);

// Type definitions
export type City = {
  id: string;
  name: string;
  code: string;
  description: string | null;
  is_active: boolean;
  coordinates: {
    latitude: number;
    longitude: number;
  } | null;
  boundary_polygon: any | null; // GeoJSON polygon
  timezone: string;
  created_at: string;
  updated_at: string;
};

export type CityQueryParams = {
  name?: string;
  code?: string;
  is_active?: boolean;
};

/**
 * Get all cities with optional filtering
 */
export async function getAllCities(params?: CityQueryParams) {
  let query = supabase
    .from('cities')
    .select('*');
  
  if (params) {
    if (params.name) query = query.ilike('name', `%${params.name}%`);
    if (params.code) query = query.ilike('code', `%${params.code}%`);
    if (params.is_active !== undefined) query = query.eq('is_active', params.is_active);
  }
  
  const { data, error } = await query.order('name');
  
  if (error) {
    throw new Error(`Error fetching cities: ${error.message}`);
  }
  
  return data as City[];
}

/**
 * Get a city by ID
 */
export async function getCityById(id: string) {
  const { data, error } = await supabase
    .from('cities')
    .select('*')
    .eq('id', id)
    .single();
  
  if (error) {
    throw new Error(`Error fetching city: ${error.message}`);
  }
  
  return data as City;
}

/**
 * Create a new city
 */
export async function createCity(cityData: {
  name: string;
  code: string;
  description: string | null;
  is_active?: boolean;
  coordinates?: {
    latitude: number;
    longitude: number;
  } | null;
  boundary_polygon?: any | null;
  timezone?: string;
}) {
  try {
    const { data, error } = await supabase
      .from('cities')
      .insert({
        name: cityData.name,
        code: cityData.code,
        description: cityData.description,
        is_active: cityData.is_active !== undefined ? cityData.is_active : true,
        coordinates: cityData.coordinates,
        boundary_polygon: cityData.boundary_polygon,
        timezone: cityData.timezone || 'Asia/Kolkata'
      })
      .select()
      .single();
    
    if (error) {
      throw error;
    }
    
    return data as City;
  } catch (error: any) {
    console.error('Error creating city:', error);
    throw new Error(`Failed to create city: ${error.message}`);
  }
}

/**
 * Update an existing city
 */
export async function updateCity(
  id: string,
  cityData: {
    name?: string;
    code?: string;
    description?: string | null;
    is_active?: boolean;
    coordinates?: {
      latitude: number;
      longitude: number;
    } | null;
    boundary_polygon?: any | null;
    timezone?: string;
  }
) {
  try {
    // Remove undefined values from cityData
    const cleanCityData = Object.fromEntries(
      Object.entries(cityData).filter(([_, v]) => v !== undefined)
    );
    
    const { data, error } = await supabase
      .from('cities')
      .update({
        ...cleanCityData,
        updated_at: new Date().toISOString()
      })
      .eq('id', id)
      .select()
      .single();
    
    if (error) {
      throw error;
    }
    
    return data as City;
  } catch (error: any) {
    console.error('Error updating city:', error);
    throw new Error(`Failed to update city: ${error.message}`);
  }
}

/**
 * Delete a city
 */
export async function deleteCity(id: string) {
  // First, check if city is being used by any pricing_regions
  const { data: regions, error: regionError } = await supabase
    .from('pricing_regions')
    .select('id')
    .eq('city_id', id);
  
  if (regionError) {
    throw new Error(`Error checking city usage: ${regionError.message}`);
  }
  
  if (regions && regions.length > 0) {
    throw new Error(`Cannot delete city as it is associated with ${regions.length} pricing regions`);
  }
  
  const { error } = await supabase
    .from('cities')
    .delete()
    .eq('id', id);
  
  if (error) {
    throw new Error(`Error deleting city: ${error.message}`);
  }
  
  return true;
}

/**
 * Get all pricing regions for a city
 */
export async function getRegionsForCity(cityId: string) {
  const { data, error } = await supabase.rpc('get_regions_for_city', {
    city_id: cityId
  });
  
  if (error) {
    throw new Error(`Error fetching regions for city: ${error.message}`);
  }
  
  return data;
}

/**
 * Get all zones for a city
 */
export async function getZonesForCity(cityId: string) {
  const { data, error } = await supabase.rpc('get_zones_for_city', {
    city_id: cityId
  });
  
  if (error) {
    throw new Error(`Error fetching zones for city: ${error.message}`);
  }
  
  return data;
}

/**
 * Set a city as the active city for the current session
 */
export async function getActiveCities() {
  const { data, error } = await supabase
    .from('cities')
    .select('*')
    .eq('is_active', true)
    .order('name');
  
  if (error) {
    throw new Error(`Error fetching active cities: ${error.message}`);
  }
  
  return data as City[];
} 
