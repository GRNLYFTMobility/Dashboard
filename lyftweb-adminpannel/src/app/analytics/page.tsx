'use client';

import React, { useEffect, useState } from 'react';
import DashboardLayout from '../../layouts/DashboardLayout';
import { Card } from '../../components/Card';
import { useAuth } from '../../hooks/useAuth';
import { 
  BarChart3, 
  TrendingUp, 
  Users, 
  Car, 
  Clock, 
  MapPin, 
  AlertTriangle,
  Calendar,
  Download,
  Filter,
  ArrowUpRight,
  CircleDollarSign,
  CheckCircle
} from 'lucide-react';
import { useRouter } from 'next/navigation';

// Fetch data utilities
const fetchWithFilters = async (endpoint: string, filters: any = {}) => {
  const queryParams = new URLSearchParams();
  
  // Add filters to query params
  if (filters.timeRange) queryParams.append('timeRange', filters.timeRange);
  if (filters.city) queryParams.append('city', filters.city);
  if (filters.serviceType) queryParams.append('serviceType', filters.serviceType);
  if (filters.status) queryParams.append('status', filters.status);
  if (filters.page) queryParams.append('page', filters.page.toString());
  if (filters.pageSize) queryParams.append('pageSize', filters.pageSize.toString());
  if (filters.sortBy) queryParams.append('sortBy', filters.sortBy);
  if (filters.sortDirection) queryParams.append('sortDirection', filters.sortDirection);
  
  const queryString = queryParams.toString();
  const response = await fetch(`/api/analytics/${endpoint}${queryString ? `?${queryString}` : ''}`);
  
  if (!response.ok) {
    throw new Error(`Error fetching data from ${endpoint}`);
  }
  
  return response.json();
};

// Helper function to format currency
const formatCurrency = (amount: number) => {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0
  }).format(amount);
};

// Helper to calculate percent change
const getPercentChange = (current: number, previous: number) => {
  if (previous === 0) return 100;
  return ((current - previous) / previous) * 100;
};

export default function AnalyticsPage() {
  const { user } = useAuth();
  const router = useRouter();
  
  const [metrics, setMetrics] = useState({
    totalBookings: 0,
    totalRevenue: 0,
    activeUsers: 0,
    cancellations: 0,
    avgRating: 0,
    avgTripTime: 0,
    topPerformingDrivers: [],
    busyZones: [],
    revenueByCity: [],
    bookingsByServiceType: []
  });
  
  const [isLoading, setIsLoading] = useState(true);
  const [filters, setFilters] = useState({
    timeRange: 'today',
    city: '',
    serviceType: '',
    status: ''
  });
  
  const [cities, setCities] = useState<any[]>([]);
  const [serviceTypes, setServiceTypes] = useState<any[]>([]);
  
  // Fetch cities and service types for filter dropdowns
  useEffect(() => {
    const fetchFilterOptions = async () => {
      try {
        const [citiesData, serviceTypesData] = await Promise.all([
          fetch('/api/analytics/cities').then(res => res.json()),
          fetch('/api/analytics/service-types').then(res => res.json())
        ]);
        
        setCities(Array.isArray(citiesData) ? citiesData : []);
        setServiceTypes(Array.isArray(serviceTypesData) ? serviceTypesData : []);
      } catch (error) {
        if (process.env.NODE_ENV !== "production") {
          console.error('Error fetching filter options:', error);
        }
        setCities([]);
        setServiceTypes([]);
      }
    };
    
    fetchFilterOptions();
  }, []);
  
  // Fetch analytics data with filters
  useEffect(() => {
    const fetchAnalyticsData = async () => {
      setIsLoading(true);
      
      try {
        const [
          bookingsData,
          revenueData,
          usersData,
          cancellationsData,
          ratingsData,
          driversData,
          zonesData
        ] = await Promise.all([
          fetchWithFilters('bookings/metrics', filters),
          fetchWithFilters('revenue/metrics', filters),
          fetchWithFilters('user-growth/metrics', filters),
          fetchWithFilters('cancellations/metrics', filters),
          fetchWithFilters('driver-performance/ratings', filters),
          fetchWithFilters('driver-performance/top', { ...filters, limit: 5 }),
          fetchWithFilters('zone-activity/busy', { ...filters, limit: 5 })
        ]);
        
        setMetrics({
          totalBookings: bookingsData.totalBookings,
          totalRevenue: revenueData.totalRevenue,
          activeUsers: usersData.activeUsers,
          cancellations: cancellationsData.totalCancellations,
          avgRating: ratingsData.averageRating,
          avgTripTime: bookingsData.averageTripTime || 0,
          topPerformingDrivers: driversData.drivers,
          busyZones: zonesData.zones,
          revenueByCity: revenueData.byCity || [],
          bookingsByServiceType: bookingsData.byServiceType || []
        });
      } catch (error) {
        if (process.env.NODE_ENV !== "production") {
          console.error('Error fetching analytics data:', error);
        }
      } finally {
        setIsLoading(false);
      }
    };
    
    fetchAnalyticsData();
  }, [filters]);
  
  // Handle filter changes
  const handleFilterChange = (key: string, value: string) => {
    setFilters(prev => ({
      ...prev,
      [key]: value
    }));
  };
  
  // Handle export functionality
  const handleExport = async (format: 'csv' | 'pdf', dataType: string) => {
    try {
      const response = await fetch(`/api/analytics/export?format=${format}&dataType=${dataType}&${new URLSearchParams(filters as any).toString()}`);
      
      if (!response.ok) {
        throw new Error('Export failed');
      }
      
      const blob = await response.blob();
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `lyft-analytics-${dataType}-${new Date().toISOString().split('T')[0]}.${format}`;
      document.body.appendChild(a);
      a.click();
      window.URL.revokeObjectURL(url);
    } catch (error) {
        if (process.env.NODE_ENV !== "production") {
          console.error('Error exporting data:', error);
        }
    }
  };
  
  // Rendering section
  return (
    <DashboardLayout>
      <div className="space-y-8">
        {/* Page header with filters */}
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center pb-4 border-b border-gray-200">
          <div>
            <h2 className="text-2xl font-bold text-gray-800">Analytics Dashboard</h2>
            <p className="text-gray-500 mt-1">Comprehensive insights and metrics for your ride service</p>
          </div>
          
          <div className="mt-4 md:mt-0 flex flex-wrap gap-2">
            {/* Time filters */}
            <div className="bg-white p-1 rounded-lg shadow-sm border border-gray-200">
              <button 
                className={`px-4 py-2 text-sm rounded-md transition-colors ${
                  filters.timeRange === 'today' 
                    ? 'bg-primary-500 text-white' 
                    : 'text-gray-600 hover:bg-gray-100'
                }`}
                onClick={() => handleFilterChange('timeRange', 'today')}
              >
                Today
              </button>
              <button 
                className={`px-4 py-2 text-sm rounded-md transition-colors ${
                  filters.timeRange === 'week' 
                    ? 'bg-primary-500 text-white' 
                    : 'text-gray-600 hover:bg-gray-100'
                }`}
                onClick={() => handleFilterChange('timeRange', 'week')}
              >
                This Week
              </button>
              <button 
                className={`px-4 py-2 text-sm rounded-md transition-colors ${
                  filters.timeRange === 'month' 
                    ? 'bg-primary-500 text-white' 
                    : 'text-gray-600 hover:bg-gray-100'
                }`}
                onClick={() => handleFilterChange('timeRange', 'month')}
              >
                This Month
              </button>
              <button 
                className={`px-4 py-2 text-sm rounded-md transition-colors ${
                  filters.timeRange === 'year' 
                    ? 'bg-primary-500 text-white' 
                    : 'text-gray-600 hover:bg-gray-100'
                }`}
                onClick={() => handleFilterChange('timeRange', 'year')}
              >
                This Year
              </button>
            </div>
            
            {/* Additional filters */}
            <div className="flex gap-2">
              <select 
                className="px-4 py-2 text-sm border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-500"
                value={filters.city}
                onChange={(e) => handleFilterChange('city', e.target.value)}
              >
                <option value="">All Cities</option>
                {cities.map((city: any) => (
                  <option key={city.id} value={city.id}>{city.name}</option>
                ))}
              </select>
              
              <select 
                className="px-4 py-2 text-sm border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-500"
                value={filters.serviceType}
                onChange={(e) => handleFilterChange('serviceType', e.target.value)}
              >
                <option value="">All Services</option>
                {serviceTypes.map((type: any) => (
                  <option key={type.id} value={type.id}>{type.name}</option>
                ))}
              </select>
              
              <select 
                className="px-4 py-2 text-sm border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-500"
                value={filters.status}
                onChange={(e) => handleFilterChange('status', e.target.value)}
              >
                <option value="">All Statuses</option>
                <option value="completed">Completed</option>
                <option value="cancelled">Cancelled</option>
                <option value="in_progress">In Progress</option>
              </select>
              
              <button
                className="px-4 py-2 text-sm bg-primary-500 text-white rounded-lg hover:bg-primary-600 transition-colors flex items-center gap-2"
                onClick={() => handleExport('csv', 'dashboard')}
              >
                <Download size={16} />
                Export
              </button>
            </div>
          </div>
        </div>
        
        {/* Key metrics */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          {/* Total Bookings */}
          <Card className="p-6 bg-gradient-to-br from-blue-50 to-blue-100 border-none rounded-xl">
            <div className="flex items-center justify-between mb-4">
              <div className="w-12 h-12 rounded-full bg-blue-500/20 flex items-center justify-center">
                <Calendar className="text-blue-600" size={24} />
              </div>
            </div>
            <h3 className="text-gray-500 text-sm font-medium">Total Bookings</h3>
            <div className="mt-1 flex items-end">
              <div className="text-3xl font-bold text-blue-800">
                {isLoading ? "..." : metrics.totalBookings.toLocaleString()}
              </div>
            </div>
            <div className="mt-2">
              <button 
                onClick={() => router.push('/analytics/bookings')}
                className="text-xs text-blue-600 hover:text-blue-800 flex items-center"
              >
                View Details <ArrowUpRight size={14} className="ml-1" />
              </button>
            </div>
          </Card>
          
          {/* Total Revenue */}
          <Card className="p-6 bg-gradient-to-br from-emerald-50 to-emerald-100 border-none rounded-xl">
            <div className="flex items-center justify-between mb-4">
              <div className="w-12 h-12 rounded-full bg-emerald-500/20 flex items-center justify-center">
                <CircleDollarSign className="text-emerald-600" size={24} />
              </div>
            </div>
            <h3 className="text-gray-500 text-sm font-medium">Total Revenue</h3>
            <div className="mt-1 flex items-end">
              <div className="text-3xl font-bold text-emerald-800">
                {isLoading ? "..." : formatCurrency(metrics.totalRevenue)}
              </div>
            </div>
            <div className="mt-2">
              <button 
                onClick={() => router.push('/analytics/revenue')}
                className="text-xs text-emerald-600 hover:text-emerald-800 flex items-center"
              >
                View Details <ArrowUpRight size={14} className="ml-1" />
              </button>
            </div>
          </Card>
          
          {/* Active Users */}
          <Card className="p-6 bg-gradient-to-br from-purple-50 to-purple-100 border-none rounded-xl">
            <div className="flex items-center justify-between mb-4">
              <div className="w-12 h-12 rounded-full bg-purple-500/20 flex items-center justify-center">
                <Users className="text-purple-600" size={24} />
              </div>
            </div>
            <h3 className="text-gray-500 text-sm font-medium">Active Users</h3>
            <div className="mt-1 flex items-end">
              <div className="text-3xl font-bold text-purple-800">
                {isLoading ? "..." : metrics.activeUsers.toLocaleString()}
              </div>
            </div>
            <div className="mt-2">
              <button 
                onClick={() => router.push('/analytics/users')}
                className="text-xs text-purple-600 hover:text-purple-800 flex items-center"
              >
                View Details <ArrowUpRight size={14} className="ml-1" />
              </button>
            </div>
          </Card>
          
          {/* Cancellations */}
          <Card className="p-6 bg-gradient-to-br from-amber-50 to-amber-100 border-none rounded-xl">
            <div className="flex items-center justify-between mb-4">
              <div className="w-12 h-12 rounded-full bg-amber-500/20 flex items-center justify-center">
                <AlertTriangle className="text-amber-600" size={24} />
              </div>
            </div>
            <h3 className="text-gray-500 text-sm font-medium">Cancellations</h3>
            <div className="mt-1 flex items-end">
              <div className="text-3xl font-bold text-amber-800">
                {isLoading ? "..." : metrics.cancellations.toLocaleString()}
              </div>
            </div>
            <div className="mt-2">
              <button 
                onClick={() => router.push('/analytics/cancellations')}
                className="text-xs text-amber-600 hover:text-amber-800 flex items-center"
              >
                View Details <ArrowUpRight size={14} className="ml-1" />
              </button>
            </div>
          </Card>
        </div>
        
        {/* Secondary metrics */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {/* Average Trip Time */}
          <Card className="p-6 bg-white rounded-xl border border-gray-200">
            <div className="flex items-center gap-4">
              <div className="w-12 h-12 rounded-full bg-blue-100 flex items-center justify-center">
                <Clock className="text-blue-600" size={22} />
              </div>
              <div>
                <p className="text-sm text-gray-500">Avg Trip Time</p>
                <p className="text-2xl font-bold text-blue-700">
                  {isLoading ? "..." : `${Math.round(metrics.avgTripTime)} min`}
                </p>
              </div>
            </div>
          </Card>
          
          {/* Average Rating */}
          <Card className="p-6 bg-white rounded-xl border border-gray-200">
            <div className="flex items-center gap-4">
              <div className="w-12 h-12 rounded-full bg-yellow-100 flex items-center justify-center">
                <CheckCircle className="text-yellow-600" size={22} />
              </div>
              <div>
                <p className="text-sm text-gray-500">Average Rating</p>
                <p className="text-2xl font-bold text-yellow-700">
                  {isLoading ? "..." : `${metrics.avgRating.toFixed(2)} ⭐`}
                </p>
              </div>
            </div>
          </Card>
          
          {/* Busy Zones */}
          <Card className="p-6 bg-white rounded-xl border border-gray-200">
            <div className="flex items-center gap-4">
              <div className="w-12 h-12 rounded-full bg-red-100 flex items-center justify-center">
                <MapPin className="text-red-600" size={22} />
              </div>
              <div>
                <p className="text-sm text-gray-500">Busy Zones</p>
                <p className="text-2xl font-bold text-red-700">
                  {isLoading ? "..." : metrics.busyZones.length}
                </p>
              </div>
            </div>
          </Card>
        </div>
        
        {/* Charts & Data Visualization */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Revenue by City */}
          <Card className="p-6 bg-white rounded-xl border border-gray-200">
            <div className="flex justify-between items-center mb-6">
              <h3 className="text-lg font-semibold text-gray-800">Revenue by City</h3>
              <div className="flex space-x-2">
                <button 
                  onClick={() => handleExport('csv', 'revenue-by-city')} 
                  className="p-1.5 bg-gray-100 rounded-lg hover:bg-gray-200"
                >
                  <Download size={16} className="text-gray-600" />
                </button>
                <button 
                  onClick={() => router.push('/analytics/revenue?groupBy=city')}
                  className="p-1.5 bg-primary-100 rounded-lg hover:bg-primary-200"
                >
                  <Filter size={16} className="text-primary-600" />
                </button>
              </div>
            </div>
            
            {isLoading ? (
              <div className="h-64 flex items-center justify-center">
                <div className="animate-pulse w-full h-40 bg-gray-200 rounded"></div>
              </div>
            ) : (
              <div className="rounded-lg bg-gray-50 h-64 flex items-center justify-center">
                <div className="text-center">
                  <BarChart3 className="mx-auto text-gray-300 mb-3" size={48} />
                  <p className="text-gray-500">Revenue by city chart visualization</p>
                  <p className="text-xs text-gray-400 mt-1">(Data visualization component would go here)</p>
                </div>
              </div>
            )}
          </Card>
          
          {/* Bookings by Service Type */}
          <Card className="p-6 bg-white rounded-xl border border-gray-200">
            <div className="flex justify-between items-center mb-6">
              <h3 className="text-lg font-semibold text-gray-800">Bookings by Service Type</h3>
              <div className="flex space-x-2">
                <button 
                  onClick={() => handleExport('csv', 'bookings-by-service')} 
                  className="p-1.5 bg-gray-100 rounded-lg hover:bg-gray-200"
                >
                  <Download size={16} className="text-gray-600" />
                </button>
                <button 
                  onClick={() => router.push('/analytics/bookings?groupBy=serviceType')}
                  className="p-1.5 bg-primary-100 rounded-lg hover:bg-primary-200"
                >
                  <Filter size={16} className="text-primary-600" />
                </button>
              </div>
            </div>
            
            {isLoading ? (
              <div className="h-64 flex items-center justify-center">
                <div className="animate-pulse w-full h-40 bg-gray-200 rounded"></div>
              </div>
            ) : (
              <div className="rounded-lg bg-gray-50 h-64 flex items-center justify-center">
                <div className="text-center">
                  <BarChart3 className="mx-auto text-gray-300 mb-3" size={48} />
                  <p className="text-gray-500">Bookings by service type chart visualization</p>
                  <p className="text-xs text-gray-400 mt-1">(Data visualization component would go here)</p>
                </div>
              </div>
            )}
          </Card>
        </div>
        
        {/* Driver Performance & Zone Activity */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Top Performing Drivers */}
          <Card className="p-6 bg-white rounded-xl border border-gray-200">
            <div className="flex justify-between items-center mb-6">
              <h3 className="text-lg font-semibold text-gray-800">Top Performing Drivers</h3>
              <button
                onClick={() => router.push('/analytics/driver-performance')}
                className="text-sm text-primary-600 hover:text-primary-800"
              >
                View All
              </button>
            </div>
            
            {isLoading ? (
              <div className="animate-pulse space-y-4">
                {[...Array(3)].map((_, idx) => (
                  <div key={idx} className="flex justify-between p-3 bg-gray-50 rounded-lg">
                    <div className="flex items-center space-x-3">
                      <div className="w-10 h-10 rounded-full bg-gray-200"></div>
                      <div>
                        <div className="h-4 bg-gray-200 rounded w-24"></div>
                        <div className="h-3 bg-gray-200 rounded w-16 mt-2"></div>
                      </div>
                    </div>
                    <div className="h-4 bg-gray-200 rounded w-10"></div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="space-y-3">
                {metrics.topPerformingDrivers.length > 0 ? 
                  metrics.topPerformingDrivers.map((driver: any) => (
                    <div key={driver.id} className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                      <div className="flex items-center space-x-3">
                        <div className="w-10 h-10 rounded-full bg-primary-100 flex items-center justify-center">
                          <span className="text-primary-600 font-medium">
                            {driver.name.split(' ').map((n: string) => n[0]).join('')}
                          </span>
                        </div>
                        <div>
                          <p className="font-medium">{driver.name}</p>
                          <p className="text-xs text-gray-500">{driver.totalRides} rides this {filters.timeRange}</p>
                        </div>
                      </div>
                      <div className="text-sm font-medium text-green-600">{driver.rating.toFixed(2)} ⭐</div>
                    </div>
                  ))
                : 
                  <div className="text-center py-8 text-gray-500">
                    No driver data available for selected filters
                  </div>
                }
              </div>
            )}
          </Card>
          
          {/* Busy Zones */}
          <Card className="p-6 bg-white rounded-xl border border-gray-200">
            <div className="flex justify-between items-center mb-6">
              <h3 className="text-lg font-semibold text-gray-800">Busy Zones</h3>
              <button
                onClick={() => router.push('/analytics/zone-activity')}
                className="text-sm text-primary-600 hover:text-primary-800"
              >
                View All
              </button>
            </div>
            
            {isLoading ? (
              <div className="animate-pulse space-y-4">
                {[...Array(3)].map((_, idx) => (
                  <div key={idx} className="p-3 bg-gray-50 rounded-lg">
                    <div className="flex justify-between items-center mb-2">
                      <div className="h-4 bg-gray-200 rounded w-32"></div>
                      <div className="h-4 bg-gray-200 rounded w-20"></div>
                    </div>
                    <div className="h-3 bg-gray-200 rounded-full mt-2"></div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="space-y-3">
                {metrics.busyZones.length > 0 ? 
                  metrics.busyZones.map((zone: any) => (
                    <div key={zone.id} className="p-3 bg-gray-50 rounded-lg">
                      <div className="flex justify-between items-center mb-2">
                        <p className="font-medium">{zone.name}</p>
                        <p className="text-sm text-primary-600">{zone.activeRides} active rides</p>
                      </div>
                      <div className="w-full bg-gray-200 rounded-full h-2.5">
                        <div 
                          className="bg-primary-600 h-2.5 rounded-full" 
                          style={{ width: `${Math.min(100, zone.demandLevel * 10)}%` }}
                        ></div>
                      </div>
                      <div className="mt-1 flex justify-between text-xs text-gray-500">
                        <span>Demand Level: {zone.demandLevel}/10</span>
                        <span>{zone.city}</span>
                      </div>
                    </div>
                  ))
                : 
                  <div className="text-center py-8 text-gray-500">
                    No zone activity data available for selected filters
                  </div>
                }
              </div>
            )}
          </Card>
        </div>
      </div>
    </DashboardLayout>
  );
} 