'use client';

import React, { useEffect, useState, Suspense } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import DashboardLayout from '../../layouts/DashboardLayout';
import { Card } from '../../components/Card';
import { 
  CheckCircle, 
  Users, 
  AlertTriangle, 
  MapPin, 
  Filter,
  ChevronLeft,
  ChevronRight,
  Calendar,
  Clock,
  RefreshCw
} from 'lucide-react';

type Activity = {
  id: string;
  type: string;
  title: string;
  description: string;
  timestamp: Date;
  relativeTime: string;
  icon: string;
};

function ActivitiesContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  
  // Extract filters from URL
  const [filters, setFilters] = useState({
    timeRange: searchParams.get('timeRange') || 'week',
    city: searchParams.get('city') || '',
    activityType: searchParams.get('activityType') || '',
    page: parseInt(searchParams.get('page') || '1', 10),
    pageSize: 15
  });
  
  // States for UI
  const [activities, setActivities] = useState<Activity[]>([]);
  const [totalCount, setTotalCount] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [isLoading, setIsLoading] = useState(true);
  const [cities, setCities] = useState<any[]>([]);
  
  // Activity type options
  const activityTypes = [
    { id: '', label: 'All Activities' },
    { id: 'ride_completed', label: 'Ride Completed' },
    { id: 'driver_registered', label: 'Driver Registration' },
    { id: 'ride_cancelled', label: 'Ride Cancelled' },
    { id: 'zone_activated', label: 'Zone Activation' },
  ];
  
  // Time range options
  const timeRanges = [
    { id: 'today', label: 'Today' },
    { id: 'week', label: 'This Week' },
    { id: 'month', label: 'This Month' },
    { id: 'year', label: 'This Year' },
  ];
  
  // Fetch cities for filter
  useEffect(() => {
    const fetchCities = async () => {
      try {
        const response = await fetch('/api/dashboard/cities');
        const data = await response.json();
        setCities(Array.isArray(data) ? data : []);
      } catch (error) {
        if (process.env.NODE_ENV !== "production") {
          console.error('Error fetching cities:', error);
        }
        setCities([]);
      }
    };
    
    fetchCities();
  }, []);
  
  // Fetch activities with filters
  useEffect(() => {
    const fetchActivities = async () => {
      setIsLoading(true);
      
      try {
        // Build query string from filters
        const queryParams = new URLSearchParams();
        if (filters.timeRange) queryParams.append('timeRange', filters.timeRange);
        if (filters.city) queryParams.append('city', filters.city);
        if (filters.activityType) queryParams.append('activityType', filters.activityType);
        queryParams.append('page', filters.page.toString());
        queryParams.append('pageSize', filters.pageSize.toString());
        
        const response = await fetch(`/api/dashboard/recent-activities?${queryParams.toString()}`, {
          cache: 'no-store'
        });
        
        if (!response.ok) {
          throw new Error('Failed to fetch activities');
        }
        
        const data = await response.json();
        setActivities(data.activities || []);
        setTotalCount(data.totalCount || 0);
        setTotalPages(data.totalPages || 1);
      } catch (error) {
        if (process.env.NODE_ENV !== "production") {
          console.error('Error fetching activities:', error);
        }
        setActivities([]);
        setTotalCount(0);
        setTotalPages(1);
      } finally {
        setIsLoading(false);
      }
    };
    
    fetchActivities();
    
    // Update URL with filters
    const newParams = new URLSearchParams();
    if (filters.timeRange) newParams.append('timeRange', filters.timeRange);
    if (filters.city) newParams.append('city', filters.city);
    if (filters.activityType) newParams.append('activityType', filters.activityType);
    if (filters.page > 1) newParams.append('page', filters.page.toString());
    
    router.push(`/activities?${newParams.toString()}`);
  }, [filters, router]);
  
  // Handle filter changes
  const handleFilterChange = (key: string, value: string | number) => {
    setFilters(prev => ({
      ...prev,
      [key]: value,
      // Reset page when changing filters
      ...(key !== 'page' ? { page: 1 } : {})
    }));
  };
  
  // Handle pagination
  const goToPage = (page: number) => {
    if (page < 1 || page > totalPages) return;
    handleFilterChange('page', page);
  };
  
  // Render activity icon
  const renderActivityIcon = (iconName: string) => {
    switch (iconName) {
      case 'CheckCircle':
        return <CheckCircle className="text-green-600" size={22} />;
      case 'Users':
        return <Users className="text-blue-600" size={22} />;
      case 'AlertTriangle':
        return <AlertTriangle className="text-amber-600" size={22} />;
      case 'MapPin':
        return <MapPin className="text-purple-600" size={22} />;
      default:
        return <CheckCircle className="text-gray-600" size={22} />;
    }
  };
  
  // Get background color based on activity type
  const getActivityBgColor = (type: string) => {
    switch (type) {
      case 'ride_completed':
        return 'bg-green-100';
      case 'driver_registered':
        return 'bg-blue-100';
      case 'ride_cancelled':
        return 'bg-amber-100';
      case 'zone_activated':
        return 'bg-purple-100';
      default:
        return 'bg-gray-100';
    }
  };
  
  return (
    <DashboardLayout>
      <div className="space-y-8">
        {/* Page header */}
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center pb-4 border-b border-gray-200">
          <div>
            <h2 className="text-2xl font-bold text-gray-800">Activity Log</h2>
            <p className="text-gray-500 mt-1">View all system activities and events</p>
          </div>
          
          <div className="mt-4 md:mt-0">
            <button
              onClick={() => handleFilterChange('page', 1)} // Refresh the current page
              className="px-4 py-2 bg-primary-500 text-white rounded-lg hover:bg-primary-600 transition-colors flex items-center gap-2"
            >
              <RefreshCw size={16} />
              Refresh
            </button>
          </div>
        </div>
        
        {/* Filters */}
        <Card className="p-6 bg-white rounded-xl border border-gray-200">
          <div className="flex flex-col md:flex-row gap-4 items-end">
            <div className="w-full md:w-1/4">
              <label className="block text-sm font-medium text-gray-700 mb-1">Time Range</label>
              <select
                className="w-full px-3 py-2 bg-white border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-primary-500 focus:border-primary-500"
                value={filters.timeRange}
                onChange={(e) => handleFilterChange('timeRange', e.target.value)}
              >
                {timeRanges.map(range => (
                  <option key={range.id} value={range.id}>{range.label}</option>
                ))}
              </select>
            </div>
            
            <div className="w-full md:w-1/4">
              <label className="block text-sm font-medium text-gray-700 mb-1">City</label>
              <select
                className="w-full px-3 py-2 bg-white border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-primary-500 focus:border-primary-500"
                value={filters.city}
                onChange={(e) => handleFilterChange('city', e.target.value)}
              >
                <option value="">All Cities</option>
                {cities.map((city: any) => (
                  <option key={city.id} value={city.id}>{city.name}</option>
                ))}
              </select>
            </div>
            
            <div className="w-full md:w-1/4">
              <label className="block text-sm font-medium text-gray-700 mb-1">Activity Type</label>
              <select
                className="w-full px-3 py-2 bg-white border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-primary-500 focus:border-primary-500"
                value={filters.activityType}
                onChange={(e) => handleFilterChange('activityType', e.target.value)}
              >
                {activityTypes.map(type => (
                  <option key={type.id} value={type.id}>{type.label}</option>
                ))}
              </select>
            </div>
            
            <div className="w-full md:w-1/4">
              <button
                className="w-full px-4 py-2 bg-gray-100 hover:bg-gray-200 text-gray-800 rounded-md flex items-center justify-center gap-2"
                onClick={() => {
                  setFilters({
                    timeRange: 'week',
                    city: '',
                    activityType: '',
                    page: 1,
                    pageSize: 15
                  });
                }}
              >
                <Filter size={16} />
                Reset Filters
              </button>
            </div>
          </div>
        </Card>
        
        {/* Activities list */}
        <Card className="p-6 bg-white rounded-xl border border-gray-200">
          {isLoading ? (
            <div className="flex justify-center py-12">
              <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-primary-500"></div>
            </div>
          ) : activities.length === 0 ? (
            <div className="text-center py-12">
              <Clock className="mx-auto text-gray-300 mb-3" size={48} />
              <h3 className="text-xl font-semibold text-gray-700">No activities found</h3>
              <p className="text-gray-500 mt-1">Try changing your filters to see more results</p>
            </div>
          ) : (
            <div className="space-y-4">
              {activities.map((activity) => (
                <div key={activity.id} className="flex gap-4 p-4 rounded-lg bg-gray-50 hover:bg-gray-100 transition-colors">
                  <div className={`w-12 h-12 rounded-full ${getActivityBgColor(activity.type)} flex items-center justify-center flex-shrink-0`}>
                    {renderActivityIcon(activity.icon)}
                  </div>
                  
                  <div className="flex-1">
                    <div className="flex flex-col sm:flex-row sm:justify-between sm:items-center">
                      <h4 className="text-base font-medium text-gray-900">{activity.title}</h4>
                      <span className="text-sm text-gray-500">{activity.relativeTime}</span>
                    </div>
                    <p className="text-sm text-gray-600 mt-1">{activity.description}</p>
                    <div className="flex items-center mt-2">
                      <Calendar size={14} className="text-gray-400 mr-1" />
                      <span className="text-xs text-gray-500">
                        {new Date(activity.timestamp).toLocaleString()}
                      </span>
                    </div>
                  </div>
                </div>
              ))}
              
              {/* Pagination */}
              {totalPages > 1 && (
                <div className="flex justify-between items-center pt-4 mt-6 border-t border-gray-200">
                  <div className="text-sm text-gray-500">
                    Showing <span className="font-medium">{(filters.page - 1) * filters.pageSize + 1}</span> to{' '}
                    <span className="font-medium">
                      {Math.min(filters.page * filters.pageSize, totalCount)}
                    </span>{' '}
                    of <span className="font-medium">{totalCount}</span> activities
                  </div>
                  
                  <div className="flex items-center space-x-2">
                    <button
                      onClick={() => goToPage(filters.page - 1)}
                      disabled={filters.page === 1}
                      className={`p-2 rounded-md ${
                        filters.page === 1
                          ? 'text-gray-300 cursor-not-allowed'
                          : 'text-gray-700 hover:bg-gray-100'
                      }`}
                    >
                      <ChevronLeft size={16} />
                    </button>
                    
                    {[...Array(Math.min(5, totalPages))].map((_, i) => {
                      // Calculate page numbers to show
                      let pageNum = 1;
                      if (totalPages <= 5) {
                        pageNum = i + 1;
                      } else {
                        const startPage = Math.max(1, filters.page - 2);
                        const endPage = Math.min(totalPages, startPage + 4);
                        pageNum = startPage + i;
                        if (pageNum > endPage) return null;
                      }
                      
                      return (
                        <button
                          key={i}
                          onClick={() => goToPage(pageNum)}
                          className={`w-8 h-8 rounded-md ${
                            pageNum === filters.page
                              ? 'bg-primary-500 text-white'
                              : 'text-gray-700 hover:bg-gray-100'
                          }`}
                        >
                          {pageNum}
                        </button>
                      );
                    })}
                    
                    <button
                      onClick={() => goToPage(filters.page + 1)}
                      disabled={filters.page === totalPages}
                      className={`p-2 rounded-md ${
                        filters.page === totalPages
                          ? 'text-gray-300 cursor-not-allowed'
                          : 'text-gray-700 hover:bg-gray-100'
                      }`}
                    >
                      <ChevronRight size={16} />
                    </button>
                  </div>
                </div>
              )}
            </div>
          )}
        </Card>
      </div>
    </DashboardLayout>
  );
}

export default function ActivitiesPage() {
  return (
    <Suspense fallback={<div>Loading...</div>}>
      <ActivitiesContent />
    </Suspense>
  );
} 