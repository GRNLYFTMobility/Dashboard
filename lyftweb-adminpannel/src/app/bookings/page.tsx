'use client';

import React, { useState, useEffect, Suspense } from 'react';
import DashboardLayout from '../../layouts/DashboardLayout';
import { Card } from '../../components/Card';
import { Button } from '../../components/Button';
import { Input } from '../../components/Input';
import { supabase } from '../../lib/supabaseClient';
import { Calendar, Clock, MapPin, User, Phone, X, Check, AlertTriangle, ChevronLeft, ChevronRight, Building } from 'lucide-react';
import { useRouter, useSearchParams } from 'next/navigation';

type Booking = {
  id: string;
  rider_id: string;
  status: string;
  service_type?: string;
  pickup_location?: {
    latitude: number;
    longitude: number;
    address?: string;
  };
  dropoff_location?: {
    latitude: number;
    longitude: number;
    address?: string;
  };
  rider?: {
    full_name: string;
    phone: string;
  };
  scheduled_time?: string;
  created_at: string;
  fare_estimate?: number;
  distance_estimate?: number;
  duration_estimate?: number;
  city?: string;
};

function BookingManagementContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const sortParam = searchParams.get('sort');
  const isRecentSort = sortParam === 'recent';
  
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [filteredBookings, setFilteredBookings] = useState<Booking[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [filterStatus, setFilterStatus] = useState<string>('all');
  const [filterServiceType, setFilterServiceType] = useState<string>('all');
  const [filterDate, setFilterDate] = useState<string>('');
  const [selectedBooking, setSelectedBooking] = useState<Booking | null>(null);
  const [isCancelling, setIsCancelling] = useState(false);
  const [isConfirming, setIsConfirming] = useState(false);
  const [showNewBookingForm, setShowNewBookingForm] = useState(false);
  const [newBooking, setNewBooking] = useState({
    rider_id: '',
    service_type: 'cab',
    pickup_address: '',
    dropoff_address: '',
    scheduled_time: '',
  });
  
  // Add state for recent bookings pagination
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [totalPages, setTotalPages] = useState(1);
  const [totalCount, setTotalCount] = useState(0);
  const [timeRange, setTimeRange] = useState<'today' | 'week' | 'month' | 'year'>('week');
  const [cityFilter, setCityFilter] = useState<string>('');
  const [cities, setCities] = useState<{id: string, name: string}[]>([]);
  
  useEffect(() => {
    if (isRecentSort) {
      fetchRecentBookings();
    } else {
      fetchBookings();
    }
    
    // Setup real-time subscription only for regular bookings view
    if (!isRecentSort) {
      const bookingsSubscription = supabase
        .channel('public:bookings')
        .on('postgres_changes', { 
          event: '*', 
          schema: 'public', 
          table: 'bookings' 
        }, () => {
          if (!isRecentSort) {
            fetchBookings();
          }
        })
        .subscribe();
      
      return () => {
        supabase.removeChannel(bookingsSubscription);
      };
    }
  }, [isRecentSort, page, pageSize, timeRange]);
  
  useEffect(() => {
    if (!isRecentSort) {
      filterBookings();
    }
  }, [bookings, filterStatus, filterServiceType, filterDate, isRecentSort]);
  
  useEffect(() => {
    // Only fetch cities for recent bookings view
    if (isRecentSort) {
      const fetchCities = async () => {
        try {
          const response = await fetch('/api/dashboard/cities');
          
          if (!response.ok) {
            throw new Error('Failed to fetch cities');
          }
          
          const data = await response.json();
          setCities(Array.isArray(data) ? data : []);
        } catch (error) {
          console.error('Error fetching cities:', error);
        }
      };
      
      fetchCities();
    }
  }, [isRecentSort]);
  
  const fetchBookings = async () => {
    setIsLoading(true);
    setError(null);
    
    try {
      const { data, error } = await supabase
        .from('bookings')
        .select(`
          id, 
          rider_id, 
          status, 
          service_type, 
          scheduled_time,
          created_at,
          fare_estimate,
          distance_estimate,
          duration_estimate,
          pickup_location_id,
          dropoff_location_id,
          riders:rider_id (
            full_name,
            phone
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
        .order('scheduled_time', { ascending: true });
      
      if (error) throw error;
      
      // Format the bookings data for our UI
      const formattedBookings: Booking[] = (data || []).map((booking: any) => ({
        id: booking.id,
        rider_id: booking.rider_id,
        status: booking.status,
        service_type: booking.service_type,
        pickup_location: booking.pickup,
        dropoff_location: booking.dropoff,
        rider: booking.riders,
        scheduled_time: booking.scheduled_time,
        created_at: booking.created_at,
        fare_estimate: booking.fare_estimate,
        distance_estimate: booking.distance_estimate,
        duration_estimate: booking.duration_estimate,
      }));
      
      setBookings(formattedBookings);
    } catch (error) {
      console.error('Error fetching bookings:', error);
      setError('Failed to load bookings. Please try again.');
    } finally {
      setIsLoading(false);
    }
  };
  
  const filterBookings = () => {
    let filtered = [...bookings];
    
    // Filter by status
    if (filterStatus !== 'all') {
      filtered = filtered.filter(booking => booking.status === filterStatus);
    }
    
    // Filter by service type
    if (filterServiceType !== 'all') {
      filtered = filtered.filter(booking => booking.service_type === filterServiceType);
    }
    
    // Filter by date
    if (filterDate) {
      const selectedDate = new Date(filterDate);
      filtered = filtered.filter(booking => {
        if (!booking.scheduled_time) return false;
        const bookingDate = new Date(booking.scheduled_time);
        return (
          bookingDate.getDate() === selectedDate.getDate() &&
          bookingDate.getMonth() === selectedDate.getMonth() &&
          bookingDate.getFullYear() === selectedDate.getFullYear()
        );
      });
    }
    
    setFilteredBookings(filtered);
  };
  
  const formatDate = (dateString: string) => {
    if (!dateString) return 'Not scheduled';
    const date = new Date(dateString);
    return date.toLocaleString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  };
  
  const getStatusBadgeClass = (status: string) => {
    switch (status) {
      case 'scheduled':
        return 'bg-blue-100 text-blue-800';
      case 'confirmed':
        return 'bg-green-100 text-green-800';
      case 'cancelled':
        return 'bg-red-100 text-red-800';
      case 'completed':
        return 'bg-purple-100 text-purple-800';
      default:
        return 'bg-gray-100 text-gray-800';
    }
  };
  
  const cancelBooking = async (bookingId: string) => {
    setIsCancelling(true);
    
    try {
      const { error } = await supabase
        .from('bookings')
        .update({ 
          status: 'cancelled',
          updated_at: new Date().toISOString(),
        })
        .eq('id', bookingId);
      
      if (error) throw error;
      
      // Refresh bookings after cancellation
      await fetchBookings();
      setSelectedBooking(null);
    } catch (error) {
      console.error('Error cancelling booking:', error);
      setError('Failed to cancel booking. Please try again.');
    } finally {
      setIsCancelling(false);
    }
  };
  
  const confirmBooking = async (bookingId: string) => {
    setIsConfirming(true);
    
    try {
      const { error } = await supabase
        .from('bookings')
        .update({ 
          status: 'confirmed',
          updated_at: new Date().toISOString(),
        })
        .eq('id', bookingId);
      
      if (error) throw error;
      
      // Refresh bookings after confirmation
      await fetchBookings();
    } catch (error) {
      console.error('Error confirming booking:', error);
      setError('Failed to confirm booking. Please try again.');
    } finally {
      setIsConfirming(false);
    }
  };
  
  const handleNewBookingSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    setError(null);
    
    try {
      // In a real app, you would geocode the addresses to get coordinates
      // For simplicity, we'll just store the addresses
      const { error } = await supabase
        .from('bookings')
        .insert({
          rider_id: newBooking.rider_id,
          service_type: newBooking.service_type,
          pickup_address: newBooking.pickup_address,
          dropoff_address: newBooking.dropoff_address,
          scheduled_time: newBooking.scheduled_time,
          status: 'scheduled',
          created_at: new Date().toISOString(),
        });
      
      if (error) throw error;
      
      // Reset form and hide it
      setNewBooking({
        rider_id: '',
        service_type: 'cab',
        pickup_address: '',
        dropoff_address: '',
        scheduled_time: '',
      });
      setShowNewBookingForm(false);
      
      // Refresh bookings
      await fetchBookings();
    } catch (error) {
      console.error('Error creating booking:', error);
      setError('Failed to create booking. Please try again.');
    } finally {
      setIsLoading(false);
    }
  };
  
  // Add function to fetch recent bookings from dashboard API
  const fetchRecentBookings = async () => {
    setIsLoading(true);
    setError(null);
    
    try {
      // Build query string for recent bookings API
      const queryParams = new URLSearchParams();
      queryParams.append('timeRange', timeRange);
      queryParams.append('page', page.toString());
      queryParams.append('pageSize', pageSize.toString());
      if (filterStatus !== 'all') queryParams.append('status', filterStatus);
      if (cityFilter) queryParams.append('city', cityFilter);
      
      const response = await fetch(`/api/dashboard/recent-bookings?${queryParams.toString()}`);
      
      if (!response.ok) {
        throw new Error('Failed to fetch recent bookings');
      }
      
      const data = await response.json();
      
      // Format the recent bookings for UI
      const formattedBookings = (data.bookings || []).map((booking: any) => ({
        id: booking.id,
        rider_id: '', // Not available in the recent bookings API
        status: booking.status,
        service_type: booking.serviceType,
        pickup_location: { address: booking.from },
        dropoff_location: { address: booking.to },
        rider: { full_name: booking.customer, phone: '' },
        scheduled_time: '', // Not available in the recent bookings API
        created_at: booking.date,
        fare_estimate: booking.amount,
        distance_estimate: 0, // Not available in the recent bookings API
        duration_estimate: 0, // Not available in the recent bookings API
        city: booking.city || 'Unknown'
      }));
      
      setBookings(formattedBookings);
      setFilteredBookings(formattedBookings);
      setTotalCount(data.totalCount || 0);
      setTotalPages(data.totalPages || 1);
    } catch (error) {
      console.error('Error fetching recent bookings:', error);
      setError('Failed to load recent bookings. Please try again.');
    } finally {
      setIsLoading(false);
    }
  };
  
  return (
    <DashboardLayout>
      <div className="space-y-6">
        <div className="flex justify-between items-center">
          <div>
            <h1 className="text-2xl font-bold text-gray-900">
              {isRecentSort ? 'Recent Bookings' : 'Booking Management'}
            </h1>
            <p className="text-gray-500">
              {isRecentSort 
                ? 'View the most recent bookings across the platform' 
                : 'Manage scheduled rides and bookings'}
            </p>
          </div>
          
          {!isRecentSort && (
            <Button onClick={() => setShowNewBookingForm(!showNewBookingForm)}>
              {showNewBookingForm ? 'Cancel' : 'Create New Booking'}
            </Button>
          )}
        </div>
        
        {/* Add time range selector for recent bookings */}
        {isRecentSort && (
          <div className="flex flex-col sm:flex-row gap-4 mb-4">
            <div className="flex space-x-2 bg-white p-1 rounded-lg shadow-sm border border-gray-200 inline-flex">
              <button 
                className={`px-4 py-2 text-sm rounded-md transition-colors ${
                  timeRange === 'today' 
                    ? 'bg-primary-500 text-white' 
                    : 'text-gray-600 hover:bg-gray-100'
                }`}
                onClick={() => setTimeRange('today')}
              >
                Today
              </button>
              <button 
                className={`px-4 py-2 text-sm rounded-md transition-colors ${
                  timeRange === 'week' 
                    ? 'bg-primary-500 text-white' 
                    : 'text-gray-600 hover:bg-gray-100'
                }`}
                onClick={() => setTimeRange('week')}
              >
                This Week
              </button>
              <button 
                className={`px-4 py-2 text-sm rounded-md transition-colors ${
                  timeRange === 'month' 
                    ? 'bg-primary-500 text-white' 
                    : 'text-gray-600 hover:bg-gray-100'
                }`}
                onClick={() => setTimeRange('month')}
              >
                This Month
              </button>
            </div>

            <div className="flex items-center space-x-2">
              <label className="text-sm font-medium text-gray-700">City:</label>
              <select
                className="rounded-md border border-gray-300 p-2 text-sm"
                value={cityFilter}
                onChange={(e) => setCityFilter(e.target.value)}
              >
                <option value="">All Cities</option>
                {cities.map(city => (
                  <option key={city.id} value={city.name}>{city.name}</option>
                ))}
              </select>
            </div>
          </div>
        )}
        
        {/* Add pagination for recent bookings */}
        {isRecentSort && totalPages > 1 && (
          <div className="flex justify-between items-center py-4">
            <div className="text-sm text-gray-500">
              Showing <span className="font-medium">{(page - 1) * pageSize + 1}</span> to{' '}
              <span className="font-medium">
                {Math.min(page * pageSize, totalCount)}
              </span>{' '}
              of <span className="font-medium">{totalCount}</span> bookings
            </div>
            
            <div className="flex items-center space-x-2">
              <button
                onClick={() => setPage(prev => Math.max(prev - 1, 1))}
                disabled={page === 1}
                className={`p-2 rounded-md ${
                  page === 1
                    ? 'text-gray-300 cursor-not-allowed'
                    : 'text-gray-700 hover:bg-gray-100'
                }`}
              >
                <ChevronLeft size={16} />
              </button>
              
              {[...Array(Math.min(5, totalPages))].map((_, i) => {
                let pageNum = 1;
                if (totalPages <= 5) {
                  pageNum = i + 1;
                } else {
                  const startPage = Math.max(1, page - 2);
                  const endPage = Math.min(totalPages, startPage + 4);
                  pageNum = startPage + i;
                  if (pageNum > endPage) return null;
                }
                
                return (
                  <button
                    key={i}
                    onClick={() => setPage(pageNum)}
                    className={`w-8 h-8 rounded-md ${
                      pageNum === page
                        ? 'bg-primary-500 text-white'
                        : 'text-gray-700 hover:bg-gray-100'
                    }`}
                  >
                    {pageNum}
                  </button>
                );
              })}
              
              <button
                onClick={() => setPage(prev => Math.min(prev + 1, totalPages))}
                disabled={page === totalPages}
                className={`p-2 rounded-md ${
                  page === totalPages
                    ? 'text-gray-300 cursor-not-allowed'
                    : 'text-gray-700 hover:bg-gray-100'
                }`}
              >
                <ChevronRight size={16} />
              </button>
            </div>
          </div>
        )}
        
        {error && (
          <div className="bg-red-50 text-red-600 p-3 rounded-md border border-red-100">
            {error}
          </div>
        )}
        
        {showNewBookingForm && (
          <Card className="p-6">
            <h2 className="text-lg font-medium mb-4">Create New Booking</h2>
            <form onSubmit={handleNewBookingSubmit} className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium mb-1">Rider ID</label>
                  <Input
                    required
                    value={newBooking.rider_id}
                    onChange={(e) => setNewBooking({...newBooking, rider_id: e.target.value})}
                    placeholder="Enter rider ID"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium mb-1">Service Type</label>
                  <select
                    className="w-full rounded-md border border-gray-300 p-2"
                    value={newBooking.service_type}
                    onChange={(e) => setNewBooking({...newBooking, service_type: e.target.value})}
                  >
                    <option value="cab">Cab</option>
                    <option value="bike">Bike</option>
                    <option value="auto">Auto</option>
                    <option value="toto">Toto</option>
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium mb-1">Pickup Address</label>
                  <Input
                    required
                    value={newBooking.pickup_address}
                    onChange={(e) => setNewBooking({...newBooking, pickup_address: e.target.value})}
                    placeholder="Enter pickup address"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium mb-1">Dropoff Address</label>
                  <Input
                    required
                    value={newBooking.dropoff_address}
                    onChange={(e) => setNewBooking({...newBooking, dropoff_address: e.target.value})}
                    placeholder="Enter dropoff address"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium mb-1">Scheduled Time</label>
                  <Input
                    type="datetime-local"
                    required
                    value={newBooking.scheduled_time}
                    onChange={(e) => setNewBooking({...newBooking, scheduled_time: e.target.value})}
                  />
                </div>
              </div>
              <div className="flex justify-end gap-2">
                <Button type="button" variant="outline" onClick={() => setShowNewBookingForm(false)}>
                  Cancel
                </Button>
                <Button type="submit" isLoading={isLoading}>
                  Create Booking
                </Button>
              </div>
            </form>
          </Card>
        )}
        
        {/* Only show regular filters when not in recent mode */}
        {!isRecentSort && (
          <div className="flex flex-wrap gap-4 items-center">
            <div>
              <span className="text-sm font-medium mr-2">Status:</span>
              <select 
                className="rounded-md border border-gray-300 p-2 text-sm"
                value={filterStatus}
                onChange={(e) => setFilterStatus(e.target.value)}
              >
                <option value="all">All Statuses</option>
                <option value="scheduled">Scheduled</option>
                <option value="confirmed">Confirmed</option>
                <option value="cancelled">Cancelled</option>
                <option value="completed">Completed</option>
              </select>
            </div>
            
            <div>
              <span className="text-sm font-medium mr-2">Service type:</span>
              <select 
                className="rounded-md border border-gray-300 p-2 text-sm"
                value={filterServiceType}
                onChange={(e) => setFilterServiceType(e.target.value)}
              >
                <option value="all">All Services</option>
                <option value="cab">Cab</option>
                <option value="bike">Bike</option>
                <option value="auto">Auto</option>
                <option value="toto">Toto</option>
              </select>
            </div>
            
            <div>
              <span className="text-sm font-medium mr-2">Date:</span>
              <input
                type="date"
                className="rounded-md border border-gray-300 p-2 text-sm"
                value={filterDate}
                onChange={(e) => setFilterDate(e.target.value)}
              />
            </div>
            
            {filterDate && (
              <button 
                className="text-sm text-gray-500 flex items-center gap-1"
                onClick={() => setFilterDate('')}
              >
                <X size={14} />
                Clear date filter
              </button>
            )}
          </div>
        )}
        
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2">
            <h2 className="text-lg font-medium mb-4">Bookings</h2>
            {isLoading ? (
              <div className="py-4 text-center text-gray-500">Loading...</div>
            ) : filteredBookings.length === 0 ? (
              <div className="bg-white p-6 rounded-lg border border-gray-200 text-center text-gray-500">
                No bookings found
              </div>
            ) : (
              <div className="space-y-3">
                {filteredBookings.map(booking => (
                  <Card
                    key={booking.id}
                    className={`p-4 cursor-pointer ${
                      selectedBooking?.id === booking.id ? 'ring-2 ring-primary-500' : ''
                    }`}
                    onClick={() => setSelectedBooking(booking)}
                  >
                    <div className="flex justify-between items-start">
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="font-medium">{booking.rider?.full_name || 'Unknown'}</span>
                          <span
                            className={`text-xs px-2 py-0.5 rounded-full ${getStatusBadgeClass(booking.status)}`}
                          >
                            {booking.status.charAt(0).toUpperCase() + booking.status.slice(1)}
                          </span>
                        </div>
                        <div className="flex items-center gap-1 text-sm mt-1">
                          <Phone size={14} />
                          <span>{booking.rider?.phone || 'No phone'}</span>
                        </div>
                      </div>
                      <div className="flex items-center gap-1 text-sm">
                        <Calendar size={14} />
                        <span>{formatDate(booking.scheduled_time || '')}</span>
                      </div>
                    </div>

                    <div className="mt-3 space-y-2">
                      <div className="flex items-start gap-2">
                        <div className="mt-1">
                          <div className="w-3 h-3 rounded-full bg-green-500"></div>
                        </div>
                        <div className="flex-1">
                          <div className="text-xs font-medium">Pickup</div>
                          <div className="text-sm">{booking.pickup_location?.address || 'Unknown location'}</div>
                        </div>
                      </div>
                      <div className="flex items-start gap-2">
                        <div className="mt-1">
                          <div className="w-3 h-3 rounded-full bg-red-500"></div>
                        </div>
                        <div className="flex-1">
                          <div className="text-xs font-medium">Dropoff</div>
                          <div className="text-sm">{booking.dropoff_location?.address || 'Unknown location'}</div>
                        </div>
                      </div>
                    </div>
                    
                    <div className="mt-3 flex justify-between text-xs text-gray-500">
                      <div>
                        {booking.service_type ? 
                          booking.service_type.charAt(0).toUpperCase() + booking.service_type.slice(1) : 
                          'Standard'}
                      </div>
                      <div>
                        {booking.city ? `${booking.city} • ` : ''}ID: {booking.id.slice(0, 8)}
                      </div>
                    </div>
                  </Card>
                ))}
              </div>
            )}
          </div>
          
          <div>
            <h2 className="text-lg font-medium mb-4">Booking Details</h2>
            {!selectedBooking ? (
              <div className="bg-white p-6 rounded-lg border border-gray-200 text-center text-gray-500">
                Select a booking to view details
              </div>
            ) : (
              <Card className="p-6">
                <div className="mb-4">
                  <h3 className="text-xl font-semibold">{selectedBooking.rider?.full_name || 'Unknown Rider'}</h3>
                  <p className="text-gray-500">{selectedBooking.rider?.phone || 'No phone'}</p>
                </div>
                
                <div className="space-y-4 mb-6">
                  <div>
                    <div className="text-sm font-medium text-gray-500">Status</div>
                    <div className={`inline-block px-2 py-1 rounded-full text-xs mt-1 ${getStatusBadgeClass(selectedBooking.status)}`}>
                      {selectedBooking.status.charAt(0).toUpperCase() + selectedBooking.status.slice(1)}
                    </div>
                  </div>
                  
                  <div>
                    <div className="text-sm font-medium text-gray-500">Scheduled Time</div>
                    <div className="text-md mt-1 flex items-center gap-1">
                      <Clock size={16} className="text-gray-400" />
                      {formatDate(selectedBooking.scheduled_time || '')}
                    </div>
                  </div>
                  
                  <div>
                    <div className="text-sm font-medium text-gray-500">Pickup Location</div>
                    <div className="text-md mt-1 flex items-center gap-1">
                      <MapPin size={16} className="text-gray-400" />
                      {selectedBooking.pickup_location?.address || 'Unknown location'}
                    </div>
                  </div>
                  
                  <div>
                    <div className="text-sm font-medium text-gray-500">Dropoff Location</div>
                    <div className="text-md mt-1 flex items-center gap-1">
                      <MapPin size={16} className="text-gray-400" />
                      {selectedBooking.dropoff_location?.address || 'Unknown location'}
                    </div>
                  </div>
                  
                  <div>
                    <div className="text-sm font-medium text-gray-500">City</div>
                    <div className="text-md mt-1 flex items-center gap-1">
                      <Building size={16} className="text-gray-400" />
                      {selectedBooking.city || 'Unknown city'}
                    </div>
                  </div>
                  
                  {(selectedBooking.fare_estimate || selectedBooking.distance_estimate) && (
                    <div className="border-t pt-3 mt-3">
                      <div className="grid grid-cols-3 gap-4">
                        {selectedBooking.fare_estimate && (
                          <div>
                            <div className="text-xs font-medium text-gray-500">Est. Fare</div>
                            <div className="text-md">₹{selectedBooking.fare_estimate.toFixed(2)}</div>
                          </div>
                        )}
                        
                        {selectedBooking.distance_estimate && (
                          <div>
                            <div className="text-xs font-medium text-gray-500">Est. Distance</div>
                            <div className="text-md">{selectedBooking.distance_estimate.toFixed(1)} km</div>
                          </div>
                        )}
                        
                        {selectedBooking.duration_estimate && (
                          <div>
                            <div className="text-xs font-medium text-gray-500">Est. Duration</div>
                            <div className="text-md">{Math.round(selectedBooking.duration_estimate / 60)} min</div>
                          </div>
                        )}
                      </div>
                    </div>
                  )}
                </div>
                
                <div className="flex gap-2 justify-end">
                  {selectedBooking.status === 'scheduled' && (
                    <>
                      <Button 
                        variant="outline" 
                        onClick={() => cancelBooking(selectedBooking.id)}
                        isLoading={isCancelling}
                      >
                        <X size={16} className="mr-1" />
                        Cancel Booking
                      </Button>
                      <Button 
                        onClick={() => confirmBooking(selectedBooking.id)}
                        isLoading={isConfirming}
                      >
                        <Check size={16} className="mr-1" />
                        Confirm Booking
                      </Button>
                    </>
                  )}
                  
                  {selectedBooking.status === 'confirmed' && (
                    <Button 
                      variant="outline" 
                      onClick={() => cancelBooking(selectedBooking.id)}
                      isLoading={isCancelling}
                    >
                      <X size={16} className="mr-1" />
                      Cancel Booking
                    </Button>
                  )}
                </div>
              </Card>
            )}
          </div>
        </div>
      </div>
    </DashboardLayout>
  );
}

export default function BookingManagement() {
  return (
    <Suspense fallback={<div>Loading...</div>}>
      <BookingManagementContent />
    </Suspense>
  );
} 
