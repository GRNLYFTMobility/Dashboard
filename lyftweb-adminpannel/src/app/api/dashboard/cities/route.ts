import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';
import { corsMiddleware, handleOptionsRequest } from '../../cors-middleware';

// Get Supabase credentials from environment variables
const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!;
const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY!;

// Initialize Supabase client with service role key for admin access
const supabase = createClient(supabaseUrl, supabaseServiceKey);

// Handle OPTIONS requests for CORS preflight
export const OPTIONS = (request: NextRequest) => {
  return handleOptionsRequest(request);
};

// Get cities data with CORS handling
export const GET = corsMiddleware(async (request: NextRequest) => {
  try {
    // First try to get cities from the cities table
    let { data: cities, error } = await supabase
      .from('cities')
      .select('id, name')
      .order('name');
    
    // If there's an error or no cities table, fall back to distinct city_name values
    if (error || !cities || cities.length === 0) {
      
      
      // Get distinct city_name values from rides
      const { data: rideCities, error: rideError } = await supabase
        .from('rides')
        .select('city_name')
        .not('city_name', 'is', null)
        .order('city_name');
      
      // Get distinct city_name values from drivers
      const { data: driverCities, error: driverError } = await supabase
        .from('drivers')
        .select('city_name')
        .not('city_name', 'is', null)
        .order('city_name');
      
      if (rideError && driverError) {
        throw new Error('Failed to fetch city names');
      }
      
      // Combine and deduplicate city names
      const uniqueCities = new Set<string>();
      
      // Add city names from rides
      if (rideCities) {
        rideCities.forEach(item => {
          if (item.city_name) uniqueCities.add(item.city_name);
        });
      }
      
      // Add city names from drivers
      if (driverCities) {
        driverCities.forEach(item => {
          if (item.city_name) uniqueCities.add(item.city_name);
        });
      }
      
      // Convert to array of objects with id and name
      cities = Array.from(uniqueCities).map(name => ({
        id: name,
        name
      }));
    }
    
    return NextResponse.json(cities);
  } catch (error) {
    if (process.env.NODE_ENV !== "production") {
      console.error('Error fetching cities:', error);
    }
    return NextResponse.json(
      { error: 'Failed to fetch cities' },
      { status: 500 }
    );
  }
}); 
