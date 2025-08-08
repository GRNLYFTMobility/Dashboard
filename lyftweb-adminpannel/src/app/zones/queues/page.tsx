'use client';

import React, { useState, useEffect } from 'react';
import { useRequireAuth } from '../../../hooks/useAuth';
import DashboardLayout from '../../../layouts/DashboardLayout';
import { Card, CardHeader, CardTitle, CardContent } from '../../../components/Card';
import { Button } from '../../../components/Button';
import { Input } from '../../../components/Input';
import { Clock, RefreshCw, Users, ThumbsUp, Search, AlignLeft, X, MapPin } from 'lucide-react';

// Types for queue drivers
interface QueueDriver {
  id: string;
  name: string;
  vehicleId: string;
  vehicleType: string;
  phoneNumber: string;
  joinedAt: string;
  estimatedPickup: string | null;
  position: number;
  status: 'waiting' | 'assigned' | 'left';
}

// Types for queue zones
interface QueueZone {
  id: string;
  name: string;
  location: string;
  description: string;
  isActive: boolean;
  currentDrivers: number;
  maxDrivers: number;
  avgWaitTime: number; // in minutes
  drivers: QueueDriver[];
}

// Mock data for queue zones
const MOCK_QUEUE_ZONES: QueueZone[] = [
  {
    id: 'queue-001',
    name: 'Airport Terminal 1 Queue',
    location: 'Indira Gandhi International Airport, Delhi',
    description: 'Main queue for Terminal 1 arrivals',
    isActive: true,
    currentDrivers: 32,
    maxDrivers: 50,
    avgWaitTime: 25,
    drivers: [
      {
        id: 'driver-101',
        name: 'Rajesh Kumar',
        vehicleId: 'DL-01-AB-1234',
        vehicleType: 'Sedan',
        phoneNumber: '+91 98765 43210',
        joinedAt: '2023-06-15T08:30:00',
        estimatedPickup: '2023-06-15T09:15:00',
        position: 1,
        status: 'waiting'
      },
      {
        id: 'driver-102',
        name: 'Sunil Verma',
        vehicleId: 'DL-02-CD-5678',
        vehicleType: 'SUV',
        phoneNumber: '+91 87654 32109',
        joinedAt: '2023-06-15T08:35:00',
        estimatedPickup: '2023-06-15T09:20:00',
        position: 2,
        status: 'waiting'
      },
      {
        id: 'driver-103',
        name: 'Priya Singh',
        vehicleId: 'DL-03-EF-9012',
        vehicleType: 'Sedan',
        phoneNumber: '+91 76543 21098',
        joinedAt: '2023-06-15T08:40:00',
        estimatedPickup: '2023-06-15T09:25:00',
        position: 3,
        status: 'waiting'
      },
      {
        id: 'driver-104',
        name: 'Amit Sharma',
        vehicleId: 'DL-04-GH-3456',
        vehicleType: 'Hatchback',
        phoneNumber: '+91 65432 10987',
        joinedAt: '2023-06-15T08:45:00',
        estimatedPickup: '2023-06-15T09:30:00',
        position: 4,
        status: 'waiting'
      },
      {
        id: 'driver-105',
        name: 'Neha Gupta',
        vehicleId: 'DL-05-IJ-7890',
        vehicleType: 'Sedan',
        phoneNumber: '+91 54321 09876',
        joinedAt: '2023-06-15T08:50:00',
        estimatedPickup: '2023-06-15T09:35:00',
        position: 5,
        status: 'waiting'
      }
    ]
  },
  {
    id: 'queue-002',
    name: 'Railway Station Queue',
    location: 'New Delhi Railway Station',
    description: 'Main exit pickup point for railway passengers',
    isActive: true,
    currentDrivers: 18,
    maxDrivers: 30,
    avgWaitTime: 15,
    drivers: [
      {
        id: 'driver-201',
        name: 'Ankit Patel',
        vehicleId: 'DL-06-KL-2345',
        vehicleType: 'Sedan',
        phoneNumber: '+91 43210 98765',
        joinedAt: '2023-06-15T09:00:00',
        estimatedPickup: '2023-06-15T09:20:00',
        position: 1,
        status: 'waiting'
      },
      {
        id: 'driver-202',
        name: 'Deepak Yadav',
        vehicleId: 'DL-07-MN-6789',
        vehicleType: 'Hatchback',
        phoneNumber: '+91 32109 87654',
        joinedAt: '2023-06-15T09:05:00',
        estimatedPickup: '2023-06-15T09:25:00',
        position: 2,
        status: 'waiting'
      },
      {
        id: 'driver-203',
        name: 'Kavita Sharma',
        vehicleId: 'DL-08-OP-0123',
        vehicleType: 'Sedan',
        phoneNumber: '+91 21098 76543',
        joinedAt: '2023-06-15T09:10:00',
        estimatedPickup: '2023-06-15T09:30:00',
        position: 3,
        status: 'assigned'
      }
    ]
  },
  {
    id: 'queue-003',
    name: 'Shopping Mall Queue',
    location: 'DLF Mall of India, Noida',
    description: 'Main exit queue for mall visitors',
    isActive: true,
    currentDrivers: 12,
    maxDrivers: 25,
    avgWaitTime: 10,
    drivers: [
      {
        id: 'driver-301',
        name: 'Mohan Lal',
        vehicleId: 'DL-09-QR-4567',
        vehicleType: 'SUV',
        phoneNumber: '+91 10987 65432',
        joinedAt: '2023-06-15T10:00:00',
        estimatedPickup: '2023-06-15T10:15:00',
        position: 1,
        status: 'waiting'
      },
      {
        id: 'driver-302',
        name: 'Riya Kapoor',
        vehicleId: 'DL-10-ST-8901',
        vehicleType: 'Sedan',
        phoneNumber: '+91 09876 54321',
        joinedAt: '2023-06-15T10:05:00',
        estimatedPickup: '2023-06-15T10:20:00',
        position: 2,
        status: 'waiting'
      }
    ]
  }
];

// Format time helper
const formatTime = (dateString: string) => {
  return new Date(dateString).toLocaleTimeString('en-IN', {
    hour: '2-digit',
    minute: '2-digit',
    hour12: true
  });
};

// Calculate wait time helper
const calculateWaitTime = (joinedAt: string, estimatedPickup: string | null) => {
  if (!estimatedPickup) return 'Unknown';
  
  const joinTime = new Date(joinedAt).getTime();
  const pickupTime = new Date(estimatedPickup).getTime();
  const waitMinutes = Math.floor((pickupTime - joinTime) / (1000 * 60));
  
  return `${waitMinutes} min`;
};

export default function QueueMonitoringPage() {
  const auth = useRequireAuth();
  const [queueZones, setQueueZones] = useState<QueueZone[]>(MOCK_QUEUE_ZONES);
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedZone, setSelectedZone] = useState<QueueZone | null>(null);
  const [autoRefresh, setAutoRefresh] = useState(false);
  const [refreshInterval, setRefreshInterval] = useState<NodeJS.Timeout | null>(null);

  // Set up auto-refresh
  useEffect(() => {
    if (autoRefresh) {
      const interval = setInterval(() => {
        // In a real app, this would fetch fresh data from the API
        
      }, 30000); // refresh every 30 seconds
      
      setRefreshInterval(interval);
    } else if (refreshInterval) {
      clearInterval(refreshInterval);
      setRefreshInterval(null);
    }
    
    return () => {
      if (refreshInterval) clearInterval(refreshInterval);
    };
  }, [autoRefresh]);

  if (auth.isLoading) {
    return <div>Loading...</div>;
  }

  // Filter queue zones based on search
  const filteredZones = queueZones.filter(zone => {
    return !searchTerm || 
      zone.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      zone.location.toLowerCase().includes(searchTerm.toLowerCase()) ||
      zone.description.toLowerCase().includes(searchTerm.toLowerCase());
  });

  // Select specific zone for detailed view
  const handleSelectZone = (zone: QueueZone) => {
    setSelectedZone(zone);
  };

  // Assign a driver to a ride (remove from queue)
  const handleAssignDriver = (zoneId: string, driverId: string) => {
    const updatedZones = queueZones.map(zone => {
      if (zone.id === zoneId) {
        const updatedDrivers = zone.drivers.map(driver => {
          if (driver.id === driverId) {
            return { ...driver, status: 'assigned' as 'assigned' };
          }
          return driver;
        });
        
        return {
          ...zone,
          drivers: updatedDrivers,
          currentDrivers: zone.currentDrivers - 1
        };
      }
      return zone;
    });
    
    setQueueZones(updatedZones);
    
    // Update the selected zone if it's the one being modified
    if (selectedZone && selectedZone.id === zoneId) {
      const updatedZone = updatedZones.find(z => z.id === zoneId);
      if (updatedZone) setSelectedZone(updatedZone);
    }
  };

  // Remove a driver from the queue
  const handleRemoveDriver = (zoneId: string, driverId: string) => {
    const updatedZones = queueZones.map(zone => {
      if (zone.id === zoneId) {
        const updatedDrivers = zone.drivers.map(driver => {
          if (driver.id === driverId) {
            return { ...driver, status: 'left' as 'left' };
          }
          return driver;
        });
        
        return {
          ...zone,
          drivers: updatedDrivers,
          currentDrivers: zone.currentDrivers - 1
        };
      }
      return zone;
    });
    
    setQueueZones(updatedZones);
    
    // Update the selected zone if it's the one being modified
    if (selectedZone && selectedZone.id === zoneId) {
      const updatedZone = updatedZones.find(z => z.id === zoneId);
      if (updatedZone) setSelectedZone(updatedZone);
    }
  };

  // Manual refresh of queue data
  const handleRefresh = () => {
    // In a real app, this would fetch fresh data from the API
    alert('Queue data refreshed!');
  };

  return (
    <DashboardLayout>
      <div className="space-y-6">
        <div className="flex justify-between items-center">
          <div>
            <h1 className="text-2xl font-bold">Queue Monitoring</h1>
            <p className="text-gray-500">Monitor driver queues and manage automated dispatch</p>
          </div>
          <div className="flex items-center gap-3">
            <div className="flex items-center">
              <input
                type="checkbox"
                id="autoRefresh"
                checked={autoRefresh}
                onChange={() => setAutoRefresh(!autoRefresh)}
                className="mr-2 h-4 w-4"
              />
              <label htmlFor="autoRefresh" className="text-sm">Auto-refresh</label>
            </div>
            <Button variant="outline" onClick={handleRefresh}>
              <RefreshCw className="h-4 w-4 mr-2" />
              Refresh
            </Button>
          </div>
        </div>

        {/* Stats Cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          <Card className="p-4">
            <div className="flex items-center gap-4">
              <div className="bg-blue-100 p-3 rounded-md">
                <MapPin className="h-6 w-6 text-blue-600" />
              </div>
              <div>
                <p className="text-sm text-gray-500">Total Queues</p>
                <p className="text-xl font-semibold">{queueZones.length}</p>
              </div>
            </div>
          </Card>
          
          <Card className="p-4">
            <div className="flex items-center gap-4">
              <div className="bg-green-100 p-3 rounded-md">
                <Users className="h-6 w-6 text-green-600" />
              </div>
              <div>
                <p className="text-sm text-gray-500">Active Drivers</p>
                <p className="text-xl font-semibold">
                  {queueZones.reduce((sum, zone) => sum + zone.currentDrivers, 0)}
                </p>
              </div>
            </div>
          </Card>
          
          <Card className="p-4">
            <div className="flex items-center gap-4">
              <div className="bg-purple-100 p-3 rounded-md">
                <Clock className="h-6 w-6 text-purple-600" />
              </div>
              <div>
                <p className="text-sm text-gray-500">Avg Wait Time</p>
                <p className="text-xl font-semibold">
                  {Math.round(queueZones.reduce((sum, zone) => sum + zone.avgWaitTime, 0) / queueZones.length)} min
                </p>
              </div>
            </div>
          </Card>
          
          <Card className="p-4">
            <div className="flex items-center gap-4">
              <div className="bg-yellow-100 p-3 rounded-md">
                <ThumbsUp className="h-6 w-6 text-yellow-600" />
              </div>
              <div>
                <p className="text-sm text-gray-500">Utilization</p>
                <p className="text-xl font-semibold">
                  {Math.round(
                    (queueZones.reduce((sum, zone) => sum + zone.currentDrivers, 0) /
                    queueZones.reduce((sum, zone) => sum + zone.maxDrivers, 0)) * 100
                  )}%
                </p>
              </div>
            </div>
          </Card>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Queue Zones List */}
          <div className="lg:col-span-1">
            <Card>
              <CardHeader className="pb-3">
                <CardTitle>Queue Zones</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="mb-4">
                  <div className="relative">
                    <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400" size={16} />
                    <Input 
                      placeholder="Search queues..." 
                      className="pl-10"
                      value={searchTerm}
                      onChange={(e) => setSearchTerm(e.target.value)}
                    />
                    {searchTerm && (
                      <button 
                        className="absolute right-3 top-1/2 transform -translate-y-1/2 text-gray-400 hover:text-gray-600"
                        onClick={() => setSearchTerm('')}
                      >
                        <X size={16} />
                      </button>
                    )}
                  </div>
                </div>

                <div className="space-y-2">
                  {filteredZones.length === 0 ? (
                    <div className="text-center py-4">
                      <p className="text-gray-500">No queue zones found</p>
                    </div>
                  ) : (
                    filteredZones.map(zone => (
                      <div 
                        key={zone.id}
                        onClick={() => handleSelectZone(zone)}
                        className={`p-3 rounded-lg border cursor-pointer transition-colors ${
                          selectedZone?.id === zone.id 
                            ? 'bg-blue-50 border-blue-200' 
                            : 'bg-white border-gray-200 hover:bg-gray-50'
                        }`}
                      >
                        <div className="flex justify-between items-start">
                          <div>
                            <h3 className="font-medium">{zone.name}</h3>
                            <p className="text-sm text-gray-500">{zone.location}</p>
                          </div>
                          <div className="flex items-center gap-1">
                            <Users size={14} className="text-gray-500" />
                            <span className="text-sm font-medium">
                              {zone.currentDrivers}/{zone.maxDrivers}
                            </span>
                          </div>
                        </div>
                        <div className="flex justify-between items-center mt-2">
                          <div className="flex items-center gap-1">
                            <Clock size={14} className="text-gray-500" />
                            <span className="text-sm">{zone.avgWaitTime} min wait</span>
                          </div>
                          <div>
                            <span className={`px-2 py-1 text-xs rounded-full ${
                              zone.currentDrivers < zone.maxDrivers * 0.5
                                ? 'bg-green-100 text-green-800'
                                : zone.currentDrivers < zone.maxDrivers * 0.8
                                ? 'bg-yellow-100 text-yellow-800'
                                : 'bg-red-100 text-red-800'
                            }`}>
                              {zone.currentDrivers < zone.maxDrivers * 0.5
                                ? 'Low'
                                : zone.currentDrivers < zone.maxDrivers * 0.8
                                ? 'Moderate'
                                : 'High'}
                            </span>
                          </div>
                        </div>
                      </div>
                    ))
                  )}
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Queue Details */}
          <div className="lg:col-span-2">
            <Card>
              <CardHeader className="pb-3">
                <CardTitle>
                  {selectedZone ? `${selectedZone.name} Queue` : 'Queue Details'}
                </CardTitle>
              </CardHeader>
              <CardContent>
                {!selectedZone ? (
                  <div className="text-center py-12">
                    <AlignLeft className="mx-auto h-12 w-12 text-gray-300 mb-3" />
                    <h3 className="text-lg font-medium text-gray-500">Select a Queue</h3>
                    <p className="text-gray-400">Choose a queue zone from the left to view details</p>
                  </div>
                ) : (
                  <div>
                    <div className="flex flex-col md:flex-row justify-between gap-4 mb-4">
                      <div>
                        <h3 className="text-lg font-medium">{selectedZone.name}</h3>
                        <p className="text-gray-500">{selectedZone.description}</p>
                        <p className="text-gray-500 text-sm mt-1">{selectedZone.location}</p>
                      </div>
                      <div className="flex flex-wrap gap-2">
                        <div className="bg-blue-50 px-3 py-2 rounded-md text-center">
                          <p className="text-xs text-gray-500">Current</p>
                          <p className="font-medium">{selectedZone.currentDrivers} drivers</p>
                        </div>
                        <div className="bg-green-50 px-3 py-2 rounded-md text-center">
                          <p className="text-xs text-gray-500">Max Capacity</p>
                          <p className="font-medium">{selectedZone.maxDrivers} drivers</p>
                        </div>
                        <div className="bg-purple-50 px-3 py-2 rounded-md text-center">
                          <p className="text-xs text-gray-500">Avg Wait</p>
                          <p className="font-medium">{selectedZone.avgWaitTime} min</p>
                        </div>
                      </div>
                    </div>

                    {/* Driver Queue Table */}
                    <div className="border rounded-lg overflow-hidden mt-6">
                      <table className="min-w-full divide-y divide-gray-200">
                        <thead className="bg-gray-50">
                          <tr>
                            <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Position</th>
                            <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Driver</th>
                            <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Vehicle</th>
                            <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Joined At</th>
                            <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Est. Pickup</th>
                            <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Wait Time</th>
                            <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Status</th>
                            <th className="px-4 py-3 text-right text-xs font-medium text-gray-500 uppercase">Actions</th>
                          </tr>
                        </thead>
                        <tbody className="bg-white divide-y divide-gray-200">
                          {selectedZone.drivers
                            .filter(d => d.status !== 'left')
                            .sort((a, b) => a.position - b.position)
                            .map(driver => (
                              <tr key={driver.id} className={driver.status === 'assigned' ? 'bg-green-50' : ''}>
                                <td className="px-4 py-3 whitespace-nowrap">
                                  <div className="text-sm font-medium text-gray-900">{driver.position}</div>
                                </td>
                                <td className="px-4 py-3 whitespace-nowrap">
                                  <div className="text-sm font-medium text-gray-900">{driver.name}</div>
                                  <div className="text-xs text-gray-500">{driver.phoneNumber}</div>
                                </td>
                                <td className="px-4 py-3 whitespace-nowrap">
                                  <div className="text-sm text-gray-900">{driver.vehicleType}</div>
                                  <div className="text-xs text-gray-500">{driver.vehicleId}</div>
                                </td>
                                <td className="px-4 py-3 whitespace-nowrap">
                                  <div className="text-sm text-gray-900">{formatTime(driver.joinedAt)}</div>
                                </td>
                                <td className="px-4 py-3 whitespace-nowrap">
                                  <div className="text-sm text-gray-900">
                                    {driver.estimatedPickup ? formatTime(driver.estimatedPickup) : '-'}
                                  </div>
                                </td>
                                <td className="px-4 py-3 whitespace-nowrap">
                                  <div className="text-sm text-gray-900">
                                    {calculateWaitTime(driver.joinedAt, driver.estimatedPickup)}
                                  </div>
                                </td>
                                <td className="px-4 py-3 whitespace-nowrap">
                                  <span className={`px-2 py-1 text-xs rounded-full ${
                                    driver.status === 'waiting'
                                      ? 'bg-yellow-100 text-yellow-800'
                                      : 'bg-green-100 text-green-800'
                                  }`}>
                                    {driver.status === 'waiting' ? 'Waiting' : 'Assigned'}
                                  </span>
                                </td>
                                <td className="px-4 py-3 whitespace-nowrap text-right">
                                  <div className="flex justify-end space-x-2">
                                    {driver.status === 'waiting' && (
                                      <>
                                        <Button 
                                          variant="outline" 
                                          size="sm"
                                          onClick={() => handleAssignDriver(selectedZone.id, driver.id)}
                                        >
                                          Assign
                                        </Button>
                                        <Button 
                                          variant="ghost" 
                                          size="sm"
                                          onClick={() => handleRemoveDriver(selectedZone.id, driver.id)}
                                          className="text-red-500 hover:text-red-700"
                                        >
                                          Remove
                                        </Button>
                                      </>
                                    )}
                                    {driver.status === 'assigned' && (
                                      <span className="text-xs text-green-600">Driver Assigned</span>
                                    )}
                                  </div>
                                </td>
                              </tr>
                            ))}
                          {selectedZone.drivers.filter(d => d.status !== 'left').length === 0 && (
                            <tr>
                              <td colSpan={8} className="px-4 py-6 text-center text-gray-500">
                                No drivers in this queue
                              </td>
                            </tr>
                          )}
                        </tbody>
                      </table>
                    </div>
                  </div>
                )}
              </CardContent>
            </Card>
          </div>
        </div>
      </div>
    </DashboardLayout>
  );
} 
