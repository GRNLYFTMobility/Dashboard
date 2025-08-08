'use client';

import React, { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import DashboardLayout from '../../layouts/DashboardLayout';
import { Card } from '../../components/Card';
import { Button } from '../../components/Button';
import { Input } from '../../components/Input';
import { supabase } from '../../lib/supabaseClient';
import { ServiceType } from '../../constants';
import { Vehicle, VehicleStatus } from '../../types/driver-vehicle';
import { getVehicles, getVehicleStats } from '../../services/vehicleService';
import { 
  Search, 
  Plus, 
  Settings, 
  Calendar, 
  Clock, 
  User, 
  AlertTriangle,
  Car,
  Bike,
  Truck,
  Umbrella,
  CheckCircle,
  XCircle,
  Wrench
} from 'lucide-react';

export default function VehiclesPage() {
  const router = useRouter();
  const [vehicles, setVehicles] = useState<Vehicle[]>([]);
  const [filteredVehicles, setFilteredVehicles] = useState<Vehicle[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState<VehicleStatus | 'all'>('all');
  const [serviceFilter, setServiceFilter] = useState<ServiceType | 'all'>('all');
  const [vehicleStats, setVehicleStats] = useState({
    total: 0,
    active: 0,
    inactive: 0,
    maintenance: 0,
    totalByCab: 0,
    totalByBike: 0,
    totalByAuto: 0,
    totalByToto: 0
  });
  
  useEffect(() => {
    fetchVehicles();
    
    // Set up real-time subscription
    const vehiclesSubscription = supabase
      .channel('public:vehicles')
      .on('postgres_changes', { 
        event: '*', 
        schema: 'public', 
        table: 'vehicles' 
      }, () => {
        fetchVehicles();
      })
      .subscribe();
    
    return () => {
      supabase.removeChannel(vehiclesSubscription);
    };
  }, []);
  
  useEffect(() => {
    filterVehicles();
  }, [vehicles, searchTerm, statusFilter, serviceFilter]);
  
  const fetchVehicles = async () => {
    setIsLoading(true);
    setError(null);
    
    try {
      // Fetch vehicles
      const vehiclesData = await getVehicles();
      setVehicles(vehiclesData);
      
      // Fetch vehicle stats
      const stats = await getVehicleStats();
      setVehicleStats({
        total: stats.total,
        active: stats.active,
        inactive: stats.inactive,
        maintenance: stats.maintenance,
        totalByCab: stats.totalByCab,
        totalByBike: stats.totalByBike,
        totalByAuto: stats.totalByAuto,
        totalByToto: stats.totalByToto
      });
    } catch (error) {
      console.error('Error fetching vehicle data:', error);
      setError('Failed to load vehicle data. Please try again.');
    } finally {
      setIsLoading(false);
    }
  };
  
  const filterVehicles = () => {
    let filtered = [...vehicles];
    
    // Apply search term filter
    if (searchTerm) {
      const term = searchTerm.toLowerCase();
      filtered = filtered.filter(vehicle => 
        vehicle.make.toLowerCase().includes(term) ||
        vehicle.model.toLowerCase().includes(term) ||
        vehicle.license_plate.toLowerCase().includes(term) ||
        vehicle.driver?.full_name.toLowerCase().includes(term)
      );
    }
    
    // Apply status filter
    if (statusFilter !== 'all') {
      filtered = filtered.filter(vehicle => vehicle.status === statusFilter);
    }
    
    // Apply service type filter
    if (serviceFilter !== 'all') {
      filtered = filtered.filter(vehicle => vehicle.service_type === serviceFilter);
    }
    
    setFilteredVehicles(filtered);
  };
  
  const formatDate = (dateString?: string) => {
    if (!dateString) return 'N/A';
    const date = new Date(dateString);
    return date.toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric'
    });
  };
  
  const getStatusBadgeClass = (status: VehicleStatus) => {
    switch (status) {
      case 'active':
        return 'bg-green-100 text-green-800';
      case 'inactive':
        return 'bg-gray-100 text-gray-800';
      case 'maintenance':
        return 'bg-yellow-100 text-yellow-800';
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
  
  const handleVehicleClick = (vehicleId: string) => {
    router.push(`/vehicles/${vehicleId}`);
  };
  
  const StatusBadge = ({ status }: { status: VehicleStatus }) => {
    let icon;
    switch (status) {
      case 'active':
        icon = <CheckCircle size={14} className="mr-1" />;
        break;
      case 'maintenance':
        icon = <Wrench size={14} className="mr-1" />;
        break;
      default:
        icon = <XCircle size={14} className="mr-1" />;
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
            <h1 className="text-2xl font-bold text-gray-900">Vehicle Management</h1>
            <p className="text-gray-500">Manage your fleet vehicles and their details</p>
          </div>
          
          <Button onClick={() => router.push('/vehicles/new')}>
            <Plus size={16} className="mr-2" />
            Add New Vehicle
          </Button>
        </div>
        
        {error && (
          <div className="bg-red-50 text-red-600 p-3 rounded-md border border-red-100">
            {error}
          </div>
        )}
        
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          <Card className="p-4 flex flex-col">
            <span className="text-sm text-gray-500">Total Vehicles</span>
            <span className="text-2xl font-bold mt-2">{vehicleStats.total}</span>
          </Card>
          <Card className="p-4 flex flex-col">
            <span className="text-sm text-green-500">Active</span>
            <span className="text-2xl font-bold mt-2">{vehicleStats.active}</span>
          </Card>
          <Card className="p-4 flex flex-col">
            <span className="text-sm text-yellow-500">Maintenance</span>
            <span className="text-2xl font-bold mt-2">{vehicleStats.maintenance}</span>
          </Card>
          <Card className="p-4 flex flex-col">
            <span className="text-sm text-gray-500">Inactive</span>
            <span className="text-2xl font-bold mt-2">{vehicleStats.inactive}</span>
          </Card>
        </div>
        
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          <Card className="p-4 flex items-center gap-3">
            <Car size={24} className="text-blue-500" />
            <div>
              <span className="text-sm text-gray-500">Cab Vehicles</span>
              <span className="block text-lg font-semibold">{vehicleStats.totalByCab}</span>
            </div>
          </Card>
          <Card className="p-4 flex items-center gap-3">
            <Bike size={24} className="text-green-500" />
            <div>
              <span className="text-sm text-gray-500">Bikes</span>
              <span className="block text-lg font-semibold">{vehicleStats.totalByBike}</span>
            </div>
          </Card>
          <Card className="p-4 flex items-center gap-3">
            <Truck size={24} className="text-yellow-500" />
            <div>
              <span className="text-sm text-gray-500">Autos</span>
              <span className="block text-lg font-semibold">{vehicleStats.totalByAuto}</span>
            </div>
          </Card>
          <Card className="p-4 flex items-center gap-3">
            <Umbrella size={24} className="text-purple-500" />
            <div>
              <span className="text-sm text-gray-500">Totos</span>
              <span className="block text-lg font-semibold">{vehicleStats.totalByToto}</span>
            </div>
          </Card>
        </div>
        
        <div className="bg-white p-4 rounded-lg border border-gray-200 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="relative w-full sm:w-96">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400" size={18} />
            <Input
              placeholder="Search by make, model, license plate or driver..."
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
                onChange={(e) => setStatusFilter(e.target.value as VehicleStatus | 'all')}
              >
                <option value="all">All Statuses</option>
                <option value="active">Active</option>
                <option value="inactive">Inactive</option>
                <option value="maintenance">Maintenance</option>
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
          </div>
        </div>
        
        <div>
          <h2 className="text-lg font-medium mb-4">Vehicle List</h2>
          {isLoading ? (
            <div className="py-4 text-center text-gray-500">Loading...</div>
          ) : filteredVehicles.length === 0 ? (
            <div className="bg-white p-6 rounded-lg border border-gray-200 text-center text-gray-500">
              No vehicles found matching your criteria
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {filteredVehicles.map(vehicle => (
                <Card
                  key={vehicle.id}
                  className="p-4 cursor-pointer hover:shadow-md transition-shadow"
                  onClick={() => handleVehicleClick(vehicle.id)}
                >
                  <div className="flex justify-between">
                    <div>
                      <h3 className="font-medium text-lg">{vehicle.make} {vehicle.model}</h3>
                      <div className="flex items-center gap-2 mt-1">
                        <span className="text-sm font-medium">{vehicle.license_plate}</span>
                        <span className={`px-2 py-0.5 rounded-full text-xs font-medium ${getServiceTypeBadgeClass(vehicle.service_type)}`}>
                          {getServiceTypeIcon(vehicle.service_type)}
                          <span className="ml-1">{vehicle.service_type.charAt(0).toUpperCase() + vehicle.service_type.slice(1)}</span>
                        </span>
                      </div>
                    </div>
                    <StatusBadge status={vehicle.status} />
                  </div>
                  
                  {/* Vehicle details */}
                  <div className="mt-4 space-y-2">
                    {vehicle.driver && (
                      <div className="flex items-center gap-1 text-sm">
                        <User size={14} className="text-gray-400" />
                        <span>Driver: {vehicle.driver.full_name}</span>
                      </div>
                    )}
                    
                    {vehicle.year && (
                      <div className="flex items-center gap-1 text-sm">
                        <Calendar size={14} className="text-gray-400" />
                        <span>Year: {vehicle.year}</span>
                        {vehicle.color && <span className="ml-2">Color: {vehicle.color}</span>}
                      </div>
                    )}
                    
                    <div className="flex items-center gap-1 text-sm">
                      <Clock size={14} className="text-gray-400" />
                      <span>Added: {formatDate(vehicle.created_at)}</span>
                    </div>
                  </div>
                  
                  {/* Document warnings */}
                  {vehicle.registration_expiry && new Date(vehicle.registration_expiry) <= new Date(Date.now() + 30 * 24 * 60 * 60 * 1000) && (
                    <div className="mt-3 flex items-center gap-1 text-xs text-amber-700 bg-amber-50 p-2 rounded">
                      <AlertTriangle size={12} />
                      <span>Registration expires on {formatDate(vehicle.registration_expiry)}</span>
                    </div>
                  )}
                </Card>
              ))}
            </div>
          )}
        </div>
      </div>
    </DashboardLayout>
  );
} 
