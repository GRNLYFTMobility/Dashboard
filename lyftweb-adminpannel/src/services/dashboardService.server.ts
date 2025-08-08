import { createClient } from '@supabase/supabase-js';

// Define explicit types for the database records
interface Rider {
  id: string;
  full_name: string;
}

interface Driver {
  id: string;
  full_name: string;
  avg_rating?: number;
  rides?: any[];
}

interface TopDriver {
  id: string;
  name: string;
  rating: number;
  totalRides: number;
  initials: string;
  city?: string;
}

interface ServiceType {
  id: string;
  name: string;
}

interface City {
  id: string;
  name: string;
}

interface Zone {
  id: string;
  name: string;
  city_id?: string;
}

interface Booking {
  id: string;
  created_at: string;
  status: string;
  fare: number;
  pickup_location_id: string;
  dropoff_location_id: string;
  riders: Rider;
  drivers: Driver;
  service_types: ServiceType;
  city_name: string;
}

interface Activity {
  id: string;
  type: string;
  title: string;
  description: string;
  timestamp: Date;
  icon: string;
  relativeTime?: string;
}

// Create supabase client with error handling
const createSupabaseClient = () => {
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const supabaseKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  
  if (!supabaseUrl || !supabaseKey) {
    process.env.NODE_ENV !== "production" && console.warn('Supabase credentials not found. Using mock data.');
    return null;
  }
  
  try {
    return createClient(supabaseUrl, supabaseKey);
  } catch (error) {
    console.error('Error creating Supabase client:', error);
    return null;
  }
};

const supabase = createSupabaseClient();

// MOCK DATA for when Supabase client is not available
const MOCK_BOOKINGS = [
  {
    id: 'booking-001',
    customer: 'John Doe',
    from: 'Indiranagar, Bangalore',
    to: 'Electronic City, Bangalore',
    amount: 350,
    status: 'completed',
    date: new Date().toLocaleString(),
    city: 'Bangalore',
    driver: 'Rahul Kumar',
    serviceType: 'Premium'
  },
  {
    id: 'booking-002',
    customer: 'Alice Smith',
    from: 'Koramangala, Bangalore',
    to: 'Airport, Bangalore',
    amount: 650,
    status: 'completed',
    date: new Date(Date.now() - 3600000).toLocaleString(),
    city: 'Bangalore',
    driver: 'Arjun Singh',
    serviceType: 'SUV'
  }
];

const MOCK_ACTIVITIES = [
  {
    id: 'activity-001',
    type: 'ride_completed',
    title: 'New ride completed',
    description: 'Driver: Anil Kumar',
    timestamp: new Date(),
    icon: 'CheckCircle',
    relativeTime: '5 mins ago'
  },
  {
    id: 'activity-002',
    type: 'driver_registered',
    title: 'New driver registered',
    description: 'Manish Patel from Delhi',
    timestamp: new Date(Date.now() - 7200000),
    icon: 'Users',
    relativeTime: '2 hours ago'
  }
];

const MOCK_DRIVERS = [
  {
    id: 'driver-001',
    name: 'Rajesh Kumar',
    rating: 4.8,
    totalRides: 156,
    initials: 'RK',
    city: 'Bangalore'
  },
  {
    id: 'driver-002',
    name: 'Suresh Patel',
    rating: 4.9,
    totalRides: 132,
    initials: 'SP',
    city: 'Delhi'
  },
  {
    id: 'driver-003',
    name: 'Priya Sharma',
    rating: 4.7,
    totalRides: 98,
    initials: 'PS',
    city: 'Mumbai'
  }
];

const MOCK_CITIES = [
  { id: 'city-001', name: 'Bangalore' },
  { id: 'city-002', name: 'Delhi' },
  { id: 'city-003', name: 'Mumbai' }
];

const MOCK_ZONES = [
  { id: 'zone-001', name: 'Central', city_id: 'city-001' },
  { id: 'zone-002', name: 'East', city_id: 'city-001' },
  { id: 'zone-003', name: 'South', city_id: 'city-001' }
];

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
  if (!supabase) {
    return { 
      bookings: MOCK_BOOKINGS.map(b => ({
        id: b.id,
        created_at: b.date,
        status: b.status,
        fare: b.amount,
        pickup_location_id: b.from,
        dropoff_location_id: b.to,
        riders: { name: b.customer },
        drivers: { name: b.driver },
        service_type: b.serviceType,
        city_name: b.city
      })),
      totalCount: MOCK_BOOKINGS.length
    };
  }
  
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
    
    // Apply filters
    query = applyCommonFilters(query, filters);
    
    // Apply sorting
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
    
    return {
      bookings: data || [],
      totalCount: totalCount || 0
    };
  } catch (error) {
    console.error('Error getting recent bookings:', error);
    return { 
      bookings: MOCK_BOOKINGS.map(b => ({
        id: b.id,
        created_at: b.date,
        status: b.status,
        fare: b.amount,
        pickup_location_id: b.from,
        dropoff_location_id: b.to,
        riders: { name: b.customer },
        drivers: { name: b.driver },
        service_type: b.serviceType,
        city_name: b.city
      })),
      totalCount: MOCK_BOOKINGS.length
    };
  }
};

// RECENT ACTIVITIES
export const getRecentActivities = async (filters: DashboardFilters = {}) => {
  if (!supabase) {
    return { 
      activities: MOCK_ACTIVITIES, 
      totalCount: MOCK_ACTIVITIES.length 
    };
  }
  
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
      })) || []),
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
    return { 
      activities: MOCK_ACTIVITIES, 
      totalCount: MOCK_ACTIVITIES.length 
    };
  }
};

// TOP DRIVERS
export const getTopDrivers = async (filters: DashboardFilters = {}) => {
  if (!supabase) {
    return { 
      drivers: MOCK_DRIVERS,
      totalCount: MOCK_DRIVERS.length
    };
  }
  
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
    const drivers: TopDriver[] = data?.map((driver: any) => ({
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
    return { 
      drivers: MOCK_DRIVERS,
      totalCount: MOCK_DRIVERS.length 
    };
  }
};

// Get Cities for Filters
export const getCities = async () => {
  if (!supabase) {
    return MOCK_CITIES;
  }
  
  try {
    const { data, error } = await supabase
      .from('cities')
      .select('id, name')
      .order('name');
    
    if (error) throw error;
    
    return Array.isArray(data) ? data : [];
  } catch (error) {
    console.error('Error getting cities:', error);
    return MOCK_CITIES;
  }
};

// Get Zones for Filters
export const getZones = async (cityId?: string) => {
  if (!supabase) {
    return cityId 
      ? MOCK_ZONES.filter(zone => zone.city_id === cityId)
      : MOCK_ZONES;
  }
  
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
    return cityId 
      ? MOCK_ZONES.filter(zone => zone.city_id === cityId)
      : MOCK_ZONES;
  }
}; 
