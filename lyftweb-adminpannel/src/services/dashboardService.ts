'use client';

import { supabase } from '../lib/supabaseClient';

// Types for filtering dashboard data
export type DashboardFilters = {
  timeRange?: 'today' | 'week' | 'month' | 'year';
  startDate?: string;
  endDate?: string;
  city?: string;
  zone?: string;
  status?: string;
  page?: number;
  pageSize?: number;
  sortBy?: string;
  sortDirection?: 'asc' | 'desc';
};

// Define activity interface to match server-side
interface Activity {
  id: string;
  type: string;
  title: string;
  description: string;
  timestamp: Date;
  icon: string;
  relativeTime?: string;
}

// Define TopDriver interface
interface TopDriver {
  id: string;
  name: string;
  rating: number;
  totalRides: number;
  initials: string;
  city?: string;
}

// Helper to get date range from timeRange
const getDateRangeFromTimeRange = (timeRange: string = 'today'): { startDate: string, endDate: string } => {
  const now = new Date();
  const endDate = now.toISOString();
  let startDate: Date;
  
  switch (timeRange) {
    case 'today':
      startDate = new Date(now.setHours(0, 0, 0, 0));
      break;
    case 'week':
      startDate = new Date(now);
      startDate.setDate(now.getDate() - 7);
      break;
    case 'month':
      startDate = new Date(now);
      startDate.setMonth(now.getMonth() - 1);
      break;
    case 'year':
      startDate = new Date(now);
      startDate.setFullYear(now.getFullYear() - 1);
      break;
    default:
      startDate = new Date(now.setHours(0, 0, 0, 0));
  }
  
  return {
    startDate: startDate.toISOString(),
    endDate
  };
};

// Apply date filters to a query based on timeRange
const applyDateFilters = (query: any, filters: DashboardFilters) => {
  if (filters.startDate && filters.endDate) {
    return query
      .gte('created_at', filters.startDate)
      .lte('created_at', filters.endDate);
  }
  
  const { startDate, endDate } = getDateRangeFromTimeRange(filters.timeRange);
  return query
    .gte('created_at', startDate)
    .lte('created_at', endDate);
};

// Apply common filters to a query
const applyCommonFilters = (query: any, filters: DashboardFilters) => {
  let filteredQuery = applyDateFilters(query, filters);
  
  if (filters.city) {
    filteredQuery = filteredQuery.eq('city_name', filters.city);
  }
  
  if (filters.zone) {
    filteredQuery = filteredQuery.eq('pickup_zone', filters.zone);
  }
  
  if (filters.status) {
    filteredQuery = filteredQuery.eq('status', filters.status);
  }
  
  return filteredQuery;
};

// Apply pagination
const applyPagination = (query: any, filters: DashboardFilters) => {
  const page = filters.page || 1;
  const pageSize = filters.pageSize || 10;
  const startIndex = (page - 1) * pageSize;
  
  return query
    .range(startIndex, startIndex + pageSize - 1);
};

// Apply sorting
const applySorting = (query: any, filters: DashboardFilters) => {
  if (filters.sortBy) {
    const direction = filters.sortDirection || 'desc';
    return query.order(filters.sortBy, { ascending: direction === 'asc' });
  }
  
  // Default sort by created_at desc
  return query.order('created_at', { ascending: false });
};

// RECENT BOOKINGS
export const getRecentBookings = async (filters: DashboardFilters = {}) => {
  try {
    let query = supabase
      .from('rides')
      .select(`
        id, 
        created_at, 
        status,
        fare,
        pickup_location_id,
        dropoff_location_id,
        riders:rider_id (
          id,
          full_name
        ),
        drivers:driver_id (
          id,
          full_name
        ),
        service_type,
        city_name
      `);
    
    query = applyCommonFilters(query, filters);
    query = applySorting(query, filters);
    
    // Get total count first
    const { count: totalCount, error: countError } = await supabase
      .from('rides')
      .select('*', { count: 'exact', head: true });
    
    if (countError) throw countError;
    
    // Apply pagination
    query = applyPagination(query, filters);
    
    // Execute query
    const { data, error } = await query;
    
    if (error) throw error;
    
    // Process bookings data for display
    const bookings = data?.map((booking: any) => ({
      id: booking.id,
      customer: booking.riders?.full_name || 'Unknown',
      from: booking.pickup_location_id || 'Unknown',
      to: booking.dropoff_location_id || 'Unknown',
      amount: booking.fare || 0,
      status: booking.status,
      date: new Date(booking.created_at).toLocaleString(),
      city: booking.city_name || 'Unknown',
      driver: booking.drivers?.full_name || 'Unassigned',
      serviceType: booking.service_type || 'Standard'
    })) || [];
    
    return {
      bookings,
      totalCount: totalCount || 0
    };
  } catch (error) {
    console.error('Error getting recent bookings:', error);
    return { bookings: [], totalCount: 0 };
  }
};

// RECENT ACTIVITIES
export const getRecentActivities = async (filters: DashboardFilters = {}) => {
  try {
    const { startDate, endDate } = getDateRangeFromTimeRange(filters.timeRange);
    
    // Get completed rides for activity feed
    let completedRides: any[] = [];
    try {
      const { data, error } = await supabase
        .from('rides')
        .select(`
          id,
          created_at,
          drivers:driver_id (
            id,
            full_name
          )
        `)
        .eq('status', 'completed')
        .gte('created_at', startDate)
        .lte('created_at', endDate)
        .order('created_at', { ascending: false })
        .limit(filters.pageSize || 10);
      
      if (!error) {
        completedRides = data || [];
      } else {
        console.error('Error fetching completed rides:', error);
      }
    } catch (err) {
      console.error('Exception fetching completed rides:', err);
    }
    
    // Get newly registered drivers
    let newDrivers: any[] = [];
    try {
      const { data, error } = await supabase
        .from('drivers')
        .select(`
          id,
          full_name,
          city_name,
          created_at
        `)
        .gte('created_at', startDate)
        .lte('created_at', endDate)
        .order('created_at', { ascending: false })
        .limit(filters.pageSize || 10);
      
      if (!error) {
        newDrivers = data || [];
      } else {
        console.error('Error fetching new drivers:', error);
      }
    } catch (err) {
      console.error('Exception fetching new drivers:', err);
    }
    
    // Combine all activities and format them
    let activities: Activity[] = [
      ...(completedRides?.map((ride: any) => ({
        id: `ride_${ride.id}`,
        type: 'ride_completed',
        title: 'New ride completed',
        description: `Driver: ${ride.drivers?.full_name || 'Unknown'}`,
        timestamp: new Date(ride.created_at),
        icon: 'CheckCircle'
      })) || []),
      
      ...(newDrivers?.map((driver: any) => ({
        id: `driver_${driver.id}`,
        type: 'driver_registered',
        title: 'New driver registered',
        description: `${driver.full_name} from ${driver.city_name || 'Unknown'}`,
        timestamp: new Date(driver.created_at),
        icon: 'Users'
      })) || [])
    ];
    
    // Sort by timestamp (most recent first)
    activities.sort((a, b) => b.timestamp.getTime() - a.timestamp.getTime());
    
    // Apply pagination
    const page = filters.page || 1;
    const pageSize = filters.pageSize || 10;
    const startIndex = (page - 1) * pageSize;
    const paginatedActivities = activities.slice(startIndex, startIndex + pageSize);
    
    // Format timestamps relative to now
    paginatedActivities.forEach(activity => {
      const minutesAgo = Math.floor((Date.now() - activity.timestamp.getTime()) / (1000 * 60));
      
      if (minutesAgo < 60) {
        activity.relativeTime = `${minutesAgo} mins ago`;
      } else if (minutesAgo < 24 * 60) {
        const hours = Math.floor(minutesAgo / 60);
        activity.relativeTime = `${hours} hour${hours > 1 ? 's' : ''} ago`;
      } else {
        const days = Math.floor(minutesAgo / (60 * 24));
        activity.relativeTime = `${days} day${days > 1 ? 's' : ''} ago`;
      }
    });
    
    return {
      activities: paginatedActivities,
      totalCount: activities.length
    };
  } catch (error) {
    console.error('Error getting recent activities:', error);
    return { activities: [], totalCount: 0 };
  }
};

// TOP DRIVERS
export const getTopDrivers = async (filters: DashboardFilters = {}) => {
  try {
    const { startDate, endDate } = getDateRangeFromTimeRange(filters.timeRange);
    
    // Get top drivers by completed rides and rating
    const { data, error } = await supabase
      .from('drivers')
      .select(`
        id,
        full_name,
        rating,
        city_name,
        rides(
          id, 
          status,
          created_at
        )
      `)
      .eq('rides.status', 'completed')
      .gte('rides.created_at', startDate)
      .lte('rides.created_at', endDate)
      .order('rating', { ascending: false });
    
    if (error) throw error;
    
    // Process driver data
    const drivers = data?.map((driver: any) => ({
      id: driver.id,
      name: driver.full_name,
      rating: driver.rating || 0,
      totalRides: driver.rides?.length || 0,
      initials: driver.full_name.split(' ').map((n: string) => n[0]).join(''),
      city: driver.city_name || undefined
    })) || [];
    
    // Sort by total rides
    drivers.sort((a, b) => b.totalRides - a.totalRides);
    
    // Apply pagination
    const page = filters.page || 1;
    const pageSize = filters.pageSize || 10;
    const startIndex = (page - 1) * pageSize;
    const paginatedDrivers = drivers.slice(startIndex, startIndex + pageSize);
    
    return {
      drivers: paginatedDrivers,
      totalCount: drivers.length
    };
  } catch (error) {
    console.error('Error getting top drivers:', error);
    return { drivers: [], totalCount: 0 };
  }
};

// Get Cities for Filters
export const getCities = async () => {
  try {
    const { data, error } = await supabase
      .from('cities')
      .select('id, name')
      .order('name');
    
    if (error) throw error;
    
    return Array.isArray(data) ? data : [];
  } catch (error) {
    console.error('Error getting cities:', error);
    return [];
  }
};

// Get Zones for Filters
export const getZones = async (cityId?: string) => {
  try {
    let query = supabase
      .from('zones')
      .select('id, name, city_id')
      .order('name');
    
    if (cityId) {
      query = query.eq('city_id', cityId);
    }
    
    const { data, error } = await query;
    
    if (error) throw error;
    
    return Array.isArray(data) ? data : [];
  } catch (error) {
    console.error('Error getting zones:', error);
    return [];
  }
}; 
