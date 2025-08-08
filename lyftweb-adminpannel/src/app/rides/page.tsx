'use client';

import React, { useState, useEffect } from 'react';
import { useAuth } from '../../hooks/useAuth';
import DashboardLayout from '../../layouts/DashboardLayout';
import { Card, CardHeader, CardTitle, CardContent } from '../../components/Card';
import { Button } from '../../components/Button';
import { Input } from '../../components/Input';
import { Search, Calendar, Map, Clock, ArrowUpRight, Loader2 } from 'lucide-react';
import { RideStatus, ServiceType, RIDE_STATUS_MAP } from '../../constants';

function formatDate(dateString: string) {
  const date = new Date(dateString);
  return new Intl.DateTimeFormat('en-IN', {
    day: '2-digit',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
    hour12: true,
  }).format(date);
}

function formatDuration(minutes: number | null) {
  if (!minutes) return '--';
  if (minutes < 60) return `${minutes} min`;
  const hrs = Math.floor(minutes / 60);
  const mins = minutes % 60;
  return `${hrs}h ${mins}min`;
}

function formatMoney(amount: number | null) {
  if (amount === null) return '--';
  return `₹${amount.toFixed(0)}`;
}

interface Rider {
  id: string;
  name: string;
  phone: string;
}

interface Driver {
  id: string;
  name: string;
  phone: string;
}

interface Ride {
  id: string;
  rider: Rider;
  driver: Driver | null;
  pickup: string;
  dropoff: string;
  status: RideStatus;
  serviceType: ServiceType;
  fare: number | null;
  distance: number | null;
  duration: number | null;
  created_at: string;
  completed_at?: string;
}

export default function RidesPage() {
  const auth = useAuth();
  const [searchTerm, setSearchTerm] = useState('');
  const [rides, setRides] = useState<Ride[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [page, setPage] = useState(1);
  const [pageSize] = useState(20);
  const [totalRides, setTotalRides] = useState(0);

  useEffect(() => {
    const fetchRides = async () => {
      try {
        setLoading(true);
        const params = new URLSearchParams();
        
        if (searchTerm) {
          params.append('search', searchTerm);
        }
        
        params.append('page', page.toString());
        params.append('pageSize', pageSize.toString());
        
        const response = await fetch(`/api/rides?${params.toString()}`);
        
        if (!response.ok) {
          throw new Error('Failed to fetch rides');
        }
        
        const data = await response.json();
        setRides(data.rides);
        setTotalRides(data.total);
      } catch (err) {
        if (process.env.NODE_ENV !== "production") {
          console.error('Error fetching rides:', err);
        }
        setError('Failed to load rides. Please try again later.');
      } finally {
        setLoading(false);
      }
    };

    fetchRides();
  }, [searchTerm, page, pageSize]);

  const handleSearch = (e: React.ChangeEvent<HTMLInputElement>) => {
    setSearchTerm(e.target.value);
    setPage(1); // Reset to first page on new search
  };

  if (auth.isLoading) {
    return <div>Loading...</div>;
  }

  return (
    <DashboardLayout>
      <div className="space-y-6">
        <div className="flex justify-between items-center">
          <h1 className="text-2xl font-bold">Rides</h1>
          <div className="flex gap-2">
            <Button variant="outline">
              <Calendar className="h-4 w-4 mr-2" />
              Filter by Date
            </Button>
            <Button variant="outline">
              <Map className="h-4 w-4 mr-2" />
              View Map
            </Button>
            <Button>
              Export Data
            </Button>
          </div>
        </div>

        <Card>
          <CardHeader className="pb-3">
            <CardTitle>Real-time Ride Tracking</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="mb-6">
              <div className="relative w-full md:w-1/3">
                <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-500" />
                <Input 
                  placeholder="Search by ID, rider, location..." 
                  className="pl-10"
                  value={searchTerm}
                  onChange={handleSearch}
                />
              </div>
            </div>

            <div className="overflow-x-auto">
              {loading ? (
                <div className="flex justify-center items-center py-10">
                  <Loader2 className="h-8 w-8 animate-spin text-gray-400" />
                </div>
              ) : error ? (
                <div className="py-8 text-center text-red-500">
                  {error}
                </div>
              ) : (
                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-b border-gray-200">
                      <th className="text-left py-3 px-4 font-medium text-gray-500">Ride ID</th>
                      <th className="text-left py-3 px-4 font-medium text-gray-500">Rider</th>
                      <th className="text-left py-3 px-4 font-medium text-gray-500">Driver</th>
                      <th className="text-left py-3 px-4 font-medium text-gray-500">Route</th>
                      <th className="text-left py-3 px-4 font-medium text-gray-500">Status</th>
                      <th className="text-right py-3 px-4 font-medium text-gray-500">Fare</th>
                      <th className="text-right py-3 px-4 font-medium text-gray-500">Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {rides.map((ride) => (
                      <tr key={ride.id} className="border-b border-gray-100 hover:bg-gray-50">
                        <td className="py-3 px-4">
                          <div className="flex flex-col">
                            <span className="font-medium">{ride.id}</span>
                            <span className="text-xs text-gray-500 flex items-center">
                              <Clock className="h-3 w-3 mr-1" />
                              {formatDate(ride.created_at)}
                            </span>
                          </div>
                        </td>
                        <td className="py-3 px-4">
                          <div>
                            <div className="font-medium">{ride.rider.name}</div>
                            <div className="text-gray-500 text-xs">{ride.rider.phone}</div>
                          </div>
                        </td>
                        <td className="py-3 px-4">
                          {ride.driver ? (
                            <div>
                              <div className="font-medium">{ride.driver.name}</div>
                              <div className="text-gray-500 text-xs">{ride.driver.phone}</div>
                            </div>
                          ) : (
                            <span className="text-gray-500">--</span>
                          )}
                        </td>
                        <td className="py-3 px-4">
                          <div className="max-w-[200px]">
                            <div className="text-xs truncate">{ride.pickup}</div>
                            <div className="flex items-center text-gray-400 my-1">
                              <div className="border-l border-dashed border-gray-300 h-3 ml-1"></div>
                            </div>
                            <div className="text-xs truncate">{ride.dropoff}</div>
                            {ride.distance && (
                              <div className="text-xs text-gray-500 mt-1">
                                {ride.distance} km · {formatDuration(ride.duration)}
                              </div>
                            )}
                          </div>
                        </td>
                        <td className="py-3 px-4">
                          <span 
                            className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${RIDE_STATUS_MAP[ride.status].color}`}
                          >
                            {RIDE_STATUS_MAP[ride.status].label}
                          </span>
                        </td>
                        <td className="py-3 px-4 text-right font-medium">
                          {formatMoney(ride.fare)}
                        </td>
                        <td className="py-3 px-4 text-right">
                          <Button variant="ghost" size="sm" className="h-8 w-8 p-0">
                            <a href={`/rides/${ride.id}`}>
                              <ArrowUpRight className="h-4 w-4" />
                            </a>
                          </Button>
                        </td>
                      </tr>
                    ))}
                    
                    {rides.length === 0 && (
                      <tr>
                        <td colSpan={7} className="py-8 text-center text-gray-500">
                          No rides found matching your criteria
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              )}
            </div>
            
            {/* Pagination */}
            {!loading && !error && totalRides > pageSize && (
              <div className="flex justify-between items-center mt-4">
                <div className="text-sm text-gray-500">
                  Showing {(page - 1) * pageSize + 1} to {Math.min(page * pageSize, totalRides)} of {totalRides} rides
                </div>
                <div className="flex gap-2">
                  <Button 
                    variant="outline" 
                    size="sm" 
                    onClick={() => setPage(p => Math.max(1, p - 1))}
                    disabled={page === 1}
                  >
                    Previous
                  </Button>
                  <Button 
                    variant="outline" 
                    size="sm" 
                    onClick={() => setPage(p => p + 1)}
                    disabled={page * pageSize >= totalRides}
                  >
                    Next
                  </Button>
                </div>
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </DashboardLayout>
  );
} 
