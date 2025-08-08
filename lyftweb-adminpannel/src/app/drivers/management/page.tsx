'use client';

import React, { useState, useEffect, useMemo } from 'react';
import { useRouter } from 'next/navigation';
import DashboardLayout from '../../../layouts/DashboardLayout';
import { Card } from '../../../components/Card';
import { Button } from '../../../components/Button';
import { Input } from '../../../components/Input';
import { supabase } from '../../../lib/supabaseClient';
import { ServiceType } from '../../../constants';
import { Driver, DriverStatus, DriverMapData } from '../../../types/driver-vehicle';
import { getDrivers, getDriverStats, getDriverLocations } from '../../../services/driverService';
import DriverMap from '../../../components/DriverMap';
import { 
  Search, 
  UserPlus, 
  Filter, 
  MoreHorizontal, 
  Star, 
  Phone, 
  Mail, 
  CheckCircle, 
  XCircle, 
  AlertCircle,
  Clock,
  Car,
  Bike,
  Truck,
  Umbrella,
  MapPin,
  Map as MapIcon,
  List
} from 'lucide-react';

export default function DriverManagementPage() {
  const router = useRouter();
  const [drivers, setDrivers] = useState<Driver[]>([]);
  const [driverLocations, setDriverLocations] = useState<DriverMapData[]>([]);
  const [filteredDrivers, setFilteredDrivers] = useState<Driver[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isLoadingMap, setIsLoadingMap] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState<DriverStatus | 'all'>('all');
  const [serviceFilter, setServiceFilter] = useState<ServiceType | 'all'>('all');
  const [viewMode, setViewMode] = useState<'list' | 'map'>('list');
  const [showOnlineOnly, setShowOnlineOnly] = useState<boolean>(false);
  const [driverStats, setDriverStats] = useState({
    total: 0,
    active: 0,
    inactive: 0,
    pending: 0,
    suspended: 0,
    totalByCab: 0,
    totalByBike: 0,
    totalByAuto: 0,
    totalByToto: 0
  });
  
  useEffect(() => {
    fetchDrivers();
    if (viewMode === 'map') {
      fetchDriverLocations();
    }
    
    // Set up real-time subscription for driver updates
    const driversSubscription = supabase
      .channel('public:drivers')
      .on('postgres_changes', { 
        event: '*', 
        schema: 'public', 
        table: 'drivers' 
      }, () => {
        fetchDrivers();
        if (viewMode === 'map') {
          fetchDriverLocations();
        }
      })
      .subscribe();
    
    return () => {
      supabase.removeChannel(driversSubscription);
    };
  }, [viewMode, statusFilter, showOnlineOnly]);
  
  useEffect(() => {
    filterDrivers();
  }, [drivers, searchTerm, statusFilter, serviceFilter]);
  
  const fetchDrivers = async () => {
    setIsLoading(true);
    setError(null);
    
    try {
      // Fetch drivers
      const driversData = await getDrivers();
      setDrivers(driversData);
      
      // Fetch driver stats
      const stats = await getDriverStats();
      setDriverStats({
        total: stats.total,
        active: stats.active,
        inactive: stats.inactive,
        pending: stats.pending,
        suspended: stats.suspended,
        totalByCab: stats.totalByCab,
        totalByBike: stats.totalByBike,
        totalByAuto: stats.totalByAuto,
        totalByToto: stats.totalByToto
      });
    } catch (error) {
      console.error('Error fetching driver data:', error);
      setError('Failed to load driver data. Please try again.');
    } finally {
      setIsLoading(false);
    }
  };
  
  const fetchDriverLocations = async () => {
    setIsLoadingMap(true);
    try {
      const filters = {
        status: statusFilter !== 'all' ? statusFilter : undefined,
        online: showOnlineOnly
      };
      const locationData = await getDriverLocations(filters);
      setDriverLocations(locationData);
    } catch (error) {
      console.error('Error fetching driver locations:', error);
      setError('Failed to load map data. Please try again.');
    } finally {
      setIsLoadingMap(false);
    }
  };
  
  const filterDrivers = () => {
    let filtered = [...drivers];
    
    // Apply search term filter
    if (searchTerm) {
      const term = searchTerm.toLowerCase();
      filtered = filtered.filter(driver => 
        driver.full_name.toLowerCase().includes(term) ||
        driver.email.toLowerCase().includes(term) ||
        driver.phone?.toLowerCase().includes(term) ||
        driver.city?.toLowerCase().includes(term)
      );
    }
    
    // Apply status filter
    if (statusFilter !== 'all') {
      filtered = filtered.filter(driver => driver.status === statusFilter);
    }
    
    // Apply service type filter
    if (serviceFilter !== 'all') {
      filtered = filtered.filter(driver => driver.service_type === serviceFilter);
    }
    
    setFilteredDrivers(filtered);
  };
  
  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    return date.toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric'
    });
  };
  
  const getStatusBadgeClass = (status: DriverStatus) => {
    switch (status) {
      case 'active':
        return 'bg-green-100 text-green-800';
      case 'inactive':
        return 'bg-gray-100 text-gray-800';
      case 'pending':
        return 'bg-yellow-100 text-yellow-800';
      case 'suspended':
        return 'bg-red-100 text-red-800';
      default:
        return 'bg-gray-100 text-gray-800';
    }
  };
  
  const getServiceTypeIcon = (serviceType: ServiceType) => {
    switch (serviceType) {
      case 'cab':
        return <Car size={16} className="text-blue-500" />;
      case 'bike':
        return <Bike size={16} className="text-green-500" />;
      case 'auto':
        return <Truck size={16} className="text-yellow-500" />;
      case 'toto':
        return <Umbrella size={16} className="text-purple-500" />;
      default:
        return <Car size={16} className="text-gray-500" />;
    }
  };
  
  const getServiceTypeBadgeClass = (serviceType: ServiceType) => {
    switch (serviceType) {
      case 'cab':
        return 'bg-blue-100 text-blue-800';
      case 'bike':
        return 'bg-green-100 text-green-800';
      case 'auto':
        return 'bg-yellow-100 text-yellow-800';
      case 'toto':
        return 'bg-purple-100 text-purple-800';
      default:
        return 'bg-gray-100 text-gray-800';
    }
  };
  
  const handleDriverClick = (driverId: string) => {
    router.push(`/drivers/${driverId}`);
  };
  
  const toggleViewMode = () => {
    const newMode = viewMode === 'list' ? 'map' : 'list';
    setViewMode(newMode);
    if (newMode === 'map') {
      fetchDriverLocations();
    }
  };
  
  const StatusBadge = ({ status }: { status: DriverStatus }) => {
    let icon;
    switch (status) {
      case 'active':
        icon = <CheckCircle size={14} className="mr-1" />;
        break;
      case 'suspended':
        icon = <XCircle size={14} className="mr-1" />;
        break;
      case 'pending':
        icon = <Clock size={14} className="mr-1" />;
        break;
      default:
        icon = <AlertCircle size={14} className="mr-1" />;
    }
    
    return (
      <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${getStatusBadgeClass(status)}`}>
        {icon}
        {status.charAt(0).toUpperCase() + status.slice(1)}
      </span>
    );
  };
  
  return (
    <DashboardLayout>
      <div className="space-y-6">
        <div className="flex justify-between items-center">
          <div>
            <h1 className="text-2xl font-bold text-gray-900">Driver Management</h1>
            <p className="text-gray-500">Manage your drivers and monitor their locations</p>
          </div>
          
          <div className="flex space-x-3">
            <Button 
              variant="outline"
              onClick={toggleViewMode}
            >
              {viewMode === 'list' ? (
                <>
                  <MapIcon size={16} className="mr-2" />
                  Show Map
                </>
              ) : (
                <>
                  <List size={16} className="mr-2" />
                  Show List
                </>
              )}
            </Button>
            
            <Button onClick={() => router.push('/drivers/new')}>
              <UserPlus size={16} className="mr-2" />
              Add New Driver
            </Button>
          </div>
        </div>
        
        {error && (
          <div className="bg-red-50 text-red-600 p-3 rounded-md border border-red-100">
            {error}
          </div>
        )}
        
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-4">
          <Card className="p-4 flex flex-col">
            <span className="text-sm text-gray-500">Total Drivers</span>
            <span className="text-2xl font-bold mt-2">{driverStats.total}</span>
          </Card>
          <Card className="p-4 flex flex-col">
            <span className="text-sm text-green-500">Active</span>
            <span className="text-2xl font-bold mt-2">{driverStats.active}</span>
          </Card>
          <Card className="p-4 flex flex-col">
            <span className="text-sm text-yellow-500">Pending</span>
            <span className="text-2xl font-bold mt-2">{driverStats.pending}</span>
          </Card>
          <Card className="p-4 flex flex-col">
            <span className="text-sm text-gray-500">Inactive</span>
            <span className="text-2xl font-bold mt-2">{driverStats.inactive}</span>
          </Card>
          <Card className="p-4 flex flex-col">
            <span className="text-sm text-red-500">Suspended</span>
            <span className="text-2xl font-bold mt-2">{driverStats.suspended}</span>
          </Card>
        </div>
        
        <div className="bg-white p-4 rounded-lg border border-gray-200 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="relative w-full sm:w-96">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400" size={18} />
            <Input
              placeholder="Search by name, email, phone or city..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="pl-10"
            />
          </div>
          
          <div className="flex flex-wrap gap-2">
            <div>
              <select
                className="rounded-md border border-gray-300 p-2 text-sm"
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value as DriverStatus | 'all')}
              >
                <option value="all">All Statuses</option>
                <option value="active">Active</option>
                <option value="inactive">Inactive</option>
                <option value="pending">Pending</option>
                <option value="suspended">Suspended</option>
              </select>
            </div>
            
            <div>
              <select
                className="rounded-md border border-gray-300 p-2 text-sm"
                value={serviceFilter}
                onChange={(e) => setServiceFilter(e.target.value as ServiceType | 'all')}
              >
                <option value="all">All Services</option>
                <option value="cab">Cab</option>
                <option value="bike">Bike</option>
                <option value="auto">Auto</option>
                <option value="toto">Toto</option>
              </select>
            </div>
            
            {viewMode === 'map' && (
              <div className="flex items-center">
                <input
                  type="checkbox"
                  id="onlineOnly"
                  checked={showOnlineOnly}
                  onChange={() => {
                    setShowOnlineOnly(!showOnlineOnly);
                  }}
                  className="mr-2"
                />
                <label htmlFor="onlineOnly" className="text-sm">Online Only</label>
              </div>
            )}
          </div>
        </div>
        
        {viewMode === 'map' ? (
          <div className="h-[600px] bg-white p-3 rounded-lg border border-gray-200">
            {isLoadingMap ? (
              <div className="h-full flex items-center justify-center text-gray-500">
                Loading map data...
              </div>
            ) : driverLocations.length > 0 ? (
              <DriverMap drivers={driverLocations} onDriverClick={handleDriverClick} />
            ) : (
              <div className="h-full flex items-center justify-center text-gray-500">
                No driver location data available with the current filters.
              </div>
            )}
          </div>
        ) : (
          <div>
            <h2 className="text-lg font-medium mb-4">Driver List</h2>
            {isLoading ? (
              <div className="py-4 text-center text-gray-500">Loading...</div>
            ) : filteredDrivers.length === 0 ? (
              <div className="bg-white p-6 rounded-lg border border-gray-200 text-center text-gray-500">
                No drivers found matching your criteria
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {filteredDrivers.map(driver => (
                  <Card
                    key={driver.id}
                    className="p-4 cursor-pointer hover:shadow-md transition-shadow"
                    onClick={() => handleDriverClick(driver.id)}
                  >
                    <div className="flex justify-between items-start">
                      <div className="flex items-start space-x-3">
                        <div className="w-12 h-12 rounded-full bg-gray-200 flex items-center justify-center uppercase text-gray-600 font-semibold text-lg">
                          {driver.full_name.charAt(0)}
                        </div>
                        <div>
                          <div className="flex items-center gap-2">
                            <h3 className="font-medium text-lg">{driver.full_name}</h3>
                            {driver.rating && (
                              <div className="flex items-center text-yellow-500">
                                <Star size={14} />
                                <span className="text-xs ml-0.5">{driver.rating.toFixed(1)}</span>
                              </div>
                            )}
                          </div>
                          <div className="flex items-center gap-1 text-sm text-gray-500 mt-1">
                            <Mail size={14} />
                            <span>{driver.email}</span>
                          </div>
                          {driver.phone && (
                            <div className="flex items-center gap-1 text-sm text-gray-500 mt-1">
                              <Phone size={14} />
                              <span>{driver.phone}</span>
                            </div>
                          )}
                        </div>
                      </div>
                      <StatusBadge status={driver.status} />
                    </div>
                    
                    <div className="mt-4 flex justify-between items-center">
                      <div className="flex items-center gap-1 bg-gray-50 p-1 px-2 rounded text-sm">
                        {getServiceTypeIcon(driver.service_type)}
                        <span className={`px-2 py-0.5 rounded-full text-xs font-medium ${getServiceTypeBadgeClass(driver.service_type)}`}>
                          {driver.service_type.charAt(0).toUpperCase() + driver.service_type.slice(1)}
                        </span>
                      </div>
                      
                      <div className="flex items-center gap-1 text-xs text-gray-500">
                        <Clock size={12} />
                        <span>Joined {formatDate(driver.joined_at)}</span>
                      </div>
                    </div>
                    
                    <div className="mt-2 flex justify-between items-center">
                      <div className="text-xs">
                        <span className={driver.is_online ? 'text-green-500' : 'text-gray-400'}>●</span>
                        <span className="ml-1 text-gray-500">{driver.is_online ? 'Online' : 'Offline'}</span>
                      </div>
                      
                      {driver.city && (
                        <div className="text-xs text-gray-500 flex items-center gap-1">
                          <MapPin size={12} />
                          <span>{driver.city}</span>
                        </div>
                      )}
                    </div>
                  </Card>
                ))}
              </div>
            )}
          </div>
        )}
      </div>
    </DashboardLayout>
  );
} 