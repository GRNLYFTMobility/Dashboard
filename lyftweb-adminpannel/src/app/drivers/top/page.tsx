'use client';

import React, { useEffect, useState, Suspense } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import DashboardLayout from '../../../layouts/DashboardLayout';
import { Card } from '../../../components/Card';
import { 
  Filter, 
  ArrowUpDown, 
  ChevronLeft, 
  ChevronRight, 
  RefreshCw,
  Star,
  Calendar,
  Car
} from 'lucide-react';

type Driver = {
  id: string;
  name: string;
  rating: number;
  totalRides: number;
  initials: string;
};

function TopDriversContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  
  // Extract filters from URL
  const [filters, setFilters] = useState({
    timeRange: searchParams.get('timeRange') || 'month',
    city: searchParams.get('city') || '',
    sortBy: searchParams.get('sortBy') || 'totalRides',
    sortDirection: (searchParams.get('sortDirection') || 'desc') as 'asc' | 'desc',
    page: parseInt(searchParams.get('page') || '1', 10),
    pageSize: 10
  });
  
  // States for UI
  const [drivers, setDrivers] = useState<Driver[]>([]);
  const [totalCount, setTotalCount] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [isLoading, setIsLoading] = useState(true);
  const [cities, setCities] = useState<any[]>([]);
  
  // Time range options
  const timeRanges = [
    { id: 'today', label: 'Today' },
    { id: 'week', label: 'This Week' },
    { id: 'month', label: 'This Month' },
    { id: 'year', label: 'This Year' },
  ];
  
  // Sorting options
  const sortOptions = [
    { id: 'totalRides', label: 'Total Rides' },
    { id: 'rating', label: 'Rating' },
    { id: 'name', label: 'Name' },
  ];
  
  // Fetch cities for filter
  useEffect(() => {
    const fetchCities = async () => {
      try {
        const response = await fetch('/api/dashboard/cities');
        const data = await response.json();
        setCities(Array.isArray(data) ? data : []);
      } catch (error) {
        console.error('Error fetching cities:', error);
        setCities([]);
      }
    };
    
    fetchCities();
  }, []);
  
  // Fetch drivers with filters
  useEffect(() => {
    const fetchDrivers = async () => {
      setIsLoading(true);
      
      try {
        // Build query string from filters
        const queryParams = new URLSearchParams();
        if (filters.timeRange) queryParams.append('timeRange', filters.timeRange);
        if (filters.city) queryParams.append('city', filters.city);
        queryParams.append('sortBy', filters.sortBy);
        queryParams.append('sortDirection', filters.sortDirection);
        queryParams.append('page', filters.page.toString());
        queryParams.append('pageSize', filters.pageSize.toString());
        
        const response = await fetch(`/api/dashboard/top-drivers?${queryParams.toString()}`);
        
        if (!response.ok) {
          throw new Error('Failed to fetch drivers');
        }
        
        const data = await response.json();
        setDrivers(data.drivers || []);
        setTotalCount(data.totalCount || 0);
        setTotalPages(data.totalPages || 1);
      } catch (error) {
        console.error('Error fetching drivers:', error);
        setDrivers([]);
        setTotalCount(0);
        setTotalPages(1);
      } finally {
        setIsLoading(false);
      }
    };
    
    fetchDrivers();
    
    // Update URL with filters
    const newParams = new URLSearchParams();
    if (filters.timeRange) newParams.append('timeRange', filters.timeRange);
    if (filters.city) newParams.append('city', filters.city);
    newParams.append('sortBy', filters.sortBy);
    newParams.append('sortDirection', filters.sortDirection);
    if (filters.page > 1) newParams.append('page', filters.page.toString());
    
    router.push(`/drivers/top?${newParams.toString()}`);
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
  
  // Handle sorting
  const handleSort = (sortBy: string) => {
    if (filters.sortBy === sortBy) {
      // Toggle direction if same field
      handleFilterChange('sortDirection', filters.sortDirection === 'asc' ? 'desc' : 'asc');
    } else {
      // Set new sort field and default to desc
      setFilters(prev => ({
        ...prev,
        sortBy,
        sortDirection: 'desc',
        page: 1
      }));
    }
  };
  
  // Handle pagination
  const goToPage = (page: number) => {
    if (page < 1 || page > totalPages) return;
    handleFilterChange('page', page);
  };
  
  // Format rating with stars
  const formatRating = (rating: number) => {
    return (
      <div className="flex items-center">
        <span className="mr-1">{rating.toFixed(2)}</span>
        <Star size={16} className="text-yellow-500 fill-yellow-500" />
      </div>
    );
  };
  
  // Get time range label
  const getTimeRangeLabel = () => {
    const timeRange = timeRanges.find(r => r.id === filters.timeRange);
    return timeRange ? timeRange.label : 'All Time';
  };
  
  return (
    <DashboardLayout>
      <div className="space-y-8">
        {/* Page header */}
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center pb-4 border-b border-gray-200">
          <div>
            <h2 className="text-2xl font-bold text-gray-800">Top Performing Drivers</h2>
            <p className="text-gray-500 mt-1">
              View and analyze driver performance metrics for {getTimeRangeLabel().toLowerCase()}
            </p>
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
            <div className="w-full md:w-1/3">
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
            
            <div className="w-full md:w-1/3">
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
            
            <div className="w-full md:w-1/3">
              <button
                className="w-full px-4 py-2 bg-gray-100 hover:bg-gray-200 text-gray-800 rounded-md flex items-center justify-center gap-2"
                onClick={() => {
                  setFilters({
                    timeRange: 'month',
                    city: '',
                    sortBy: 'totalRides',
                    sortDirection: 'desc',
                    page: 1,
                    pageSize: 10
                  });
                }}
              >
                <Filter size={16} />
                Reset Filters
              </button>
            </div>
          </div>
        </Card>
        
        {/* Drivers Table */}
        <Card className="p-6 bg-white rounded-xl border border-gray-200">
          {isLoading ? (
            <div className="flex justify-center py-12">
              <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-primary-500"></div>
            </div>
          ) : drivers.length === 0 ? (
            <div className="text-center py-12">
              <Car className="mx-auto text-gray-300 mb-3" size={48} />
              <h3 className="text-xl font-semibold text-gray-700">No drivers found</h3>
              <p className="text-gray-500 mt-1">Try changing your filters to see more results</p>
            </div>
          ) : (
            <>
              <div className="overflow-x-auto">
                <table className="min-w-full divide-y divide-gray-200">
                  <thead>
                    <tr>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                        <button 
                          className="flex items-center space-x-1 hover:text-gray-700"
                          onClick={() => handleSort('name')}
                        >
                          <span>Driver</span>
                          {filters.sortBy === 'name' && (
                            <ArrowUpDown size={14} className={filters.sortDirection === 'asc' ? 'rotate-180' : ''} />
                          )}
                        </button>
                      </th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                        <button 
                          className="flex items-center space-x-1 hover:text-gray-700"
                          onClick={() => handleSort('totalRides')}
                        >
                          <span>Total Rides</span>
                          {filters.sortBy === 'totalRides' && (
                            <ArrowUpDown size={14} className={filters.sortDirection === 'asc' ? 'rotate-180' : ''} />
                          )}
                        </button>
                      </th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                        <button 
                          className="flex items-center space-x-1 hover:text-gray-700"
                          onClick={() => handleSort('rating')}
                        >
                          <span>Rating</span>
                          {filters.sortBy === 'rating' && (
                            <ArrowUpDown size={14} className={filters.sortDirection === 'asc' ? 'rotate-180' : ''} />
                          )}
                        </button>
                      </th>
                    </tr>
                  </thead>
                  <tbody className="bg-white divide-y divide-gray-200">
                    {drivers.map((driver) => (
                      <tr key={driver.id} className="hover:bg-gray-50">
                        <td className="px-6 py-4 whitespace-nowrap">
                          <div className="flex items-center">
                            <div className="flex-shrink-0 h-10 w-10 rounded-full bg-primary-100 flex items-center justify-center">
                              <span className="text-primary-600 font-medium">{driver.initials}</span>
                            </div>
                            <div className="ml-4">
                              <div className="text-sm font-medium text-gray-900">{driver.name}</div>
                              <div className="text-sm text-gray-500">ID: {driver.id}</div>
                            </div>
                          </div>
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap">
                          <div className="flex items-center">
                            <Calendar size={16} className="text-gray-400 mr-2" />
                            <span className="text-sm text-gray-900">{driver.totalRides} rides</span>
                          </div>
                          <div className="text-xs text-gray-500">
                            In {getTimeRangeLabel().toLowerCase()}
                          </div>
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap">
                          <div className="text-sm text-gray-900">{formatRating(driver.rating)}</div>
                          <div className="text-xs text-gray-500">Average rating</div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              
              {/* Pagination */}
              {totalPages > 1 && (
                <div className="flex justify-between items-center pt-4 mt-6 border-t border-gray-200">
                  <div className="text-sm text-gray-500">
                    Showing <span className="font-medium">{(filters.page - 1) * filters.pageSize + 1}</span> to{' '}
                    <span className="font-medium">
                      {Math.min(filters.page * filters.pageSize, totalCount)}
                    </span>{' '}
                    of <span className="font-medium">{totalCount}</span> drivers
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
            </>
          )}
        </Card>
      </div>
    </DashboardLayout>
  );
}

export default function TopDriversPage() {
  return (
    <Suspense fallback={<div>Loading...</div>}>
      <TopDriversContent />
    </Suspense>
  );
} 
