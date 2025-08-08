'use client';

import React, { useState, useEffect } from 'react';
import DashboardLayout from '../../layouts/DashboardLayout';
import { Card } from '../../components/Card';
import { Button } from '../../components/Button';
import { Input } from '../../components/Input';
import { supabase } from '../../lib/supabaseClient';
import { Car, MapPin, Clock, User, Phone, AlertTriangle, Zap } from 'lucide-react';

// Types for our app
type Driver = {
  id: string;
  full_name: string;
  phone: string;
  status: string;
  service_type: string;
  current_location?: {
    latitude: number;
    longitude: number;
    updated_at: string;
  };
  rating?: number;
};

type RideRequest = {
  id: string;
  rider_id: string;
  status: string;
  service_type: string;
  pickup_location_id?: string;
  dropoff_location_id?: string;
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
  created_at: string;
};

export default function DispatchPanel() {
  const [pendingRides, setPendingRides] = useState<RideRequest[]>([]);
  const [activeDrivers, setActiveDrivers] = useState<Driver[]>([]);
  const [selectedRide, setSelectedRide] = useState<RideRequest | null>(null);
  const [selectedDriver, setSelectedDriver] = useState<Driver | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isAssigning, setIsAssigning] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [dispatchMode, setDispatchMode] = useState<'manual' | 'auto' | 'smart' | 'hybrid'>('manual');
  const [filterServiceType, setFilterServiceType] = useState<string>('all');
  const [dispatchThreshold, setDispatchThreshold] = useState<number>(5); // Minutes to wait before auto-dispatch
  const [dispatchConfig, setDispatchConfig] = useState<any>(null);
  const [priorityFactor, setPriorityFactor] = useState<string>('balanced');
  const [isSavingConfig, setIsSavingConfig] = useState(false);
  
  // Fetch global dispatch configuration
  useEffect(() => {
    const fetchDispatchConfig = async () => {
      try {
        const response = await fetch('/api/dispatch/config');
        if (!response.ok) {
          console.error('Failed to fetch dispatch config', response.statusText);
          return;
        }
        
        const data = await response.json();
        
        // Set mode based on global config
        if (data.global) {
          setDispatchMode(data.global.global_dispatch_mode);
          setDispatchThreshold(data.global.auto_dispatch_threshold_minutes);
          setPriorityFactor(data.global.priority_factor);
          setDispatchConfig(data.global);
        }
        
        // If user has specific preferences, use those instead
        if (data.user) {
          if (data.user.preferred_dispatch_mode) {
            setDispatchMode(data.user.preferred_dispatch_mode);
          }
          if (data.user.auto_dispatch_threshold_minutes) {
            setDispatchThreshold(data.user.auto_dispatch_threshold_minutes);
          }
          if (data.user.preferred_priority_factor) {
            setPriorityFactor(data.user.preferred_priority_factor);
          }
        }
      } catch (error) {
        console.error('Error fetching dispatch configuration:', error);
      }
    };
    
    fetchDispatchConfig();
  }, []);
  
  // Save dispatch mode preferences when changed
  const saveDispatchModePreference = async (newMode: 'manual' | 'auto' | 'smart' | 'hybrid') => {
    setIsSavingConfig(true);
    
    try {
      const response = await fetch('/api/dispatch/config', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          user_settings: {
            preferred_dispatch_mode: newMode,
            auto_dispatch_threshold_minutes: dispatchThreshold,
            preferred_priority_factor: priorityFactor
          }
        })
      });
      
      if (!response.ok) {
        const errorData = await response.json();
        console.error('Failed to save dispatch mode preferences', errorData);
        setError(`Failed to save preferences: ${errorData.error || 'Unknown error'}`);
        return;
      }
      
      // Successfully updated
      setDispatchMode(newMode);
      setError(null);
      
    } catch (error) {
      console.error('Error saving dispatch mode preferences:', error);
      setError('Error saving preferences. Please try again.');
    } finally {
      setIsSavingConfig(false);
    }
  };
  
  // Save threshold when changed
  const saveDispatchThreshold = async (newThreshold: number) => {
    setIsSavingConfig(true);
    
    try {
      const response = await fetch('/api/dispatch/config', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          user_settings: {
            preferred_dispatch_mode: dispatchMode,
            auto_dispatch_threshold_minutes: newThreshold,
            preferred_priority_factor: priorityFactor
          }
        })
      });
      
      if (!response.ok) {
        const errorData = await response.json();
        console.error('Failed to save dispatch threshold', errorData);
        return;
      }
      
      // Successfully updated
      setDispatchThreshold(newThreshold);
      
    } catch (error) {
      console.error('Error saving dispatch threshold:', error);
    } finally {
      setIsSavingConfig(false);
    }
  };
  
  // Save priority factor when changed
  const savePriorityFactor = async (newFactor: string) => {
    setIsSavingConfig(true);
    
    try {
      const response = await fetch('/api/dispatch/config', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          user_settings: {
            preferred_dispatch_mode: dispatchMode,
            auto_dispatch_threshold_minutes: dispatchThreshold,
            preferred_priority_factor: newFactor
          }
        })
      });
      
      if (!response.ok) {
        const errorData = await response.json();
        console.error('Failed to save priority factor', errorData);
        return;
      }
      
      // Successfully updated
      setPriorityFactor(newFactor);
      
    } catch (error) {
      console.error('Error saving priority factor:', error);
    } finally {
      setIsSavingConfig(false);
    }
  };
  
  // Fetch pending rides and available drivers
  useEffect(() => {
    const fetchDispatchData = async () => {
      setIsLoading(true);
      setError(null);
      
      try {
        // Fetch pending ride requests
        const { data: ridesData, error: ridesError } = await supabase
          .from('rides')
          .select(`
            id, 
            rider_id, 
            status, 
            service_type, 
            created_at,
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
          .eq('status', 'requested')
          .order('created_at', { ascending: false });
        
        if (ridesError) throw ridesError;
        
        // Format the rides data for our UI
        const formattedRides: RideRequest[] = (ridesData || []).map((ride: any) => ({
          id: ride.id,
          rider_id: ride.rider_id,
          status: ride.status,
          service_type: ride.service_type,
          pickup_location_id: ride.pickup_location_id,
          dropoff_location_id: ride.dropoff_location_id,
          pickup_location: ride.pickup,
          dropoff_location: ride.dropoff,
          rider: ride.riders,
          created_at: ride.created_at,
        }));
        
        setPendingRides(formattedRides);
        
        // Fetch available drivers
        const { data: driversData, error: driversError } = await supabase
          .from('drivers')
          .select(`
            id, 
            full_name, 
            phone, 
            status, 
            service_type, 
            rating,
            location:driver_locations (
              latitude,
              longitude,
              updated_at
            )
          `)
          .eq('status', 'active')
          .order('rating', { ascending: false });
        
        if (driversError) throw driversError;
        
        // Format the drivers data for our UI
        const formattedDrivers: Driver[] = (driversData || []).map((driver: any) => ({
          id: driver.id,
          full_name: driver.full_name,
          phone: driver.phone,
          status: driver.status,
          service_type: driver.service_type,
          current_location: driver.location?.[0],
          rating: driver.rating,
        }));
        
        setActiveDrivers(formattedDrivers);
      } catch (error) {
        console.error('Error fetching dispatch data:', error);
        setError('Failed to load dispatch data. Please try again.');
      } finally {
        setIsLoading(false);
      }
    };
    
    fetchDispatchData();
    
    // Set up real-time subscriptions
    const ridesSubscription = supabase
      .channel('public:rides')
      .on('postgres_changes', { 
        event: '*', 
        schema: 'public', 
        table: 'rides' 
      }, () => {
        fetchDispatchData();
      })
      .subscribe();
      
    const driversSubscription = supabase
      .channel('public:driver_locations')
      .on('postgres_changes', { 
        event: '*', 
        schema: 'public', 
        table: 'driver_locations' 
      }, () => {
        fetchDispatchData();
      })
      .subscribe();
    
    return () => {
      supabase.removeChannel(ridesSubscription);
      supabase.removeChannel(driversSubscription);
    };
  }, []);
  
  // Filter the drivers based on service type
  const filteredDrivers = activeDrivers.filter(driver => 
    filterServiceType === 'all' || driver.service_type === filterServiceType
  );
  
  // Filter the rides based on service type
  const filteredRides = pendingRides.filter(ride => 
    filterServiceType === 'all' || ride.service_type === filterServiceType
  );
  
  // Assign driver to ride
  const assignDriver = async () => {
    if (!selectedRide || !selectedDriver) {
      setError('Please select both a ride and a driver');
      return;
    }
    
    setIsAssigning(true);
    setError(null);
    
    try {
      // Use the new manual assignment API endpoint
      const response = await fetch('/api/dispatch/manual-assign', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          rideId: selectedRide.id,
          driverId: selectedDriver.id
        }),
      });
      
      const result = await response.json();
      
      if (!response.ok) {
        throw new Error(result.error || 'Failed to assign driver');
      }
      
      // Reset selections after successful assignment
      setSelectedRide(null);
      setSelectedDriver(null);
      
      // Refresh the data (real-time subscription will handle this)
      
    } catch (error) {
      console.error('Error assigning driver:', error);
      setError('Failed to assign driver. Please try again.');
    } finally {
      setIsAssigning(false);
    }
  };
  
  // Auto-assign drivers based on proximity (enhanced for smart dispatch)
  const autoAssignDrivers = async (useSmartRouting = false) => {
    setIsAssigning(true);
    setError(null);
    
    try {
      // Filter rides based on selected service type
      const ridesToAssign = pendingRides
        .filter(ride => filterServiceType === 'all' || ride.service_type === filterServiceType)
        .map(ride => ride.id);
      
      if (ridesToAssign.length === 0) {
        setError('No pending rides to assign');
        setIsAssigning(false);
        return;
      }
      
      // Use the new auto assignment API endpoint
      const response = await fetch('/api/dispatch/auto-assign', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          rideIds: ridesToAssign,
          maxDistanceKm: 10,
          useSmartRouting
        }),
      });
      
      const result = await response.json();
      
      if (!response.ok) {
        throw new Error(result.error || 'Failed to auto-assign drivers');
      }
      
      // Show a summary of the assignment results
      const successCount = result.results.filter((r: any) => r.success).length;
      if (successCount > 0) {
        setError(null);
      } else {
        setError(`No drivers could be assigned. ${result.message}`);
      }
      
      // Data will be refreshed by real-time subscription
      
    } catch (error) {
      console.error('Error auto-assigning drivers:', error);
      setError('Failed to auto-assign drivers. Please try again.');
    } finally {
      setIsAssigning(false);
    }
  };
  
  // Format time elapsed since ride request
  const formatTimeElapsed = (timestamp: string) => {
    const requestTime = new Date(timestamp);
    const now = new Date();
    const diffMs = now.getTime() - requestTime.getTime();
    const diffMins = Math.floor(diffMs / 60000);
    
    if (diffMins < 1) return 'Just now';
    if (diffMins === 1) return '1 minute ago';
    if (diffMins < 60) return `${diffMins} minutes ago`;
    
    const diffHours = Math.floor(diffMins / 60);
    if (diffHours === 1) return '1 hour ago';
    return `${diffHours} hours ago`;
  };
  
  return (
    <DashboardLayout>
      <div className="space-y-6">
        <div className="flex justify-between items-center">
          <div>
            <h1 className="text-2xl font-bold text-gray-900">Dispatch Panel</h1>
            <p className="text-gray-500">Manage and assign rides to drivers</p>
          </div>
          
          <div className="flex gap-2">
            <Button 
              variant={dispatchMode === 'manual' ? 'default' : 'outline'} 
              onClick={() => saveDispatchModePreference('manual')}
              disabled={isSavingConfig}
            >
              Manual Dispatch
            </Button>
            <Button 
              variant={dispatchMode === 'auto' ? 'default' : 'outline'} 
              onClick={() => saveDispatchModePreference('auto')}
              disabled={isSavingConfig}
            >
              Auto Dispatch
            </Button>
            <Button 
              variant={dispatchMode === 'smart' ? 'default' : 'outline'} 
              onClick={() => saveDispatchModePreference('smart')}
              disabled={isSavingConfig}
            >
              Smart Dispatch
            </Button>
            {dispatchConfig?.hybrid_rules && (
              <Button 
                variant={dispatchMode === 'hybrid' ? 'default' : 'outline'} 
                onClick={() => saveDispatchModePreference('hybrid')}
                disabled={isSavingConfig}
              >
                Hybrid
              </Button>
            )}
          </div>
        </div>
        
        {error && (
          <div className="bg-red-50 text-red-600 p-3 rounded-md border border-red-100">
            {error}
          </div>
        )}
        
        <div className="flex gap-4 items-center">
          <span className="text-sm font-medium">Filter by service type:</span>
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
        
        {dispatchMode === 'auto' ? (
          <div className="bg-white p-6 rounded-lg border border-gray-200">
            <div className="flex items-center justify-between mb-4">
              <div>
                <h2 className="text-lg font-medium">Automatic Dispatch</h2>
                <p className="text-sm text-gray-500">
                  Automatically assign drivers to rides based on proximity and other factors
                </p>
              </div>
              <Button 
                onClick={() => autoAssignDrivers(false)} 
                disabled={isAssigning || pendingRides.length === 0 || activeDrivers.length === 0}
                isLoading={isAssigning}
              >
                Auto-Assign All Rides
              </Button>
            </div>
            
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 mt-6">
              <Card className="p-4 border border-gray-200">
                <h3 className="text-sm font-medium mb-2">Pending Ride Requests</h3>
                {isLoading ? (
                  <div className="py-4 text-center text-gray-500">Loading...</div>
                ) : filteredRides.length === 0 ? (
                  <div className="py-4 text-center text-gray-500">No pending ride requests</div>
                ) : (
                  <div className="space-y-2 max-h-80 overflow-y-auto">
                    {filteredRides.map(ride => (
                      <div key={ride.id} className="p-3 bg-gray-50 rounded-md">
                        <div className="flex justify-between">
                          <span className="font-medium">
                            {ride.service_type.charAt(0).toUpperCase() + ride.service_type.slice(1)}
                          </span>
                          <span className="text-xs text-gray-500">{formatTimeElapsed(ride.created_at)}</span>
                        </div>
                        <div className="flex items-center gap-1 text-sm mt-1">
                          <User size={14} />
                          <span>{ride.rider?.full_name || 'Unknown'}</span>
                        </div>
                        <div className="flex items-center gap-1 text-sm mt-1">
                          <MapPin size={14} />
                          <span className="text-xs truncate">{ride.pickup_location?.address || 'Unknown location'}</span>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </Card>
              
              <Card className="p-4 border border-gray-200">
                <h3 className="text-sm font-medium mb-2">Available Drivers</h3>
                {isLoading ? (
                  <div className="py-4 text-center text-gray-500">Loading...</div>
                ) : filteredDrivers.length === 0 ? (
                  <div className="py-4 text-center text-gray-500">No available drivers</div>
                ) : (
                  <div className="space-y-2 max-h-80 overflow-y-auto">
                    {filteredDrivers.map(driver => (
                      <div key={driver.id} className="p-3 bg-gray-50 rounded-md">
                        <div className="flex justify-between">
                          <span className="font-medium">{driver.full_name}</span>
                          <span className="text-xs bg-green-100 text-green-800 px-2 py-0.5 rounded-full">
                            {driver.service_type.charAt(0).toUpperCase() + driver.service_type.slice(1)}
                          </span>
                        </div>
                        <div className="mt-1 flex justify-between">
                          <div className="flex items-center gap-1 text-sm">
                            <Phone size={14} />
                            <span>{driver.phone}</span>
                          </div>
                          <div className="text-xs text-yellow-500">
                            ★ {driver.rating || 'N/A'}
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </Card>
            </div>
          </div>
        ) : dispatchMode === 'smart' ? (
          <div className="bg-white p-6 rounded-lg border border-gray-200">
            <div className="flex items-center justify-between mb-4">
              <div>
                <h2 className="text-lg font-medium">Smart Dispatch System</h2>
                <p className="text-sm text-gray-500">
                  Intelligent driver assignment with optimized routing and manual override options
                </p>
              </div>
              <Button 
                onClick={() => autoAssignDrivers(true)} 
                disabled={isAssigning || pendingRides.length === 0 || activeDrivers.length === 0}
                isLoading={isAssigning}
              >
                <Zap className="mr-2 h-4 w-4" />
                Smart Assign All Rides
              </Button>
            </div>
            
            <div className="mb-6">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <span className="text-sm font-medium">Auto-dispatch threshold:</span>
                  <div className="flex items-center gap-1">
                    <input
                      type="range"
                      min="1"
                      max="10"
                      value={dispatchThreshold}
                      onChange={(e) => {
                        const newValue = parseInt(e.target.value);
                        setDispatchThreshold(newValue);
                      }}
                      onMouseUp={(e) => {
                        const newValue = parseInt((e.target as HTMLInputElement).value);
                        saveDispatchThreshold(newValue);
                      }}
                      className="w-32"
                    />
                    <span className="text-sm text-gray-600">{dispatchThreshold} min</span>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <span className="text-sm font-medium">Priority factors:</span>
                  <select 
                    className="rounded-md border border-gray-300 p-2 text-sm"
                    value={priorityFactor}
                    onChange={(e) => savePriorityFactor(e.target.value)}
                  >
                    <option value="balanced">Balanced</option>
                    <option value="driver_rating">Driver Rating</option>
                    <option value="proximity">Proximity</option>
                    <option value="wait_time">Wait Time</option>
                  </select>
                </div>
              </div>
            </div>
            
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 mt-6">
              <Card className="p-4 border border-gray-200">
                <h3 className="text-sm font-medium mb-2">Pending Ride Requests</h3>
                {isLoading ? (
                  <div className="py-4 text-center text-gray-500">Loading...</div>
                ) : filteredRides.length === 0 ? (
                  <div className="py-4 text-center text-gray-500">No pending ride requests</div>
                ) : (
                  <div className="space-y-2 max-h-80 overflow-y-auto">
                    {filteredRides.map(ride => (
                      <div 
                        key={ride.id} 
                        className={`p-3 bg-gray-50 rounded-md cursor-pointer ${
                          selectedRide?.id === ride.id ? 'ring-2 ring-primary-500' : ''
                        }`}
                        onClick={() => setSelectedRide(ride)}
                      >
                        <div className="flex justify-between">
                          <span className="font-medium">
                            {ride.service_type.charAt(0).toUpperCase() + ride.service_type.slice(1)}
                          </span>
                          <span className="text-xs text-gray-500">{formatTimeElapsed(ride.created_at)}</span>
                        </div>
                        <div className="flex items-center gap-1 text-sm mt-1">
                          <User size={14} />
                          <span>{ride.rider?.full_name || 'Unknown'}</span>
                        </div>
                        <div className="flex items-center gap-1 text-sm mt-1">
                          <MapPin size={14} />
                          <span className="text-xs truncate">{ride.pickup_location?.address || 'Unknown location'}</span>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </Card>
              
              <Card className="p-4 border border-gray-200">
                <h3 className="text-sm font-medium mb-2">Recommended Drivers</h3>
                {isLoading ? (
                  <div className="py-4 text-center text-gray-500">Loading...</div>
                ) : filteredDrivers.length === 0 ? (
                  <div className="py-4 text-center text-gray-500">No available drivers</div>
                ) : (
                  <div className="space-y-2 max-h-80 overflow-y-auto">
                    {filteredDrivers.map(driver => (
                      <div 
                        key={driver.id} 
                        className={`p-3 bg-gray-50 rounded-md cursor-pointer ${
                          selectedDriver?.id === driver.id ? 'ring-2 ring-primary-500' : ''
                        }`}
                        onClick={() => setSelectedDriver(driver)}
                      >
                        <div className="flex justify-between">
                          <span className="font-medium">{driver.full_name}</span>
                          <span className="text-xs bg-green-100 text-green-800 px-2 py-0.5 rounded-full">
                            {driver.service_type.charAt(0).toUpperCase() + driver.service_type.slice(1)}
                          </span>
                        </div>
                        <div className="mt-1 flex justify-between">
                          <div className="flex items-center gap-1 text-sm">
                            <Phone size={14} />
                            <span>{driver.phone}</span>
                          </div>
                          <div className="text-xs text-yellow-500">
                            ★ {driver.rating || 'N/A'}
                          </div>
                        </div>
                        <div className="mt-1 text-xs text-gray-500">
                          {selectedRide && driver.current_location ? 
                            <span>Est. arrival: 5-8 mins</span> : 
                            <span>Select a ride to see ETA</span>
                          }
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </Card>
            </div>
            
            <div className="mt-6 flex justify-center">
              <Button
                size="lg"
                disabled={!selectedRide || !selectedDriver || isAssigning}
                isLoading={isAssigning}
                onClick={assignDriver}
              >
                Manually Assign Selected Driver
              </Button>
            </div>
          </div>
        ) : dispatchMode === 'hybrid' ? (
          <div className="bg-white p-6 rounded-lg border border-gray-200">
            <div className="flex items-center justify-between mb-4">
              <div>
                <h2 className="text-lg font-medium">Hybrid Dispatch System</h2>
                <p className="text-sm text-gray-500">
                  Context-aware dispatch with automatic mode switching based on rules
                </p>
              </div>
              <Button 
                onClick={() => autoAssignDrivers(true)} 
                disabled={isAssigning || pendingRides.length === 0 || activeDrivers.length === 0}
                isLoading={isAssigning}
              >
                <Zap className="mr-2 h-4 w-4" />
                Process Pending Rides
              </Button>
            </div>
            
            {dispatchConfig?.hybrid_rules && (
              <div className="bg-gray-50 p-4 rounded-md mb-6">
                <h3 className="text-sm font-medium mb-2">Active Hybrid Rules:</h3>
                <div className="space-y-2">
                  {dispatchConfig.hybrid_rules.conditions.map((condition: any, index: number) => (
                    <div key={index} className="text-sm p-2 bg-white rounded border border-gray-200">
                      {condition.fallback ? (
                        <div className="flex items-center justify-between">
                          <span>Default fallback:</span>
                          <span className="font-medium">{condition.mode} mode</span>
                        </div>
                      ) : (
                        <div className="space-y-1">
                          {condition.service_type && (
                            <div className="flex items-center justify-between">
                              <span>Service:</span>
                              <span className="font-medium">{condition.service_type}</span>
                            </div>
                          )}
                          {condition.time_range && (
                            <div className="flex items-center justify-between">
                              <span>Time:</span>
                              <span className="font-medium">{condition.time_range[0]} - {condition.time_range[1]}</span>
                            </div>
                          )}
                          <div className="flex items-center justify-between">
                            <span>Use:</span>
                            <span className="font-medium">{condition.mode} mode</span>
                          </div>
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            )}
            
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 mt-6">
              <Card className="p-4 border border-gray-200">
                <h3 className="text-sm font-medium mb-2">Pending Ride Requests</h3>
                {isLoading ? (
                  <div className="py-4 text-center text-gray-500">Loading...</div>
                ) : filteredRides.length === 0 ? (
                  <div className="py-4 text-center text-gray-500">No pending ride requests</div>
                ) : (
                  <div className="space-y-2 max-h-80 overflow-y-auto">
                    {filteredRides.map(ride => (
                      <div 
                        key={ride.id} 
                        className={`p-3 bg-gray-50 rounded-md cursor-pointer ${
                          selectedRide?.id === ride.id ? 'ring-2 ring-primary-500' : ''
                        }`}
                        onClick={() => setSelectedRide(ride)}
                      >
                        <div className="flex justify-between">
                          <span className="font-medium">
                            {ride.service_type.charAt(0).toUpperCase() + ride.service_type.slice(1)}
                          </span>
                          <span className="text-xs text-gray-500">{formatTimeElapsed(ride.created_at)}</span>
                        </div>
                        <div className="flex items-center gap-1 text-sm mt-1">
                          <User size={14} />
                          <span>{ride.rider?.full_name || 'Unknown'}</span>
                        </div>
                        <div className="flex items-center gap-1 text-sm mt-1">
                          <MapPin size={14} />
                          <span className="text-xs truncate">{ride.pickup_location?.address || 'Unknown location'}</span>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </Card>
              
              <Card className="p-4 border border-gray-200">
                <h3 className="text-sm font-medium mb-2">Recommended Drivers</h3>
                {isLoading ? (
                  <div className="py-4 text-center text-gray-500">Loading...</div>
                ) : filteredDrivers.length === 0 ? (
                  <div className="py-4 text-center text-gray-500">No available drivers</div>
                ) : (
                  <div className="space-y-2 max-h-80 overflow-y-auto">
                    {filteredDrivers.map(driver => (
                      <div 
                        key={driver.id} 
                        className={`p-3 bg-gray-50 rounded-md cursor-pointer ${
                          selectedDriver?.id === driver.id ? 'ring-2 ring-primary-500' : ''
                        }`}
                        onClick={() => setSelectedDriver(driver)}
                      >
                        <div className="flex justify-between">
                          <span className="font-medium">{driver.full_name}</span>
                          <span className="text-xs bg-green-100 text-green-800 px-2 py-0.5 rounded-full">
                            {driver.service_type.charAt(0).toUpperCase() + driver.service_type.slice(1)}
                          </span>
                        </div>
                        <div className="mt-1 flex justify-between">
                          <div className="flex items-center gap-1 text-sm">
                            <Phone size={14} />
                            <span>{driver.phone}</span>
                          </div>
                          <div className="text-xs text-yellow-500">
                            ★ {driver.rating || 'N/A'}
                          </div>
                        </div>
                        <div className="mt-1 text-xs text-gray-500">
                          {selectedRide && driver.current_location ? 
                            <span>Est. arrival: 5-8 mins</span> : 
                            <span>Select a ride to see ETA</span>
                          }
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </Card>
            </div>
            
            <div className="mt-6 flex justify-center">
              <Button
                size="lg"
                disabled={!selectedRide || !selectedDriver || isAssigning}
                isLoading={isAssigning}
                onClick={assignDriver}
              >
                Manually Assign Selected Driver
              </Button>
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div>
              <h2 className="text-lg font-medium mb-4">Pending Ride Requests</h2>
              {isLoading ? (
                <div className="py-4 text-center text-gray-500">Loading...</div>
              ) : filteredRides.length === 0 ? (
                <div className="bg-white p-6 rounded-lg border border-gray-200 text-center text-gray-500">
                  No pending ride requests
                </div>
              ) : (
                <div className="space-y-3">
                  {filteredRides.map(ride => (
                    <Card
                      key={ride.id}
                      className={`p-4 cursor-pointer ${
                        selectedRide?.id === ride.id ? 'ring-2 ring-primary-500' : ''
                      }`}
                      onClick={() => setSelectedRide(ride)}
                    >
                      <div className="flex justify-between items-start">
                        <div>
                          <div className="flex items-center gap-2">
                            <span className="font-medium">{ride.rider?.full_name || 'Unknown'}</span>
                            <span
                              className={`text-xs px-2 py-0.5 rounded-full ${
                                ride.service_type === 'cab'
                                  ? 'bg-blue-100 text-blue-800'
                                  : ride.service_type === 'bike'
                                  ? 'bg-green-100 text-green-800'
                                  : ride.service_type === 'auto'
                                  ? 'bg-yellow-100 text-yellow-800'
                                  : 'bg-purple-100 text-purple-800'
                              }`}
                            >
                              {ride.service_type.charAt(0).toUpperCase() + ride.service_type.slice(1)}
                            </span>
                          </div>
                          <div className="flex items-center gap-1 text-sm mt-1">
                            <Phone size={14} />
                            <span>{ride.rider?.phone || 'No phone'}</span>
                          </div>
                        </div>
                        <div className="flex items-center gap-1 text-sm">
                          <Clock size={14} />
                          <span>{formatTimeElapsed(ride.created_at)}</span>
                        </div>
                      </div>

                      <div className="mt-3 space-y-2">
                        <div className="flex items-start gap-2">
                          <div className="mt-1">
                            <div className="w-3 h-3 rounded-full bg-green-500"></div>
                          </div>
                          <div className="flex-1">
                            <div className="text-xs font-medium">Pickup</div>
                            <div className="text-sm">{ride.pickup_location?.address || 'Unknown location'}</div>
                          </div>
                        </div>
                        <div className="flex items-start gap-2">
                          <div className="mt-1">
                            <div className="w-3 h-3 rounded-full bg-red-500"></div>
                          </div>
                          <div className="flex-1">
                            <div className="text-xs font-medium">Dropoff</div>
                            <div className="text-sm">{ride.dropoff_location?.address || 'Unknown location'}</div>
                          </div>
                        </div>
                      </div>
                    </Card>
                  ))}
                </div>
              )}
            </div>
            
            <div>
              <h2 className="text-lg font-medium mb-4">Available Drivers</h2>
              {isLoading ? (
                <div className="py-4 text-center text-gray-500">Loading...</div>
              ) : filteredDrivers.length === 0 ? (
                <div className="bg-white p-6 rounded-lg border border-gray-200 text-center text-gray-500">
                  No available drivers
                </div>
              ) : (
                <div className="space-y-3">
                  {filteredDrivers.map(driver => (
                    <Card
                      key={driver.id}
                      className={`p-4 cursor-pointer ${
                        selectedDriver?.id === driver.id ? 'ring-2 ring-primary-500' : ''
                      }`}
                      onClick={() => setSelectedDriver(driver)}
                    >
                      <div className="flex justify-between items-start">
                        <div>
                          <div className="flex items-center gap-2">
                            <span className="font-medium">{driver.full_name}</span>
                            <span
                              className={`text-xs px-2 py-0.5 rounded-full ${
                                driver.service_type === 'cab'
                                  ? 'bg-blue-100 text-blue-800'
                                  : driver.service_type === 'bike'
                                  ? 'bg-green-100 text-green-800'
                                  : driver.service_type === 'auto'
                                  ? 'bg-yellow-100 text-yellow-800'
                                  : 'bg-purple-100 text-purple-800'
                              }`}
                            >
                              {driver.service_type.charAt(0).toUpperCase() + driver.service_type.slice(1)}
                            </span>
                          </div>
                          <div className="flex items-center gap-1 text-sm mt-1">
                            <Phone size={14} />
                            <span>{driver.phone}</span>
                          </div>
                        </div>
                        <div className="text-sm text-yellow-500">
                          ★ {driver.rating || 'N/A'}
                        </div>
                      </div>

                      <div className="mt-3 text-sm">
                        {driver.current_location ? (
                          <div className="flex items-center gap-1">
                            <MapPin size={14} />
                            <span>
                              {driver.current_location.latitude.toFixed(6)}, 
                              {driver.current_location.longitude.toFixed(6)}
                            </span>
                          </div>
                        ) : (
                          <div className="flex items-center gap-1 text-gray-500">
                            <AlertTriangle size={14} />
                            <span>No location data available</span>
                          </div>
                        )}
                      </div>
                    </Card>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}
        
        {
          (dispatchMode === 'manual') && (
            <div className="mt-6 flex justify-center">
              <Button
                size="lg"
                disabled={!selectedRide || !selectedDriver || isAssigning}
                isLoading={isAssigning}
                onClick={assignDriver}
              >
                Assign Driver to Ride
              </Button>
            </div>
          )
        }
      </div>
    </DashboardLayout>
  );
} 
