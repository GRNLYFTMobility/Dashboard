import { createClient } from '@supabase/supabase-js';
import { getDispatchModeForRide } from './dispatchSettingsService';

// Create Supabase client with environment variables
const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!;
const supabaseKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!;
const supabase = createClient(supabaseUrl, supabaseKey);

export interface BookingFilters {
  status?: string;
  rider_id?: string;
  driver_id?: string;
  service_type?: string;
  start_date?: string;
  end_date?: string;
  dispatch_mode?: string;
}

export interface BookingData {
  id?: string;
  rider_id: string;
  driver_id?: string;
  pickup_location_id?: string;
  dropoff_location_id?: string;
  status: string;
  service_type: string;
  scheduled_time?: string;
  fare_estimate?: number;
  distance_estimate?: number;
  duration_estimate?: number;
  dispatch_mode?: string;
}

export interface BookingHistoryEntry {
  id: string;
  booking_id: string;
  action: string;
  previous_status?: string;
  new_status: string;
  changed_by?: string;
  changed_by_user?: {
    full_name: string;
    email: string;
  };
  details: any;
  created_at: string;
}

/**
 * Get bookings with filtering options
 */
export async function getBookings(filters: BookingFilters = {}) {
  try {
    let query = supabase
      .from('bookings')
      .select(`
        id, 
        rider_id, 
        driver_id,
        status, 
        service_type, 
        scheduled_time,
        fare_estimate,
        distance_estimate,
        duration_estimate,
        dispatch_mode,
        pickup_location_id,
        dropoff_location_id,
        created_at,
        updated_at,
        riders:rider_id (
          id,
          full_name,
          phone,
          email
        ),
        drivers:driver_id (
          id,
          full_name,
          phone,
          service_type
        ),
        pickup:pickup_location_id (
          latitude,
          longitude,
          address
        ),
        dropoff:dropoff_location_id (
          latitude,
          longitude,
          address
        )
      `);

    // Apply filters
    if (filters.status && filters.status !== 'all') {
      query = query.eq('status', filters.status);
    }
    
    if (filters.rider_id) {
      query = query.eq('rider_id', filters.rider_id);
    }
    
    if (filters.driver_id) {
      query = query.eq('driver_id', filters.driver_id);
    }
    
    if (filters.service_type && filters.service_type !== 'all') {
      query = query.eq('service_type', filters.service_type);
    }
    
    if (filters.dispatch_mode && filters.dispatch_mode !== 'all') {
      query = query.eq('dispatch_mode', filters.dispatch_mode);
    }
    
    if (filters.start_date && filters.end_date) {
      query = query
        .gte('scheduled_time', filters.start_date)
        .lte('scheduled_time', filters.end_date);
    } else if (filters.start_date) {
      query = query.gte('scheduled_time', filters.start_date);
    } else if (filters.end_date) {
      query = query.lte('scheduled_time', filters.end_date);
    }
    
    // Execute the query
    const { data, error } = await query.order('scheduled_time', { ascending: true });
    
    if (error) throw error;
    
    return { data, error: null };
  } catch (error: any) {
    console.error('Error fetching bookings:', error);
    return { data: null, error: error.message };
  }
}

/**
 * Get a specific booking by ID with all details
 */
export async function getBookingById(bookingId: string) {
  try {
    const { data, error } = await supabase
      .from('bookings')
      .select(`
        id, 
        rider_id, 
        driver_id,
        status, 
        service_type, 
        scheduled_time,
        fare_estimate,
        distance_estimate,
        duration_estimate,
        dispatch_mode,
        pickup_location_id,
        dropoff_location_id,
        created_at,
        updated_at,
        riders:rider_id (
          id,
          full_name,
          phone,
          email
        ),
        drivers:driver_id (
          id,
          full_name,
          phone,
          service_type
        ),
        pickup:pickup_location_id (
          latitude,
          longitude,
          address
        ),
        dropoff:dropoff_location_id (
          latitude,
          longitude,
          address
        )
      `)
      .eq('id', bookingId)
      .single();
    
    if (error) throw error;
    
    return { data, error: null };
  } catch (error: any) {
    console.error(`Error fetching booking ${bookingId}:`, error);
    return { data: null, error: error.message };
  }
}

/**
 * Create a new booking
 */
export async function createBooking(bookingData: BookingData) {
  try {
    // If dispatch mode is not provided, set it to the global default
    if (!bookingData.dispatch_mode) {
      const { data: dispatchConfig } = await supabase
        .from('dispatch_config')
        .select('global_dispatch_mode')
        .limit(1)
        .single();
      
      bookingData.dispatch_mode = dispatchConfig?.global_dispatch_mode || 'manual';
    }
    
    const { data, error } = await supabase
      .from('bookings')
      .insert(bookingData)
      .select('id')
      .single();
    
    if (error) throw error;
    
    return { data, error: null };
  } catch (error: any) {
    console.error('Error creating booking:', error);
    return { data: null, error: error.message };
  }
}

/**
 * Update a booking
 */
export async function updateBooking(bookingId: string, bookingData: Partial<BookingData>) {
  try {
    const { data, error } = await supabase
      .from('bookings')
      .update({
        ...bookingData,
        updated_at: new Date().toISOString()
      })
      .eq('id', bookingId)
      .select()
      .single();
    
    if (error) throw error;
    
    return { data, error: null };
  } catch (error: any) {
    console.error(`Error updating booking ${bookingId}:`, error);
    return { data: null, error: error.message };
  }
}

/**
 * Cancel a booking
 */
export async function cancelBooking(bookingId: string, reason?: string) {
  try {
    const { data, error } = await supabase
      .from('bookings')
      .update({ 
        status: 'cancelled',
        updated_at: new Date().toISOString()
      })
      .eq('id', bookingId)
      .select()
      .single();
    
    if (error) throw error;
    
    // Add cancellation reason to history if provided
    if (reason) {
      const { error: historyError } = await supabase
        .from('booking_history')
        .insert({
          booking_id: bookingId,
          action: 'cancelled',
          previous_status: data.status,
          new_status: 'cancelled',
          details: { reason }
        });
      
      if (historyError) throw historyError;
    }
    
    return { data, error: null };
  } catch (error: any) {
    console.error(`Error cancelling booking ${bookingId}:`, error);
    return { data: null, error: error.message };
  }
}

/**
 * Assign a driver to a booking
 */
export async function assignDriverToBooking(bookingId: string, driverId: string) {
  try {
    // Check if driver exists and is available
    const { data: driver, error: driverError } = await supabase
      .from('drivers')
      .select('id, status')
      .eq('id', driverId)
      .single();
    
    if (driverError) throw driverError;
    
    if (driver.status !== 'active') {
      throw new Error('Driver is not active');
    }
    
    // Update the booking with the driver
    const { data, error } = await supabase
      .from('bookings')
      .update({
        driver_id: driverId,
        status: 'confirmed',
        updated_at: new Date().toISOString()
      })
      .eq('id', bookingId)
      .select()
      .single();
    
    if (error) throw error;
    
    return { data, error: null };
  } catch (error: any) {
    console.error(`Error assigning driver to booking ${bookingId}:`, error);
    return { data: null, error: error.message };
  }
}

/**
 * Get booking history
 */
export async function getBookingHistory(bookingId: string) {
  try {
    const { data, error } = await supabase
      .from('booking_history')
      .select(`
        id,
        booking_id,
        action,
        previous_status,
        new_status,
        changed_by,
        details,
        created_at,
        users:changed_by (
          full_name,
          email
        )
      `)
      .eq('booking_id', bookingId)
      .order('created_at', { ascending: false });
    
    if (error) throw error;
    
    return { data, error: null };
  } catch (error: any) {
    console.error(`Error fetching booking history for ${bookingId}:`, error);
    return { data: null, error: error.message };
  }
}

/**
 * Update booking dispatch mode
 */
export async function updateBookingDispatchMode(bookingId: string, dispatchMode: string) {
  try {
    const { data, error } = await supabase
      .from('bookings')
      .update({
        dispatch_mode: dispatchMode,
        updated_at: new Date().toISOString()
      })
      .eq('id', bookingId)
      .select()
      .single();
    
    if (error) throw error;
    
    return { data, error: null };
  } catch (error: any) {
    console.error(`Error updating booking dispatch mode for ${bookingId}:`, error);
    return { data: null, error: error.message };
  }
} 
