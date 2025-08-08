'use client';

import { supabase } from '../lib/supabaseClient';

// Types for analytics filters
export type AnalyticsFilters = {
  timeRange?: 'today' | 'week' | 'month' | 'year' | 'custom';
  startDate?: string;
  endDate?: string;
  city?: string;
  serviceType?: string;
  status?: string;
  driverId?: string;
  zoneId?: string;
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
const applyDateFilters = (query: any, filters: AnalyticsFilters) => {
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
const applyCommonFilters = (query: any, filters: AnalyticsFilters) => {
  let filteredQuery = applyDateFilters(query, filters);
  
  if (filters.city) {
    filteredQuery = filteredQuery.eq('city_id', filters.city);
  }
  
  if (filters.serviceType) {
    filteredQuery = filteredQuery.eq('service_type_id', filters.serviceType);
  }
  
  if (filters.status) {
    filteredQuery = filteredQuery.eq('status', filters.status);
  }
  
  if (filters.driverId) {
    filteredQuery = filteredQuery.eq('driver_id', filters.driverId);
  }
  
  if (filters.zoneId) {
    filteredQuery = filteredQuery.eq('pickup_zone_id', filters.zoneId);
  }
  
  return filteredQuery;
};

// Apply pagination
const applyPagination = (query: any, filters: AnalyticsFilters) => {
  const page = filters.page || 1;
  const pageSize = filters.pageSize || 10;
  const startIndex = (page - 1) * pageSize;
  
  return query
    .range(startIndex, startIndex + pageSize - 1);
};

// Apply sorting
const applySorting = (query: any, filters: AnalyticsFilters) => {
  if (filters.sortBy) {
    const direction = filters.sortDirection || 'desc';
    return query.order(filters.sortBy, { ascending: direction === 'asc' });
  }
  
  // Default sort by created_at desc
  return query.order('created_at', { ascending: false });
};

// BOOKING ANALYTICS
export const getBookingsMetrics = async (filters: AnalyticsFilters = {}) => {
  try {
    // Get total bookings count
    let query = supabase
      .from('rides')
      .select('*', { count: 'exact', head: true });
    
    query = applyCommonFilters(query, filters);
    const { count: totalBookings, error } = await query;
    
    if (error) throw error;
    
    // Get rides by service type
    const { data: byServiceType, error: serviceTypeError } = await supabase
      .from('rides')
      .select('service_type_id, service_types(name)')
      .eq('status', 'completed')
      .gte('created_at', getDateRangeFromTimeRange(filters.timeRange).startDate)
      .lte('created_at', getDateRangeFromTimeRange(filters.timeRange).endDate);
    
    if (serviceTypeError) throw serviceTypeError;
    
    // Process service type counts manually
    const serviceTypeCounts = byServiceType?.reduce((acc, ride) => {
      const serviceTypeId = ride.service_type_id;
      let serviceName = '';
      
      // Handle service_types that could be an array or object
      if (ride.service_types) {
        if (Array.isArray(ride.service_types) && ride.service_types.length > 0) {
          serviceName = ride.service_types[0].name || '';
        } else if (typeof ride.service_types === 'object') {
          serviceName = (ride.service_types as any).name || '';
        }
      }
      
      if (!acc[serviceTypeId]) {
        acc[serviceTypeId] = { 
          service_type_id: serviceTypeId, 
          service_types: { name: serviceName },
          count: 0 
        };
      }
      
      acc[serviceTypeId].count += 1;
      return acc;
    }, {} as Record<string, { service_type_id: any; service_types: { name: any }; count: number }>);
    
    // Convert to array
    const serviceTypeData = Object.values(serviceTypeCounts || {});
    
    // Get average trip time
    const { data: tripTimeData, error: tripTimeError } = await supabase
      .from('rides')
      .select('start_time, end_time')
      .eq('status', 'completed')
      .gte('created_at', getDateRangeFromTimeRange(filters.timeRange).startDate)
      .lte('created_at', getDateRangeFromTimeRange(filters.timeRange).endDate);
    
    if (tripTimeError) throw tripTimeError;
    
    let averageTripTime = 0;
    if (tripTimeData && tripTimeData.length > 0) {
      const totalMinutes = tripTimeData.reduce((acc, ride) => {
        if (ride.start_time && ride.end_time) {
          const startTime = new Date(ride.start_time);
          const endTime = new Date(ride.end_time);
          const diffInMs = endTime.getTime() - startTime.getTime();
          const diffInMinutes = diffInMs / (1000 * 60);
          return acc + diffInMinutes;
        }
        return acc;
      }, 0);
      
      averageTripTime = totalMinutes / tripTimeData.length;
    }
    
    return {
      totalBookings: totalBookings || 0,
      byServiceType: serviceTypeData,
      averageTripTime
    };
  } catch (error) {
    console.error('Error getting bookings metrics:', error);
    throw error;
  }
};

export const getBookingsList = async (filters: AnalyticsFilters = {}) => {
  try {
    let query = supabase
      .from('rides')
      .select(`
        id, 
        created_at, 
        status,
        fare_amount,
        pickup_location,
        dropoff_location,
        riders(id, name),
        drivers(id, name),
        service_types(id, name),
        cities(id, name)
      `);
    
    query = applyCommonFilters(query, filters);
    query = applySorting(query, filters);
    query = applyPagination(query, filters);
    
    const { data, error, count } = await query;
    
    if (error) throw error;
    
    return {
      bookings: data || [],
      totalCount: count || 0
    };
  } catch (error) {
    console.error('Error getting bookings list:', error);
    throw error;
  }
};

// REVENUE ANALYTICS
export const getRevenueMetrics = async (filters: AnalyticsFilters = {}) => {
  try {
    // Get total revenue
    let query = supabase
      .from('rides')
      .select('fare_amount')
      .eq('status', 'completed');
    
    query = applyCommonFilters(query, filters);
    const { data, error } = await query;
    
    if (error) throw error;
    
    const totalRevenue = data?.reduce((sum, ride) => sum + (ride.fare_amount || 0), 0) || 0;
    
    // Get revenue by city
    const { data: byCity, error: byCityError } = await supabase
      .from('rides')
      .select('cities(id, name), fare_amount')
      .eq('status', 'completed')
      .gte('created_at', getDateRangeFromTimeRange(filters.timeRange).startDate)
      .lte('created_at', getDateRangeFromTimeRange(filters.timeRange).endDate);
    
    if (byCityError) throw byCityError;
    
    // Process revenue by city
    const revenueByCityMap = new Map();
    byCity?.forEach(ride => {
      if (!ride.cities || !ride.fare_amount) return;
      
      let cityId: any = null;
      let cityName: string = '';
      
      // Handle cities that could be an array or object
      if (Array.isArray(ride.cities) && ride.cities.length > 0) {
        cityId = ride.cities[0].id;
        cityName = ride.cities[0].name;
      } else if (typeof ride.cities === 'object') {
        cityId = (ride.cities as any).id;
        cityName = (ride.cities as any).name;
      } else {
        return; // Skip if cities data is invalid
      }
      
      const amount = ride.fare_amount;
      
      if (revenueByCityMap.has(cityId)) {
        const city = revenueByCityMap.get(cityId);
        city.revenue += amount;
        revenueByCityMap.set(cityId, city);
      } else {
        revenueByCityMap.set(cityId, { id: cityId, name: cityName, revenue: amount });
      }
    });
    
    return {
      totalRevenue,
      byCity: Array.from(revenueByCityMap.values())
    };
  } catch (error) {
    console.error('Error getting revenue metrics:', error);
    throw error;
  }
};

// USER GROWTH ANALYTICS
export const getUserGrowthMetrics = async (filters: AnalyticsFilters = {}) => {
  try {
    const { startDate, endDate } = getDateRangeFromTimeRange(filters.timeRange);
    
    // Get active users (users who had a ride in the period)
    const { data: activeRiders, error: activeRidersError, count: activeRidersCount } = await supabase
      .from('rides')
      .select('rider_id', { count: 'exact', head: true })
      .gte('created_at', startDate)
      .lte('created_at', endDate);
    
    if (activeRidersError) throw activeRidersError;
    
    // Get user growth over time
    const { data: newUsers, error: newUsersError } = await supabase
      .from('riders')
      .select('created_at')
      .gte('created_at', startDate)
      .lte('created_at', endDate)
      .order('created_at');
    
    if (newUsersError) throw newUsersError;
    
    // Process growth data by day/week/month based on time range
    const growthData = processUserGrowthByPeriod(newUsers || [], filters.timeRange || 'today');
    
    return {
      activeUsers: activeRidersCount || 0,
      newUsers: newUsers?.length || 0,
      growthData
    };
  } catch (error) {
    console.error('Error getting user growth metrics:', error);
    throw error;
  }
};

// Helper to process user growth by period
const processUserGrowthByPeriod = (users: any[], timeRange: string) => {
  if (!users.length) return [];
  
  const result: { period: string; count: number }[] = [];
  
  // Group by appropriate time period
  if (timeRange === 'today') {
    // Group by hour
    const hourMap = new Map();
    users.forEach(user => {
      const date = new Date(user.created_at);
      const hour = date.getHours();
      const hourKey = `${hour}:00`;
      
      hourMap.set(hourKey, (hourMap.get(hourKey) || 0) + 1);
    });
    
    // Fill in all hours
    for (let i = 0; i < 24; i++) {
      const hourKey = `${i}:00`;
      result.push({
        period: hourKey,
        count: hourMap.get(hourKey) || 0
      });
    }
  } else if (timeRange === 'week') {
    // Group by day
    const dayMap = new Map();
    users.forEach(user => {
      const date = new Date(user.created_at);
      const day = date.toLocaleDateString('en-US', { weekday: 'short' });
      
      dayMap.set(day, (dayMap.get(day) || 0) + 1);
    });
    
    // Days of the week
    const days = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
    days.forEach(day => {
      result.push({
        period: day,
        count: dayMap.get(day) || 0
      });
    });
  } else {
    // Group by date
    const dateMap = new Map();
    users.forEach(user => {
      const date = new Date(user.created_at);
      const dateKey = date.toISOString().split('T')[0];
      
      dateMap.set(dateKey, (dateMap.get(dateKey) || 0) + 1);
    });
    
    // Sort dates
    Array.from(dateMap.entries())
      .sort((a, b) => new Date(a[0]).getTime() - new Date(b[0]).getTime())
      .forEach(([date, count]) => {
        result.push({
          period: date,
          count
        });
      });
  }
  
  return result;
};

// CANCELLATIONS ANALYTICS
export const getCancellationsMetrics = async (filters: AnalyticsFilters = {}) => {
  try {
    // Get total cancellations
    let query = supabase
      .from('rides')
      .select('*', { count: 'exact', head: true })
      .eq('status', 'cancelled');
    
    query = applyDateFilters(query, filters);
    
    if (filters.city) {
      query = query.eq('city_id', filters.city);
    }
    
    if (filters.serviceType) {
      query = query.eq('service_type_id', filters.serviceType);
    }
    
    const { count, error } = await query;
    
    if (error) throw error;
    
    // Get cancellations by reason
    const { data: cancellationsByReason, error: reasonError } = await supabase
      .from('rides')
      .select('cancellation_reason, count(*)')
      .eq('status', 'cancelled')
      .gte('created_at', getDateRangeFromTimeRange(filters.timeRange).startDate)
      .lte('created_at', getDateRangeFromTimeRange(filters.timeRange).endDate);
    
    if (reasonError) throw reasonError;
    
    return {
      totalCancellations: count || 0,
      cancellationsByReason: cancellationsByReason || []
    };
  } catch (error) {
    console.error('Error getting cancellations metrics:', error);
    throw error;
  }
};

// DRIVER PERFORMANCE ANALYTICS
export const getDriverPerformanceMetrics = async (filters: AnalyticsFilters = {}) => {
  try {
    const { startDate, endDate } = getDateRangeFromTimeRange(filters.timeRange);
    
    // Get top drivers by completed rides and rating
    const { data, error } = await supabase
      .from('drivers')
      .select(`
        id,
        name,
        avg_rating,
        rides(
          id, 
          status,
          created_at
        )
      `)
      .eq('rides.status', 'completed')
      .gte('rides.created_at', startDate)
      .lte('rides.created_at', endDate)
      .order('avg_rating', { ascending: false });
    
    if (error) throw error;
    
    // Process driver data
    const drivers = data?.map(driver => ({
      id: driver.id,
      name: driver.name,
      rating: driver.avg_rating,
      totalRides: driver.rides?.length || 0
    })) || [];
    
    // Sort by total rides
    drivers.sort((a, b) => b.totalRides - a.totalRides);
    
    // Calculate average rating across all drivers
    const totalRatings = drivers.reduce((sum, driver) => sum + driver.rating, 0);
    const averageRating = drivers.length > 0 ? totalRatings / drivers.length : 0;
    
    return {
      drivers: filters.page && filters.pageSize
        ? drivers.slice((filters.page - 1) * filters.pageSize, filters.page * filters.pageSize)
        : drivers.slice(0, filters.pageSize || 10),
      totalDrivers: drivers.length,
      averageRating
    };
  } catch (error) {
    console.error('Error getting driver performance metrics:', error);
    throw error;
  }
};

// ZONE ACTIVITY ANALYTICS
export const getZoneActivityMetrics = async (filters: AnalyticsFilters = {}) => {
  try {
    const { startDate, endDate } = getDateRangeFromTimeRange(filters.timeRange);
    
    // Get all zones with active ride counts
    const { data, error } = await supabase
      .from('zones')
      .select(`
        id,
        name,
        city_id,
        cities(name),
        rides!pickup_zone_id(
          id, 
          status,
          created_at
        )
      `)
      .gte('rides.created_at', startDate)
      .lte('rides.created_at', endDate);
    
    if (error) throw error;
    
    // Process zone data
    const zones = data?.map(zone => {
      const activeRides = zone.rides?.filter(ride => 
        ride.status === 'accepted' || ride.status === 'in_progress'
      ).length || 0;
      
      const completedRides = zone.rides?.filter(ride => 
        ride.status === 'completed'
      ).length || 0;
      
      // Calculate demand level (1-10 scale)
      const demandLevel = Math.min(10, Math.ceil((activeRides + completedRides) / 5));
      
      // Extract city name safely
      let cityName = '';
      if (zone.cities) {
        if (Array.isArray(zone.cities) && zone.cities.length > 0) {
          cityName = zone.cities[0].name || '';
        } else if (typeof zone.cities === 'object' && zone.cities !== null) {
          cityName = (zone.cities as any).name || '';
        }
      }

      return {
        id: zone.id,
        name: zone.name,
        city: cityName,
        activeRides,
        completedRides,
        totalRides: zone.rides?.length || 0,
        demandLevel
      };
    }) || [];
    
    // Sort by active rides desc
    zones.sort((a, b) => b.activeRides - a.activeRides);
    
    return {
      zones: filters.page && filters.pageSize
        ? zones.slice((filters.page - 1) * filters.pageSize, filters.page * filters.pageSize)
        : zones.slice(0, filters.pageSize || 10),
      totalZones: zones.length
    };
  } catch (error) {
    console.error('Error getting zone activity metrics:', error);
    throw error;
  }
};

// FILTER OPTIONS DATA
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

export const getServiceTypes = async () => {
  try {
    const { data, error } = await supabase
      .from('service_types')
      .select('id, name')
      .order('name');
    
    if (error) throw error;
    
    return Array.isArray(data) ? data : [];
  } catch (error) {
    console.error('Error getting service types:', error);
    return [];
  }
};

// EXPORT DATA
export const exportData = async (dataType: string, format: 'csv' | 'pdf', filters: AnalyticsFilters = {}) => {
  try {
    let data;
    
    switch (dataType) {
      case 'bookings':
        const bookingsResult = await getBookingsList({ ...filters, pageSize: 1000 });
        data = bookingsResult.bookings;
        break;
      case 'revenue':
        const revenueResult = await getRevenueMetrics(filters);
        data = revenueResult.byCity;
        break;
      case 'drivers':
        const driversResult = await getDriverPerformanceMetrics({ ...filters, pageSize: 1000 });
        data = driversResult.drivers;
        break;
      case 'zones':
        const zonesResult = await getZoneActivityMetrics({ ...filters, pageSize: 1000 });
        data = zonesResult.zones;
        break;
      case 'dashboard':
        // Combine all data for dashboard export
        const [bookings, revenue, drivers, zones] = await Promise.all([
          getBookingsMetrics(filters),
          getRevenueMetrics(filters),
          getDriverPerformanceMetrics({ ...filters, pageSize: 10 }),
          getZoneActivityMetrics({ ...filters, pageSize: 10 })
        ]);
        
        data = {
          bookings,
          revenue,
          drivers: drivers.drivers,
          zones: zones.zones
        };
        break;
      default:
        throw new Error(`Unsupported data type: ${dataType}`);
    }
    
    // Here we'd normally format the data for CSV or PDF
    // For now, we'll just return the data
    return {
      data,
      format
    };
  } catch (error) {
    console.error(`Error exporting ${dataType} data:`, error);
    throw error;
  }
}; 
