'use client';

import React, { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import DashboardLayout from '../../layouts/DashboardLayout';
import { Card } from '../../components/Card';
import { Button } from '../../components/Button';
import { Input } from '../../components/Input';
import { supabase } from '../../lib/supabaseClient';
import { Fleet, FleetStatus } from '../../types/driver-vehicle';
import { getFleets, getFleetStats } from '../../services/fleetService';
import { 
  Search, 
  Plus, 
  Users, 
  Car, 
  MapPin, 
  Phone, 
  Truck,
  CheckCircle,
  XCircle,
  ArrowRight
} from 'lucide-react';

export default function FleetsPage() {
  const router = useRouter();
  const [fleets, setFleets] = useState<Fleet[]>([]);
  const [filteredFleets, setFilteredFleets] = useState<Fleet[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState<FleetStatus | 'all'>('all');
  const [fleetStats, setFleetStats] = useState({
    total: 0,
    active: 0,
    inactive: 0,
    totalVehicles: 0,
    averageVehiclesPerFleet: 0
  });
  
  useEffect(() => {
    fetchFleets();
    
    // Set up real-time subscription
    const fleetsSubscription = supabase
      .channel('public:fleets')
      .on('postgres_changes', { 
        event: '*', 
        schema: 'public', 
        table: 'fleets' 
      }, () => {
        fetchFleets();
      })
      .subscribe();
    
    return () => {
      supabase.removeChannel(fleetsSubscription);
    };
  }, []);
  
  useEffect(() => {
    filterFleets();
  }, [fleets, searchTerm, statusFilter]);
  
  const fetchFleets = async () => {
    setIsLoading(true);
    setError(null);
    
    try {
      // Fetch fleets
      const fleetsData = await getFleets();
      setFleets(fleetsData);
      
      // Fetch fleet stats
      const stats = await getFleetStats();
      setFleetStats(stats);
    } catch (error) {
      console.error('Error fetching fleet data:', error);
      setError('Failed to load fleet data. Please try again.');
    } finally {
      setIsLoading(false);
    }
  };
  
  const filterFleets = () => {
    let filtered = [...fleets];
    
    // Apply search term filter
    if (searchTerm) {
      const term = searchTerm.toLowerCase();
      filtered = filtered.filter(fleet => 
        fleet.name.toLowerCase().includes(term) ||
        fleet.description?.toLowerCase().includes(term) ||
        fleet.manager_name?.toLowerCase().includes(term) ||
        fleet.manager_contact?.toLowerCase().includes(term)
      );
    }
    
    // Apply status filter
    if (statusFilter !== 'all') {
      filtered = filtered.filter(fleet => fleet.status === statusFilter);
    }
    
    setFilteredFleets(filtered);
  };
  
  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    return date.toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric'
    });
  };
  
  const getStatusBadgeClass = (status: FleetStatus) => {
    switch (status) {
      case 'active':
        return 'bg-green-100 text-green-800';
      case 'inactive':
        return 'bg-gray-100 text-gray-800';
      default:
        return 'bg-gray-100 text-gray-800';
    }
  };
  
  const handleFleetClick = (fleetId: string) => {
    router.push(`/fleets/${fleetId}`);
  };
  
  const StatusBadge = ({ status }: { status: FleetStatus }) => {
    let icon;
    switch (status) {
      case 'active':
        icon = <CheckCircle size={14} className="mr-1" />;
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
            <h1 className="text-2xl font-bold text-gray-900">Fleet Management</h1>
            <p className="text-gray-500">Manage your vehicle fleets and their details</p>
          </div>
          
          <Button onClick={() => router.push('/fleets/new')}>
            <Plus size={16} className="mr-2" />
            Add New Fleet
          </Button>
        </div>
        
        {error && (
          <div className="bg-red-50 text-red-600 p-3 rounded-md border border-red-100">
            {error}
          </div>
        )}
        
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-4">
          <Card className="p-4 flex flex-col">
            <span className="text-sm text-gray-500">Total Fleets</span>
            <span className="text-2xl font-bold mt-2">{fleetStats.total}</span>
          </Card>
          <Card className="p-4 flex flex-col">
            <span className="text-sm text-green-500">Active</span>
            <span className="text-2xl font-bold mt-2">{fleetStats.active}</span>
          </Card>
          <Card className="p-4 flex flex-col">
            <span className="text-sm text-gray-500">Inactive</span>
            <span className="text-2xl font-bold mt-2">{fleetStats.inactive}</span>
          </Card>
          <Card className="p-4 flex flex-col">
            <span className="text-sm text-gray-500">Total Vehicles</span>
            <span className="text-2xl font-bold mt-2">{fleetStats.totalVehicles}</span>
          </Card>
          <Card className="p-4 flex flex-col">
            <span className="text-sm text-gray-500">Avg. Vehicles per Fleet</span>
            <span className="text-2xl font-bold mt-2">{fleetStats.averageVehiclesPerFleet.toFixed(1)}</span>
          </Card>
        </div>
        
        <div className="bg-white p-4 rounded-lg border border-gray-200 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="relative w-full sm:w-96">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400" size={18} />
            <Input
              placeholder="Search by name, description or manager..."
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
                onChange={(e) => setStatusFilter(e.target.value as FleetStatus | 'all')}
              >
                <option value="all">All Statuses</option>
                <option value="active">Active</option>
                <option value="inactive">Inactive</option>
              </select>
            </div>
          </div>
        </div>
        
        <div>
          <h2 className="text-lg font-medium mb-4">Fleet List</h2>
          {isLoading ? (
            <div className="py-4 text-center text-gray-500">Loading...</div>
          ) : filteredFleets.length === 0 ? (
            <div className="bg-white p-6 rounded-lg border border-gray-200 text-center text-gray-500">
              No fleets found matching your criteria
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {filteredFleets.map(fleet => (
                <Card
                  key={fleet.id}
                  className="p-4 cursor-pointer hover:shadow-md transition-shadow"
                  onClick={() => handleFleetClick(fleet.id)}
                >
                  <div className="flex justify-between items-start">
                    <div>
                      <h3 className="font-medium text-lg">{fleet.name}</h3>
                      <div className="text-sm text-gray-500 mt-1">
                        {fleet.description || 'No description'}
                      </div>
                    </div>
                    <StatusBadge status={fleet.status} />
                  </div>
                  
                  <div className="mt-4 grid grid-cols-2 gap-2">
                    <div className="flex items-center gap-1 bg-gray-50 p-2 rounded text-sm">
                      <Truck size={16} className="text-gray-400" />
                      <span>{fleet.vehicle_count} vehicles</span>
                    </div>
                    
                    {fleet.manager_name && (
                      <div className="flex items-center gap-1 bg-gray-50 p-2 rounded text-sm">
                        <Users size={16} className="text-gray-400" />
                        <span>{fleet.manager_name}</span>
                      </div>
                    )}
                  </div>
                  
                  <div className="mt-4 flex justify-between items-center text-sm text-gray-500">
                    <div className="flex items-center gap-1">
                      <MapPin size={14} className="text-gray-400" />
                      <span>Created {formatDate(fleet.created_at)}</span>
                    </div>
                    
                    <Button variant="ghost" size="sm" className="text-xs">
                      View Details <ArrowRight size={12} className="ml-1" />
                    </Button>
                  </div>
                </Card>
              ))}
            </div>
          )}
        </div>
      </div>
    </DashboardLayout>
  );
} 
