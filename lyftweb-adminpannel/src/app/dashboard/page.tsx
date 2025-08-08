'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import DashboardLayout from '../../layouts/DashboardLayout';
import { Card } from '../../components/Card';
import { useAuth } from '../../hooks/useAuth';
import { supabase } from '../../lib/supabaseClient';
import { 
  Car, 
  Users, 
  MapPin,
  Clock,
  TrendingUp,
  AlertTriangle,
  CheckCircle,
  ArrowUp,
  ArrowDown,
  BarChart3,
  Activity,
  CalendarClock,
  CircleDollarSign
} from 'lucide-react';
import useSWR from 'swr';
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  BarElement,
  Title,
  Tooltip,
  Legend,
} from 'chart.js';
import { Bar } from 'react-chartjs-2';

// Register Chart.js components
ChartJS.register(
  CategoryScale,
  LinearScale,
  BarElement,
  Title,
  Tooltip,
  Legend
);

// Define interfaces for API data
interface Activity {
  id: string;
  type: string;
  title: string;
  description: string;
  icon: string;
  relativeTime: string;
}

interface Driver {
  id: string;
  name: string;
  rating: number;
  totalRides: number;
  initials: string;
  city?: string;
}

interface Booking {
  id: string;
  customer: string;
  from: string;
  to: string;
  amount: number;
  status: string;
  date: string;
  city?: string;
}

// Animation classes for stats cards
const statCardAnimation = "transition-all duration-500 transform hover:scale-105 hover:shadow-lg";

// Add fetcher function after imports
const fetcher = (url: string) => fetch(url).then(res => res.json());

// Define revenue chart options and data generator
const chartOptions = {
  responsive: true,
  maintainAspectRatio: false,
  plugins: {
    legend: {
      position: 'top' as const,
    },
    title: {
      display: false
    },
  },
  scales: {
    y: {
      grid: {
        color: '#f0f0f0',
      },
      ticks: {
        callback: (value: any) => '₹' + value.toLocaleString()
      }
    },
    x: {
      grid: {
        display: false
      }
    }
  }
};

const generateRevenueChartData = (timeRange: string) => {
  // Generate different data based on the selected time range
  switch (timeRange) {
    case 'today':
      return {
        labels: ['9 AM', '12 PM', '3 PM', '6 PM', '9 PM'],
        datasets: [
          {
            label: 'Revenue',
            data: [1200, 1900, 2500, 3200, 3800],
            backgroundColor: 'rgba(99, 102, 241, 0.5)',
            borderColor: 'rgb(99, 102, 241)',
            borderWidth: 1,
          },
        ],
      };
    case 'week':
      return {
        labels: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'],
        datasets: [
          {
            label: 'Revenue',
            data: [5200, 6400, 5800, 7100, 8400, 9200, 7600],
            backgroundColor: 'rgba(99, 102, 241, 0.5)',
            borderColor: 'rgb(99, 102, 241)',
            borderWidth: 1,
          },
        ],
      };
    case 'month':
      return {
        labels: ['Week 1', 'Week 2', 'Week 3', 'Week 4'],
        datasets: [
          {
            label: 'Revenue',
            data: [32000, 38000, 42000, 35000],
            backgroundColor: 'rgba(99, 102, 241, 0.5)',
            borderColor: 'rgb(99, 102, 241)',
            borderWidth: 1,
          },
        ],
      };
    default:
      return {
        labels: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'],
        datasets: [
          {
            label: 'Revenue',
            data: [5200, 6400, 5800, 7100, 8400, 9200, 7600],
            backgroundColor: 'rgba(99, 102, 241, 0.5)',
            borderColor: 'rgb(99, 102, 241)',
            borderWidth: 1,
          },
        ],
      };
  }
};

export default function DashboardPage() {
  const { user } = useAuth();
  const [stats, setStats] = useState({
    totalDrivers: 0,
    totalRiders: 0,
    activeRides: 0,
    pendingRides: 0,
    completedToday: 0,
    cancelledToday: 0,
    avgTripTime: 0,
    totalZones: 0,
    revenue: 0,
    ridesGrowth: 12.5, // Mock growth percentage
    driversGrowth: 8.3, // Mock growth percentage
    ridersGrowth: 15.2 // Mock growth percentage
  });
  
  const [isLoading, setIsLoading] = useState(true);
  const [selectedTimeRange, setSelectedTimeRange] = useState('today');
  
  // SWR hooks for fetching dashboard data with auto-revalidation
  const { data: recentBookingsData, error: bookingsError } = useSWR(
    `/api/dashboard/recent-bookings?timeRange=${selectedTimeRange}&pageSize=5`,
    fetcher,
    { refreshInterval: 30000 } // Refresh every 30 seconds
  );
  
  const { data: recentActivitiesData, error: activitiesError } = useSWR(
    `/api/dashboard/recent-activities?timeRange=${selectedTimeRange}&pageSize=4`,
    fetcher,
    { refreshInterval: 30000 }
  );
  
  const { data: topDriversData, error: driversError } = useSWR(
    `/api/dashboard/top-drivers?timeRange=${selectedTimeRange}&pageSize=3`,
    fetcher,
    { refreshInterval: 60000 } // Refresh every minute
  );
  
  // Handle loading states for SWR data
  const isBookingsLoading = !recentBookingsData && !bookingsError;
  const isActivitiesLoading = !recentActivitiesData && !activitiesError;
  const isDriversLoading = !topDriversData && !driversError;
  
  useEffect(() => {
    const fetchDashboardStats = async () => {
      setIsLoading(true);
      
      try {
        // Fetch total drivers
        const { count: driversCount } = await supabase
          .from('drivers')
          .select('*', { count: 'exact', head: true });
          
        // Fetch total riders
        const { count: ridersCount } = await supabase
          .from('riders')
          .select('*', { count: 'exact', head: true });
          
        // Fetch active rides
        const { count: activeRidesCount } = await supabase
          .from('rides')
          .select('*', { count: 'exact', head: true })
          .in('status', ['requested', 'accepted', 'driver_assigned', 'in_progress']);
          
        // Fetch pending rides
        const { count: pendingRidesCount } = await supabase
          .from('rides')
          .select('*', { count: 'exact', head: true })
          .eq('status', 'requested');
          
        // Get today's date in format that matches Supabase timestamp
        const today = new Date();
        today.setHours(0, 0, 0, 0);
        const todayISOString = today.toISOString();
          
        // Fetch completed rides today
        const { count: completedTodayCount } = await supabase
          .from('rides')
          .select('*', { count: 'exact', head: true })
          .eq('status', 'completed')
          .gte('created_at', todayISOString);
          
        // Fetch cancelled rides today
        const { count: cancelledTodayCount } = await supabase
          .from('rides')
          .select('*', { count: 'exact', head: true })
          .eq('status', 'cancelled')
          .gte('created_at', todayISOString);
          
        // Fetch zones
        const { count: zonesCount } = await supabase
          .from('zones')
          .select('*', { count: 'exact', head: true });
        
        // Calculate average trip time
        // In a real application, this would be a more complex query
        // For now, we'll use a placeholder value of 15 minutes
        const avgTripTimeMinutes = 15;
        
        setStats({
          totalDrivers: driversCount || 0,
          totalRiders: ridersCount || 0,
          activeRides: activeRidesCount || 0,
          pendingRides: pendingRidesCount || 0,
          completedToday: completedTodayCount || 0,
          cancelledToday: cancelledTodayCount || 0,
          avgTripTime: avgTripTimeMinutes,
          totalZones: zonesCount || 0,
          revenue: 24580, // Mock revenue data
          ridesGrowth: 12.5,
          driversGrowth: 8.3,
          ridersGrowth: 15.2
        });
      } catch (error) {
        if (process.env.NODE_ENV !== "production") {
          console.error('Error fetching dashboard stats:', error);
        }
      } finally {
        setIsLoading(false);
      }
    };
    
    fetchDashboardStats();
  }, []);
  
  // Function to render growth indicators
  const renderGrowthIndicator = (value: number) => {
    const isPositive = value >= 0;
    return (
      <div className={`flex items-center text-xs font-medium ${isPositive ? 'text-green-600' : 'text-red-600'}`}>
        {isPositive ? (
          <ArrowUp size={14} className="mr-1" />
        ) : (
          <ArrowDown size={14} className="mr-1" />
        )}
        <span>{Math.abs(value)}%</span>
      </div>
    );
  };
  
  return (
    <DashboardLayout>
      <div className="space-y-8">
        {/* Welcome section with time range filter */}
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center pb-4 border-b border-gray-200">
        <div>
            <h2 className="text-2xl font-bold text-gray-800">
              Welcome back, {user?.email?.split('@')[0]}
            </h2>
            <p className="text-gray-500 mt-1">Here's what's happening with your ride services today.</p>
          </div>
          <div className="mt-4 md:mt-0 flex space-x-2 bg-white p-1 rounded-lg shadow-sm border border-gray-200">
            <button 
              className={`px-4 py-2 text-sm rounded-md transition-colors ${
                selectedTimeRange === 'today' 
                  ? 'bg-primary-500 text-white' 
                  : 'text-gray-600 hover:bg-gray-100'
              }`}
              onClick={() => setSelectedTimeRange('today')}
            >
              Today
            </button>
            <button 
              className={`px-4 py-2 text-sm rounded-md transition-colors ${
                selectedTimeRange === 'week' 
                  ? 'bg-primary-500 text-white' 
                  : 'text-gray-600 hover:bg-gray-100'
              }`}
              onClick={() => setSelectedTimeRange('week')}
            >
              This Week
            </button>
            <button 
              className={`px-4 py-2 text-sm rounded-md transition-colors ${
                selectedTimeRange === 'month' 
                  ? 'bg-primary-500 text-white' 
                  : 'text-gray-600 hover:bg-gray-100'
              }`}
              onClick={() => setSelectedTimeRange('month')}
            >
              This Month
            </button>
          </div>
        </div>
        
        {/* Key metrics & stats */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          <Card className={`p-6 bg-gradient-to-br from-blue-50 to-blue-100 border-none rounded-xl ${statCardAnimation}`}>
            <div className="flex items-center justify-between mb-4">
              <div className="w-12 h-12 rounded-full bg-blue-500/20 flex items-center justify-center">
                <Car className="text-blue-600" size={24} />
              </div>
              {renderGrowthIndicator(stats.driversGrowth)}
            </div>
            <h3 className="text-gray-500 text-sm font-medium">Total Drivers</h3>
            <div className="mt-1 flex items-end">
              <div className="text-3xl font-bold text-blue-800">
                {isLoading ? "..." : stats.totalDrivers.toLocaleString()}
              </div>
            </div>
          </Card>
          
          <Card className={`p-6 bg-gradient-to-br from-purple-50 to-purple-100 border-none rounded-xl ${statCardAnimation}`}>
            <div className="flex items-center justify-between mb-4">
              <div className="w-12 h-12 rounded-full bg-purple-500/20 flex items-center justify-center">
                <Users className="text-purple-600" size={24} />
              </div>
              {renderGrowthIndicator(stats.ridersGrowth)}
            </div>
            <h3 className="text-gray-500 text-sm font-medium">Total Riders</h3>
            <div className="mt-1 flex items-end">
              <div className="text-3xl font-bold text-purple-800">
                {isLoading ? "..." : stats.totalRiders.toLocaleString()}
              </div>
            </div>
          </Card>
          
          <Card className={`p-6 bg-gradient-to-br from-emerald-50 to-emerald-100 border-none rounded-xl ${statCardAnimation}`}>
            <div className="flex items-center justify-between mb-4">
              <div className="w-12 h-12 rounded-full bg-emerald-500/20 flex items-center justify-center">
                <Activity className="text-emerald-600" size={24} />
              </div>
              {renderGrowthIndicator(stats.ridesGrowth)}
            </div>
            <h3 className="text-gray-500 text-sm font-medium">Active Rides</h3>
            <div className="mt-1 flex items-end">
              <div className="text-3xl font-bold text-emerald-800">
                {isLoading ? "..." : stats.activeRides.toLocaleString()}
              </div>
            </div>
          </Card>
          
          <Card className={`p-6 bg-gradient-to-br from-amber-50 to-amber-100 border-none rounded-xl ${statCardAnimation}`}>
            <div className="flex items-center justify-between mb-4">
              <div className="w-12 h-12 rounded-full bg-amber-500/20 flex items-center justify-center">
                <AlertTriangle className="text-amber-600" size={24} />
              </div>
            </div>
            <h3 className="text-gray-500 text-sm font-medium">Pending Requests</h3>
            <div className="mt-1 flex items-end">
              <div className="text-3xl font-bold text-amber-800">
                {isLoading ? "..." : stats.pendingRides.toLocaleString()}
              </div>
            </div>
          </Card>
        </div>
        
        {/* Secondary metrics */}
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-6">
          <Card className={`p-6 bg-white rounded-xl border border-gray-200 ${statCardAnimation}`}>
            <div className="flex items-center gap-4">
              <div className="w-12 h-12 rounded-full bg-green-100 flex items-center justify-center">
                <CheckCircle className="text-green-600" size={22} />
              </div>
              <div>
                <p className="text-sm text-gray-500">Completed Today</p>
                <p className="text-2xl font-bold text-green-700">
                  {isLoading ? "..." : stats.completedToday.toLocaleString()}
                </p>
              </div>
            </div>
          </Card>
          
          <Card className={`p-6 bg-white rounded-xl border border-gray-200 ${statCardAnimation}`}>
            <div className="flex items-center gap-4">
              <div className="w-12 h-12 rounded-full bg-red-100 flex items-center justify-center">
                <AlertTriangle className="text-red-600" size={22} />
              </div>
              <div>
                <p className="text-sm text-gray-500">Cancelled Today</p>
                <p className="text-2xl font-bold text-red-700">
                  {isLoading ? "..." : stats.cancelledToday.toLocaleString()}
                </p>
              </div>
            </div>
          </Card>
          
          <Card className={`p-6 bg-white rounded-xl border border-gray-200 ${statCardAnimation}`}>
            <div className="flex items-center gap-4">
              <div className="w-12 h-12 rounded-full bg-blue-100 flex items-center justify-center">
                <Clock className="text-blue-600" size={22} />
              </div>
              <div>
                <p className="text-sm text-gray-500">Avg Trip Time</p>
                <p className="text-2xl font-bold text-blue-700">
                  {isLoading ? "..." : `${stats.avgTripTime} min`}
                </p>
              </div>
            </div>
          </Card>
          
          <Card className={`p-6 bg-white rounded-xl border border-gray-200 ${statCardAnimation}`}>
            <div className="flex items-center gap-4">
              <div className="w-12 h-12 rounded-full bg-purple-100 flex items-center justify-center">
                <MapPin className="text-purple-600" size={22} />
              </div>
              <div>
                <p className="text-sm text-gray-500">Service Zones</p>
                <p className="text-2xl font-bold text-purple-700">
                  {isLoading ? "..." : stats.totalZones.toLocaleString()}
                </p>
              </div>
            </div>
          </Card>
        </div>
        
        {/* Revenue & Analytics section */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <Card className="lg:col-span-2 p-6 border-none rounded-xl shadow-md bg-white">
            <div className="flex justify-between items-center mb-6">
              <h3 className="text-lg font-semibold text-gray-800">Revenue Overview</h3>
              <div className="flex items-center text-sm bg-gray-100 rounded-lg overflow-hidden">
                <button className="px-3 py-1.5 bg-primary-500 text-white">Daily</button>
                <button className="px-3 py-1.5 text-gray-600 hover:bg-gray-200">Weekly</button>
                <button className="px-3 py-1.5 text-gray-600 hover:bg-gray-200">Monthly</button>
              </div>
            </div>
            
            <div className="flex justify-between items-start mb-8">
              <div>
                <span className="text-sm text-gray-500">Total Revenue</span>
                <div className="flex items-baseline">
                  <span className="text-3xl font-bold text-gray-900">₹{stats.revenue.toLocaleString()}</span>
                  <span className="ml-2 text-sm text-green-600">
                    <ArrowUp size={14} className="inline mr-1" />
                    18.2%
                  </span>
                </div>
              </div>
              
              <div className="flex space-x-3">
                <div className="p-2 bg-blue-50 rounded-lg">
                  <BarChart3 className="text-blue-600" size={20} />
                </div>
                <div className="p-2 bg-purple-50 rounded-lg">
                  <CircleDollarSign className="text-purple-600" size={20} />
                </div>
                <div className="p-2 bg-gray-100 rounded-lg">
                  <CalendarClock className="text-gray-600" size={20} />
                </div>
              </div>
            </div>
            
            {/* Chart placeholder */}
            <div className="rounded-lg h-64">
              <Bar options={chartOptions} data={generateRevenueChartData(selectedTimeRange)} />
            </div>
          </Card>
          
          <Card className="p-6 border-none rounded-xl shadow-md bg-white">
            <h3 className="text-lg font-semibold text-gray-800 mb-6">Recent Activity</h3>
            
            <div className="space-y-4">
              {isActivitiesLoading ? (
                <div className="flex justify-center py-8">
                  <div className="animate-pulse flex space-x-4 w-full">
                    <div className="rounded-full bg-gray-200 h-12 w-12"></div>
                    <div className="flex-1 space-y-2 py-1">
                      <div className="h-4 bg-gray-200 rounded w-3/4"></div>
                      <div className="h-4 bg-gray-200 rounded w-1/2"></div>
                    </div>
                  </div>
                </div>
              ) : activitiesError ? (
                <div className="text-center py-4 text-gray-500">Failed to load activities</div>
              ) : (
                <>
                  {(recentActivitiesData?.activities || []).map((activity: Activity) => (
                    <div key={activity.id} className="flex items-start space-x-4">
                      <div className={`w-10 h-10 rounded-full ${
                        activity.type === 'ride_completed' ? 'bg-green-100' : 
                        activity.type === 'driver_registered' ? 'bg-blue-100' : 
                        activity.type === 'ride_cancelled' ? 'bg-amber-100' : 
                        activity.type === 'zone_activated' ? 'bg-purple-100' : 'bg-gray-100'
                      } flex items-center justify-center flex-shrink-0`}>
                        {activity.icon === 'CheckCircle' && <CheckCircle size={18} className="text-green-600" />}
                        {activity.icon === 'Users' && <Users size={18} className="text-blue-600" />}
                        {activity.icon === 'AlertTriangle' && <AlertTriangle size={18} className="text-amber-600" />}
                        {activity.icon === 'MapPin' && <MapPin size={18} className="text-purple-600" />}
                      </div>
                      <div>
                        <p className="text-sm font-medium">{activity.title}</p>
                        <p className="text-xs text-gray-500">{activity.description} • {activity.relativeTime}</p>
                      </div>
                    </div>
                  ))}
                </>
              )}
              
              <Link href="/activities" className="w-full mt-3 py-2 text-sm text-primary-600 hover:text-primary-800 font-medium rounded-lg border border-gray-200 hover:bg-gray-50 transition-colors block text-center">
                View All Activity
              </Link>
            </div>
          </Card>
        </div>
        
        {/* Driver & Customer Section */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <Card className="p-6 bg-white rounded-xl border border-gray-200">
            <div className="flex justify-between items-center mb-6">
              <h3 className="text-lg font-semibold text-gray-800">Top Drivers</h3>
              <Link href="/drivers/top" className="text-sm text-primary-600 hover:text-primary-800">View All</Link>
            </div>
            
            {isDriversLoading ? (
              <div className="text-center py-8 animate-pulse space-y-4">
                <div className="h-5 bg-gray-200 rounded-md w-3/4 mx-auto"></div>
                <div className="h-5 bg-gray-200 rounded-md w-3/4 mx-auto"></div>
                <div className="h-5 bg-gray-200 rounded-md w-3/4 mx-auto"></div>
              </div>
            ) : driversError ? (
              <div className="text-center py-4 text-gray-500">Failed to load drivers</div>
            ) : (
              <div className="space-y-3">
                {(topDriversData?.drivers || []).map((driver: Driver) => (
                  <div key={driver.id} className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                    <div className="flex items-center space-x-3">
                      <div className="w-10 h-10 rounded-full bg-primary-100 flex items-center justify-center">
                        <span className="text-primary-600 font-medium">{driver.initials}</span>
                      </div>
                      <div>
                        <p className="font-medium">{driver.name}</p>
                        <p className="text-xs text-gray-500">
                          {driver.totalRides} rides this {selectedTimeRange}
                          {driver.city && ` • ${driver.city}`}
                        </p>
                      </div>
                    </div>
                    <div className="text-sm font-medium text-green-600">{driver.rating.toFixed(2)} ⭐</div>
                  </div>
                ))}
              </div>
            )}
          </Card>
          
          <Card className="p-6 bg-white rounded-xl border border-gray-200">
            <div className="flex justify-between items-center mb-6">
              <h3 className="text-lg font-semibold text-gray-800">Recent Bookings</h3>
              <Link href="/bookings?sort=recent" className="text-sm text-primary-600 hover:text-primary-800">View All</Link>
            </div>
            
            {isBookingsLoading ? (
              <div className="text-center py-8 animate-pulse space-y-4">
                <div className="h-5 bg-gray-200 rounded-md w-3/4 mx-auto"></div>
                <div className="h-5 bg-gray-200 rounded-md w-3/4 mx-auto"></div>
                <div className="h-5 bg-gray-200 rounded-md w-3/4 mx-auto"></div>
              </div>
            ) : bookingsError ? (
              <div className="text-center py-4 text-gray-500">Failed to load bookings</div>
            ) : (
              <div className="overflow-x-auto">
                <table className="min-w-full">
                  <thead>
                    <tr>
                      <th className="text-left py-2 px-3 text-xs font-medium text-gray-500 uppercase tracking-wider">Customer</th>
                      <th className="text-left py-2 px-3 text-xs font-medium text-gray-500 uppercase tracking-wider">From</th>
                      <th className="text-left py-2 px-3 text-xs font-medium text-gray-500 uppercase tracking-wider">To</th>
                      <th className="text-left py-2 px-3 text-xs font-medium text-gray-500 uppercase tracking-wider">City</th>
                      <th className="text-right py-2 px-3 text-xs font-medium text-gray-500 uppercase tracking-wider">Amount</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-200">
                    {(recentBookingsData?.bookings || []).slice(0, 3).map((booking: Booking) => (
                      <tr key={booking.id}>
                        <td className="py-2 px-3 whitespace-nowrap">{booking.customer}</td>
                        <td className="py-2 px-3 whitespace-nowrap">{booking.from}</td>
                        <td className="py-2 px-3 whitespace-nowrap">{booking.to}</td>
                        <td className="py-2 px-3 whitespace-nowrap">{booking.city || 'Unknown'}</td>
                        <td className="py-2 px-3 whitespace-nowrap text-right">₹{booking.amount}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </Card>
        </div>
      </div>
    </DashboardLayout>
  );
} 
