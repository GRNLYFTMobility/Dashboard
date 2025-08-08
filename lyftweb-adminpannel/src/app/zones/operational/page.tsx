'use client';

import React, { useState, useEffect } from 'react';
import { useAuth } from '../../../hooks/useAuth';
import DashboardLayout from '../../../layouts/DashboardLayout';
import { Card, CardHeader, CardTitle, CardContent } from '../../../components/Card';
import { Button } from '../../../components/Button';
import { Input } from '../../../components/Input';
import dynamic from 'next/dynamic';
import { Plus, Edit, Trash2, MapPin, Settings, Clock, Activity, MapIcon, Trash } from 'lucide-react';
import { ServiceType, SERVICES } from '../../../constants';
import CitySelector from '../../../components/CitySelector';
import { getAllZones } from '../../../services/zoneService';
import { getAllPricingRegions } from '../../../services/pricingService';
import { getAllCities } from '../../../services/cityService';

// Define UI components locally
const Switch = ({ checked, onCheckedChange }: { checked: boolean, onCheckedChange: (checked: boolean) => void }) => (
  <div className="relative inline-block w-10 h-5 transition-colors rounded-full cursor-pointer">
    <input 
      type="checkbox"
      className="sr-only"
      checked={checked}
      onChange={(e) => onCheckedChange(e.target.checked)}
    />
    <div 
      className={`block w-10 h-5 rounded-full ${checked ? 'bg-blue-600' : 'bg-gray-300'}`}
    />
    <div 
      className={`absolute left-0.5 top-0.5 bg-white w-4 h-4 rounded-full transition-transform ${
        checked ? 'transform translate-x-5' : ''
      }`}
    />
  </div>
);

const TabsContext = React.createContext<{
  value: string;
  setValue: (value: string) => void;
}>({
  value: 'basic',
  setValue: () => {}
});

const Tabs = ({ defaultValue, children }: { defaultValue: string, children: React.ReactNode }) => {
  const [value, setValue] = React.useState(defaultValue);
  return (
    <TabsContext.Provider value={{ value, setValue }}>
      <div>{children}</div>
    </TabsContext.Provider>
  );
};

const TabsList = ({ className, children }: { className?: string, children: React.ReactNode }) => (
  <div className={`flex space-x-2 mb-4 ${className || ''}`}>
    {children}
  </div>
);

const TabsTrigger = ({ value, children }: { value: string, children: React.ReactNode }) => {
  const { value: selectedValue, setValue } = React.useContext(TabsContext);
  return (
    <button
      className={`px-3 py-2 text-sm font-medium rounded-md ${
        selectedValue === value ? 'bg-blue-100 text-blue-700' : 'text-gray-600'
      }`}
      onClick={() => setValue(value)}
    >
      {children}
    </button>
  );
};

const TabsContent = ({ value, children }: { value: string, children: React.ReactNode }) => {
  const { value: selectedValue } = React.useContext(TabsContext);
  return selectedValue === value ? <div>{children}</div> : null;
};

const Badge = ({ children, variant = 'default' }: { children: React.ReactNode, variant?: 'default' | 'outline' }) => (
  <span className={`px-2 py-1 text-xs rounded-full ${
    variant === 'outline' ? 'border border-gray-300 text-gray-700' : 'bg-blue-100 text-blue-800'
  }`}>
    {children}
  </span>
);

// Import ZoneMap component with dynamic loading to avoid SSR issues
const ZoneMap = dynamic(() => import('../../../components/ZoneMap'), {
  ssr: false,
  loading: () => <div className="h-80 bg-gray-100 rounded-md flex items-center justify-center">Loading map...</div>
});

// Types for operational zones
interface OperationalZone {
  id: string;
  name: string;
  description: string;
  type: 'service' | 'queue' | 'geofenced' | 'restricted';
  isActive: boolean;
  boundaries: any; // In a real app, this would be GeoJSON data
  maxDrivers?: number | null;
  avgWaitTime?: number | null;
  serviceTypesAvailability: {
    [key in ServiceType]?: boolean; // Make properties optional with '?'
  };
  timeRestrictions: Array<{
    id: string;
    daysOfWeek: number[];
    startTime: string;
    endTime: string;
    serviceTypes: ServiceType[];
    message?: string;
  }>;
  createdAt: string;
  updatedAt: string;
  regionId: string;
  regionName: string;
}

// Mock data for operational zones
const MOCK_ZONES: OperationalZone[] = [
  {
    id: 'zone-001',
    name: 'Airport Queue Zone',
    description: 'Dedicated driver waiting area for Delhi International Airport',
    type: 'queue',
    isActive: true,
    boundaries: { coordinates: [] },
    maxDrivers: 50,
    avgWaitTime: 25,
    serviceTypesAvailability: {
      [ServiceType.CAB]: true,
      [ServiceType.BIKE]: false,
      [ServiceType.AUTO]: true,
      [ServiceType.TOTO]: false
    },
    timeRestrictions: [
      {
        id: 'tr-001',
        daysOfWeek: [1, 2, 3, 4, 5], // Monday to Friday
        startTime: '23:00',
        endTime: '05:00',
        serviceTypes: [ServiceType.CAB, ServiceType.AUTO],
        message: 'No cab or auto service available after 11 PM until 5 AM'
      }
    ],
    createdAt: '2023-03-10T08:30:00',
    updatedAt: '2023-05-15T14:20:00',
    regionId: 'region-001',
    regionName: 'Delhi Region'
  },
  {
    id: 'zone-002',
    name: 'Central Business District',
    description: 'Primary service area with high demand in city center',
    type: 'service',
    isActive: true,
    boundaries: { coordinates: [] },
    serviceTypesAvailability: {
      [ServiceType.CAB]: true,
      [ServiceType.BIKE]: true,
      [ServiceType.AUTO]: true,
      [ServiceType.TOTO]: true
    },
    timeRestrictions: [],
    createdAt: '2023-02-05T10:15:00',
    updatedAt: '2023-04-20T09:45:00',
    regionId: 'region-002',
    regionName: 'Delhi Region'
  },
  {
    id: 'zone-003',
    name: 'Railway Station FIFO Queue',
    description: 'First-in-first-out queue system for railway pickup',
    type: 'queue',
    isActive: true,
    boundaries: { coordinates: [] },
    maxDrivers: 30,
    avgWaitTime: 15,
    serviceTypesAvailability: {
      [ServiceType.CAB]: true,
      [ServiceType.BIKE]: false,
      [ServiceType.AUTO]: true,
      [ServiceType.TOTO]: false
    },
    timeRestrictions: [],
    createdAt: '2023-03-22T12:45:00',
    updatedAt: '2023-05-10T16:30:00',
    regionId: 'region-003',
    regionName: 'Delhi Region'
  },
  {
    id: 'zone-004',
    name: 'Restricted Construction Area',
    description: 'Temporarily restricted zone due to major construction',
    type: 'restricted',
    isActive: true,
    boundaries: { coordinates: [] },
    serviceTypesAvailability: {
      [ServiceType.CAB]: false,
      [ServiceType.BIKE]: false,
      [ServiceType.AUTO]: false,
      [ServiceType.TOTO]: false
    },
    timeRestrictions: [],
    createdAt: '2023-04-12T09:20:00',
    updatedAt: '2023-04-12T09:20:00',
    regionId: 'region-004',
    regionName: 'Delhi Region'
  },
  {
    id: 'zone-005',
    name: 'Stadium Event Geofence',
    description: 'Geofenced pickup/dropoff points activated during events',
    type: 'geofenced',
    isActive: false,
    boundaries: { coordinates: [] },
    serviceTypesAvailability: {
      [ServiceType.CAB]: true,
      [ServiceType.BIKE]: true,
      [ServiceType.AUTO]: true,
      [ServiceType.TOTO]: false
    },
    timeRestrictions: [],
    createdAt: '2023-01-15T11:30:00',
    updatedAt: '2023-04-30T08:45:00',
    regionId: 'region-005',
    regionName: 'Delhi Region'
  }
];

// Helper function to get badge color based on zone type
const getZoneTypeBadge = (type: OperationalZone['type']) => {
  switch (type) {
    case 'service':
      return 'bg-green-100 text-green-800';
    case 'queue':
      return 'bg-blue-100 text-blue-800';
    case 'geofenced':
      return 'bg-purple-100 text-purple-800';
    case 'restricted':
      return 'bg-red-100 text-red-800';
    default:
      return 'bg-gray-100 text-gray-800';
  }
};

// Helper function to get icon based on zone type
const getZoneTypeIcon = (type: OperationalZone['type']) => {
  switch (type) {
    case 'service':
      return <MapPin className="h-5 w-5" />;
    case 'queue':
      return <Clock className="h-5 w-5" />;
    case 'geofenced':
      return <MapIcon className="h-5 w-5" />;
    case 'restricted':
      return <Trash2 className="h-5 w-5" />;
    default:
      return <MapPin className="h-5 w-5" />;
  }
};

// Format date helper
const formatDate = (dateString: string) => {
  return new Date(dateString).toLocaleDateString('en-IN', {
    year: 'numeric',
    month: 'short',
    day: 'numeric'
  });
};

export default function OperationalZonesPage() {
  const auth = useAuth();
  const [zones, setZones] = useState<OperationalZone[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [typeFilter, setTypeFilter] = useState<string>('all');
  const [showAddModal, setShowAddModal] = useState(false);
  const [selectedZone, setSelectedZone] = useState<OperationalZone | null>(null);
  const [selectedCityId, setSelectedCityId] = useState<string | null>(null);
  const [regions, setRegions] = useState<any[]>([]);
  const [cities, setCities] = useState<any[]>([]);
  const [newZone, setNewZone] = useState<Partial<OperationalZone>>({
    name: '',
    description: '',
    type: 'service',
    isActive: true,
    boundaries: null,
    serviceTypesAvailability: {
      [ServiceType.CAB]: true,
      [ServiceType.BIKE]: true,
      [ServiceType.AUTO]: true,
      [ServiceType.TOTO]: true
    },
    timeRestrictions: []
  });
  const [newTimeRestriction, setNewTimeRestriction] = useState({
    daysOfWeek: [0, 1, 2, 3, 4, 5, 6], // All days
    startTime: '22:00',
    endTime: '06:00',
    serviceTypes: [ServiceType.CAB, ServiceType.BIKE, ServiceType.AUTO, ServiceType.TOTO],
    message: 'No service available during this time'
  });

  useEffect(() => {
    loadData();
  }, [selectedCityId]);

  const loadData = async () => {
    setLoading(true);
    try {
      // Load cities
      const citiesData = await getAllCities({ is_active: true });
      setCities(citiesData);

      // Load regions filtered by city if city is selected
      const regionsData = await getAllPricingRegions(selectedCityId || undefined);
      setRegions(regionsData);

      // Load zones with city filter
      const zonesData = await getAllZones({ 
        city_id: selectedCityId || undefined,
        is_active: true 
      });

      // Transform API data to match our component's expected format
      const formattedZones = zonesData.map(zone => ({
        id: zone.id,
        name: zone.name,
        description: zone.description || '',
        type: determineZoneType(zone),
        isActive: zone.is_active,
        boundaries: zone.polygon_coordinates,
        maxDrivers: zone.dispatch_restrictions?.max_drivers || null,
        avgWaitTime: zone.dispatch_restrictions?.avg_wait_time || null,
        serviceTypesAvailability: zone.service_types_availability || {
          [ServiceType.CAB]: true,
          [ServiceType.BIKE]: true,
          [ServiceType.AUTO]: true,
          [ServiceType.TOTO]: true
        },
        timeRestrictions: (zone.time_restrictions || []).map((restriction: any, index: number) => ({
          id: `tr-${zone.id}-${index}`,
          daysOfWeek: restriction.days_of_week || [],
          startTime: restriction.start_time || '',
          endTime: restriction.end_time || '',
          serviceTypes: restriction.service_types || [],
          message: restriction.message || ''
        })),
        createdAt: zone.created_at,
        updatedAt: zone.updated_at,
        regionId: zone.region_id,
        regionName: zone.pricing_regions?.name || 'Unknown Region'
      }));

      setZones(formattedZones);
    } catch (error) {
        if (process.env.NODE_ENV !== "production") {
          console.error('Error loading zone data:', error);
        }
      // Fallback to mock data in case of error
      setZones(MOCK_ZONES);
    } finally {
      setLoading(false);
    }
  };

  // Helper function to determine zone type from API data
  const determineZoneType = (zone: any): 'service' | 'queue' | 'geofenced' | 'restricted' => {
    if (!zone.service_availability) return 'restricted';
    if (zone.dispatch_restrictions?.queue_dispatch) return 'queue';
    if (zone.dispatch_restrictions?.geofenced_pickup) return 'geofenced';
    return 'service';
  };

  if (auth.isLoading || loading) {
    return <div className="p-8 text-center">Loading...</div>;
  }

  // Filter zones based on search term and type filter
  const filteredZones = zones.filter(zone => {
    const matchesSearch = !searchTerm || 
      zone.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      zone.description.toLowerCase().includes(searchTerm.toLowerCase());
    
    const matchesType = typeFilter === 'all' || zone.type === typeFilter;
    
    return matchesSearch && matchesType;
  });

  // Handler for boundary changes from the map component
  const handleBoundaryChange = (boundaries: any) => {
    if (selectedZone) {
      setSelectedZone({ ...selectedZone, boundaries });
    } else {
      setNewZone({ ...newZone, boundaries });
    }
  };

  // Handle saving a new zone or updating an existing one
  const handleSaveZone = () => {
    if (selectedZone) {
      // Update existing zone
      const updatedZones = zones.map(zone => 
        zone.id === selectedZone.id ? { ...selectedZone, updatedAt: new Date().toISOString() } : zone
      );
      setZones(updatedZones);
      setSelectedZone(null);
    } else if (newZone.name && newZone.type) {
      // Create new zone
      const newZoneObject: OperationalZone = {
        id: `zone-${Math.floor(Math.random() * 1000)}`,
        name: newZone.name || '',
        description: newZone.description || '',
        type: newZone.type as 'service' | 'queue' | 'geofenced' | 'restricted',
        isActive: newZone.isActive || false,
        boundaries: newZone.boundaries || { coordinates: [] },
        maxDrivers: newZone.type === 'queue' ? 30 : null,
        avgWaitTime: newZone.type === 'queue' ? 0 : null,
        serviceTypesAvailability: newZone.serviceTypesAvailability || {
          [ServiceType.CAB]: true,
          [ServiceType.BIKE]: true,
          [ServiceType.AUTO]: true,
          [ServiceType.TOTO]: true
        },
        timeRestrictions: newZone.timeRestrictions || [],
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
        regionId: 'region-001',
        regionName: 'Delhi Region'
      };
      setZones([...zones, newZoneObject]);
      setNewZone({
        name: '',
        description: '',
        type: 'service',
        isActive: true,
        boundaries: null,
        serviceTypesAvailability: {
          [ServiceType.CAB]: true,
          [ServiceType.BIKE]: true,
          [ServiceType.AUTO]: true,
          [ServiceType.TOTO]: true
        },
        timeRestrictions: []
      });
    }
    setShowAddModal(false);
  };

  // Add a function to handle service type toggle
  const handleServiceTypeToggle = (serviceType: ServiceType, isChecked: boolean): void => {
    if (selectedZone) {
      setSelectedZone({
        ...selectedZone,
        serviceTypesAvailability: {
          ...selectedZone.serviceTypesAvailability,
          [serviceType]: isChecked
        }
      });
    } else {
      setNewZone({
        ...newZone,
        serviceTypesAvailability: {
          ...(newZone.serviceTypesAvailability || {
            [ServiceType.CAB]: true,
            [ServiceType.BIKE]: true,
            [ServiceType.AUTO]: true,
            [ServiceType.TOTO]: true
          }),
          [serviceType]: isChecked
        }
      });
    }
  };

  // Add a function to add a time restriction
  const handleAddTimeRestriction = () => {
    const newRestriction = {
      id: `tr-${Math.floor(Math.random() * 1000)}`,
      ...newTimeRestriction
    };
    
    if (selectedZone) {
      setSelectedZone({
        ...selectedZone,
        timeRestrictions: [...selectedZone.timeRestrictions, newRestriction]
      });
    } else {
      setNewZone({
        ...newZone,
        timeRestrictions: [...(newZone.timeRestrictions || []), newRestriction]
      });
    }
    
    // Reset the new time restriction form
    setNewTimeRestriction({
      daysOfWeek: [0, 1, 2, 3, 4, 5, 6],
      startTime: '22:00',
      endTime: '06:00',
      serviceTypes: [ServiceType.CAB, ServiceType.BIKE, ServiceType.AUTO, ServiceType.TOTO],
      message: 'No service available during this time'
    });
  };

  // Add a function to remove a time restriction
  const handleRemoveTimeRestriction = (restrictionId: string) => {
    if (selectedZone) {
      setSelectedZone({
        ...selectedZone,
        timeRestrictions: selectedZone.timeRestrictions.filter(r => r.id !== restrictionId)
      });
    } else {
      setNewZone({
        ...newZone,
        timeRestrictions: (newZone.timeRestrictions || []).filter(r => r.id !== restrictionId)
      });
    }
  };

  // Helper function to format days of week
  const formatDaysOfWeek = (days: number[]) => {
    const dayNames = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
    return days.map(day => dayNames[day]).join(', ');
  };

  return (
    <DashboardLayout>
      <div className="space-y-6">
        <div className="flex justify-between items-center">
          <div>
            <h1 className="text-2xl font-bold">Operational Zones</h1>
            <p className="text-gray-500">Configure service areas, queues, and geofenced zones</p>
          </div>
          <div className="flex items-center space-x-2">
            <CitySelector 
              value={selectedCityId}
              onChange={setSelectedCityId}
              className="w-48"
            />
            <Button onClick={() => setShowAddModal(true)}>
              <Plus className="h-4 w-4 mr-2" />
              New Zone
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
                <p className="text-sm text-gray-500">Total Zones</p>
                <p className="text-xl font-semibold">{zones.length}</p>
              </div>
            </div>
          </Card>
          
          <Card className="p-4">
            <div className="flex items-center gap-4">
              <div className="bg-green-100 p-3 rounded-md">
                <Activity className="h-6 w-6 text-green-600" />
              </div>
              <div>
                <p className="text-sm text-gray-500">Active Zones</p>
                <p className="text-xl font-semibold">{zones.filter(z => z.isActive).length}</p>
              </div>
            </div>
          </Card>
          
          <Card className="p-4">
            <div className="flex items-center gap-4">
              <div className="bg-purple-100 p-3 rounded-md">
                <Clock className="h-6 w-6 text-purple-600" />
              </div>
              <div>
                <p className="text-sm text-gray-500">Queue Zones</p>
                <p className="text-xl font-semibold">{zones.filter(z => z.type === 'queue').length}</p>
              </div>
            </div>
          </Card>
          
          <Card className="p-4">
            <div className="flex items-center gap-4">
              <div className="bg-yellow-100 p-3 rounded-md">
                <MapIcon className="h-6 w-6 text-yellow-600" />
              </div>
              <div>
                <p className="text-sm text-gray-500">Geofenced Areas</p>
                <p className="text-xl font-semibold">{zones.filter(z => z.type === 'geofenced').length}</p>
              </div>
            </div>
          </Card>
        </div>

        {/* Filtering and Search */}
        <Card>
          <CardHeader className="pb-3">
            <CardTitle>All Zones</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex flex-col md:flex-row gap-4 mb-6">
              <div className="relative w-full md:w-1/3">
                <Input 
                  placeholder="Search by name or description..." 
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                />
              </div>
              <div className="flex gap-2 flex-wrap">
                <button
                  onClick={() => setTypeFilter('all')}
                  className={`px-3 py-2 rounded-md text-sm ${typeFilter === 'all' ? 'bg-gray-200 font-medium' : 'bg-gray-100 hover:bg-gray-200'}`}
                >
                  All Types
                </button>
                <button
                  onClick={() => setTypeFilter('service')}
                  className={`px-3 py-2 rounded-md text-sm ${typeFilter === 'service' ? 'bg-green-200 text-green-800 font-medium' : 'bg-green-50 text-green-700 hover:bg-green-100'}`}
                >
                  Service
                </button>
                <button
                  onClick={() => setTypeFilter('queue')}
                  className={`px-3 py-2 rounded-md text-sm ${typeFilter === 'queue' ? 'bg-blue-200 text-blue-800 font-medium' : 'bg-blue-50 text-blue-700 hover:bg-blue-100'}`}
                >
                  Queue
                </button>
                <button
                  onClick={() => setTypeFilter('geofenced')}
                  className={`px-3 py-2 rounded-md text-sm ${typeFilter === 'geofenced' ? 'bg-purple-200 text-purple-800 font-medium' : 'bg-purple-50 text-purple-700 hover:bg-purple-100'}`}
                >
                  Geofenced
                </button>
                <button
                  onClick={() => setTypeFilter('restricted')}
                  className={`px-3 py-2 rounded-md text-sm ${typeFilter === 'restricted' ? 'bg-red-200 text-red-800 font-medium' : 'bg-red-50 text-red-700 hover:bg-red-100'}`}
                >
                  Restricted
                </button>
              </div>
            </div>

            {/* Zone Listing */}
            <div className="space-y-4">
              {filteredZones.length === 0 ? (
                <div className="text-center py-8">
                  <p className="text-gray-500">No zones found matching your criteria</p>
                </div>
              ) : (
                filteredZones.map(zone => (
                  <div key={zone.id} className="border rounded-lg overflow-hidden">
                    <div className="flex flex-wrap justify-between items-center p-4 bg-gray-50 border-b">
                      <div className="flex items-center gap-3">
                        <div className={`p-2 rounded-full ${getZoneTypeBadge(zone.type)}`}>
                          {getZoneTypeIcon(zone.type)}
                        </div>
                        <div>
                          <h3 className="font-medium text-lg">{zone.name}</h3>
                          <p className="text-gray-500 text-sm">{zone.description}</p>
                        </div>
                      </div>
                      <div className="flex items-center gap-2 mt-2 sm:mt-0">
                        <span className={`px-2 py-1 text-xs rounded-full ${zone.isActive ? 'bg-green-100 text-green-800' : 'bg-gray-100 text-gray-800'}`}>
                          {zone.isActive ? 'Active' : 'Inactive'}
                        </span>
                        <span className={`px-2 py-1 text-xs rounded-full ${getZoneTypeBadge(zone.type)}`}>
                          {zone.type.charAt(0).toUpperCase() + zone.type.slice(1)}
                        </span>
                        <Button 
                          variant="ghost" 
                          size="sm"
                          onClick={() => {
                            setSelectedZone(zone);
                            setShowAddModal(true);
                          }}
                        >
                          <Edit className="h-4 w-4" />
                        </Button>
                      </div>
                    </div>
                    <div className="p-4">
                      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                        <div>
                          <p className="text-sm text-gray-500">Created</p>
                          <p className="text-sm font-medium">{formatDate(zone.createdAt)}</p>
                        </div>
                        <div>
                          <p className="text-sm text-gray-500">Last Updated</p>
                          <p className="text-sm font-medium">{formatDate(zone.updatedAt)}</p>
                        </div>
                        {zone.type === 'queue' && (
                          <div>
                            <p className="text-sm text-gray-500">Queue Configuration</p>
                            <p className="text-sm font-medium">
                              Max: {zone.maxDrivers} drivers • Avg. Wait: {zone.avgWaitTime} min
                            </p>
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                ))
              )}
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Add/Edit Zone Modal */}
      {showAddModal && (
        <div className="fixed inset-0 bg-gray-600 bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg shadow-lg w-full max-w-4xl mx-4 overflow-hidden">
            <div className="flex justify-between items-center p-4 border-b border-gray-200">
              <h3 className="text-lg font-medium">
                {selectedZone ? 'Edit Zone' : 'Create New Zone'}
              </h3>
              <button onClick={() => {
                setShowAddModal(false);
                setSelectedZone(null);
              }} className="text-gray-500 hover:text-gray-700">
                <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            </div>
            
            <div className="p-6">
              <Tabs defaultValue="basic">
                <TabsList className="mb-4">
                  <TabsTrigger value="basic">Basic Info</TabsTrigger>
                  <TabsTrigger value="services">Service Types</TabsTrigger>
                  <TabsTrigger value="time">Time Restrictions</TabsTrigger>
                </TabsList>
                
                <TabsContent value="basic">
                  <div className="mb-4">
                    <label className="block text-sm font-medium text-gray-700 mb-1">Name</label>
                    <Input 
                      value={selectedZone ? selectedZone.name : newZone.name}
                      onChange={(e) => {
                        if (selectedZone) {
                          setSelectedZone({ ...selectedZone, name: e.target.value });
                        } else {
                          setNewZone({ ...newZone, name: e.target.value });
                        }
                      }}
                      placeholder="Zone name"
                    />
                  </div>
                  
                  <div className="mb-4">
                    <label className="block text-sm font-medium text-gray-700 mb-1">Description</label>
                    <Input 
                      value={selectedZone ? selectedZone.description : newZone.description}
                      onChange={(e) => {
                        if (selectedZone) {
                          setSelectedZone({ ...selectedZone, description: e.target.value });
                        } else {
                          setNewZone({ ...newZone, description: e.target.value });
                        }
                      }}
                      placeholder="Brief description of the zone purpose"
                    />
                  </div>
                  
                  <div className="mb-4">
                    <label className="block text-sm font-medium text-gray-700 mb-1">Zone Type</label>
                    <select
                      className="w-full px-3 py-2 border border-gray-300 rounded-md"
                      value={selectedZone ? selectedZone.type : newZone.type}
                      onChange={(e) => {
                        const value = e.target.value as OperationalZone['type'];
                        if (selectedZone) {
                          setSelectedZone({ ...selectedZone, type: value });
                        } else {
                          setNewZone({ ...newZone, type: value });
                        }
                      }}
                    >
                      <option value="service">Service Zone</option>
                      <option value="queue">Queue Zone (FIFO)</option>
                      <option value="geofenced">Geofenced Area</option>
                      <option value="restricted">Restricted Area</option>
                    </select>
                  </div>
                  
                  <div className="mb-4">
                    <label className="block text-sm font-medium text-gray-700 mb-1">Status</label>
                    <div className="flex items-center space-x-2">
                      <input 
                        type="checkbox" 
                        checked={selectedZone ? selectedZone.isActive : newZone.isActive}
                        onChange={(e) => {
                          if (selectedZone) {
                            setSelectedZone({ ...selectedZone, isActive: e.target.checked });
                          } else {
                            setNewZone({ ...newZone, isActive: e.target.checked });
                          }
                        }}
                        className="h-4 w-4 text-blue-600"
                      />
                      <span>Active</span>
                    </div>
                  </div>
                  
                  {(selectedZone?.type === 'queue' || newZone.type === 'queue') && (
                    <div className="mb-4">
                      <label className="block text-sm font-medium text-gray-700 mb-1">Queue Settings</label>
                      <div className="grid grid-cols-2 gap-4">
                        <div>
                          <label className="block text-xs text-gray-500 mb-1">Max Drivers</label>
                          <Input 
                            type="number"
                            value={selectedZone?.maxDrivers || 30}
                            onChange={(e) => {
                              if (selectedZone) {
                                setSelectedZone({ ...selectedZone, maxDrivers: parseInt(e.target.value) || 0 });
                              } else {
                                setNewZone({ ...newZone, maxDrivers: parseInt(e.target.value) || 0 });
                              }
                            }}
                          />
                        </div>
                        <div>
                          <label className="block text-xs text-gray-500 mb-1">Avg. Wait Time (min)</label>
                          <Input 
                            type="number"
                            value={selectedZone?.avgWaitTime || 0}
                            onChange={(e) => {
                              if (selectedZone) {
                                setSelectedZone({ ...selectedZone, avgWaitTime: parseInt(e.target.value) || 0 });
                              } else {
                                setNewZone({ ...newZone, avgWaitTime: parseInt(e.target.value) || 0 });
                              }
                            }}
                          />
                        </div>
                      </div>
                    </div>
                  )}
                </TabsContent>
                
                <TabsContent value="services">
                  <div className="space-y-4">
                    <h3 className="text-lg font-medium">Service Type Availability</h3>
                    <p className="text-sm text-gray-500">Enable or disable specific service types in this zone</p>
                    
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      {SERVICES.map(service => (
                        <div key={service.id} className="flex items-center justify-between p-3 border rounded-md">
                          <div className="flex items-center gap-2">
                            <div className="bg-blue-100 p-2 rounded-md">
                              <span className="text-blue-600">{service.icon}</span>
                            </div>
                            <span>{service.label}</span>
                          </div>
                          <Switch 
                            checked={selectedZone 
                              ? !!selectedZone.serviceTypesAvailability[service.id as ServiceType] 
                              : !!newZone.serviceTypesAvailability?.[service.id as ServiceType] || true
                            }
                            onCheckedChange={(isChecked) => handleServiceTypeToggle(service.id as ServiceType, isChecked)}
                          />
                        </div>
                      ))}
                    </div>
                  </div>
                </TabsContent>
                
                <TabsContent value="time">
                  <div className="space-y-4">
                    <h3 className="text-lg font-medium">Time-Based Restrictions</h3>
                    <p className="text-sm text-gray-500">Set time periods when certain services are unavailable in this zone</p>
                    
                    {(selectedZone?.timeRestrictions || newZone.timeRestrictions || []).length > 0 && (
                      <div className="space-y-2 mb-6">
                        <h4 className="text-sm font-medium">Current Restrictions</h4>
                        {(selectedZone?.timeRestrictions || newZone.timeRestrictions || []).map(restriction => (
                          <div key={restriction.id} className="p-3 border rounded-md">
                            <div className="flex justify-between">
                              <div>
                                <div className="text-sm font-medium">
                                  {restriction.startTime} - {restriction.endTime} ({formatDaysOfWeek(restriction.daysOfWeek)})
                                </div>
                                <div className="text-sm text-gray-500">{restriction.message}</div>
                                <div className="flex gap-1 mt-1">
                                  {restriction.serviceTypes.map(type => (
                                    <Badge key={type} variant="outline">{type}</Badge>
                                  ))}
                                </div>
                              </div>
                              <button 
                                onClick={() => handleRemoveTimeRestriction(restriction.id)}
                                className="text-red-500 hover:text-red-700"
                              >
                                <Trash className="h-4 w-4" />
                              </button>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                    
                    <div className="border p-4 rounded-md bg-gray-50">
                      <h4 className="text-sm font-medium mb-3">Add New Restriction</h4>
                      
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
                        <div>
                          <label className="block text-sm font-medium text-gray-700 mb-1">Start Time</label>
                          <Input 
                            type="time"
                            value={newTimeRestriction.startTime}
                            onChange={(e) => setNewTimeRestriction({
                              ...newTimeRestriction,
                              startTime: e.target.value
                            })}
                          />
                        </div>
                        <div>
                          <label className="block text-sm font-medium text-gray-700 mb-1">End Time</label>
                          <Input 
                            type="time"
                            value={newTimeRestriction.endTime}
                            onChange={(e) => setNewTimeRestriction({
                              ...newTimeRestriction,
                              endTime: e.target.value
                            })}
                          />
                        </div>
                      </div>
                      
                      <div className="mb-4">
                        <label className="block text-sm font-medium text-gray-700 mb-1">Days of Week</label>
                        <div className="flex flex-wrap gap-2">
                          {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map((day, index) => (
                            <div key={day} className="flex items-center">
                              <input 
                                type="checkbox" 
                                id={`day-${index}`}
                                checked={newTimeRestriction.daysOfWeek.includes(index)}
                                onChange={(e) => {
                                  if (e.target.checked) {
                                    setNewTimeRestriction({
                                      ...newTimeRestriction,
                                      daysOfWeek: [...newTimeRestriction.daysOfWeek, index].sort()
                                    });
                                  } else {
                                    setNewTimeRestriction({
                                      ...newTimeRestriction,
                                      daysOfWeek: newTimeRestriction.daysOfWeek.filter(d => d !== index)
                                    });
                                  }
                                }}
                                className="mr-1"
                              />
                              <label htmlFor={`day-${index}`} className="text-sm">{day}</label>
                            </div>
                          ))}
                        </div>
                      </div>
                      
                      <div className="mb-4">
                        <label className="block text-sm font-medium text-gray-700 mb-1">Restricted Services</label>
                        <div className="flex flex-wrap gap-2">
                          {SERVICES.map(service => (
                            <div key={service.id} className="flex items-center">
                              <input 
                                type="checkbox" 
                                id={`service-${service.id}`}
                                checked={newTimeRestriction.serviceTypes.includes(service.id as ServiceType)}
                                onChange={(e) => {
                                  if (e.target.checked) {
                                    setNewTimeRestriction({
                                      ...newTimeRestriction,
                                      serviceTypes: [...newTimeRestriction.serviceTypes, service.id as ServiceType]
                                    });
                                  } else {
                                    setNewTimeRestriction({
                                      ...newTimeRestriction,
                                      serviceTypes: newTimeRestriction.serviceTypes.filter(s => s !== service.id)
                                    });
                                  }
                                }}
                                className="mr-1"
                              />
                              <label htmlFor={`service-${service.id}`} className="text-sm">{service.label}</label>
                            </div>
                          ))}
                        </div>
                      </div>
                      
                      <div className="mb-4">
                        <label className="block text-sm font-medium text-gray-700 mb-1">Message</label>
                        <Input 
                          value={newTimeRestriction.message}
                          onChange={(e) => setNewTimeRestriction({
                            ...newTimeRestriction,
                            message: e.target.value
                          })}
                          placeholder="Restriction message to display to users"
                        />
                      </div>
                      
                      <Button 
                        onClick={handleAddTimeRestriction}
                        size="sm" 
                        className="w-full"
                      >
                        Add Time Restriction
                      </Button>
                    </div>
                  </div>
                </TabsContent>
              </Tabs>
              
              <div className="flex justify-end gap-2">
                <Button 
                  variant="outline" 
                  onClick={() => {
                    setShowAddModal(false);
                    setSelectedZone(null);
                  }}
                >
                  Cancel
                </Button>
                <Button onClick={handleSaveZone}>
                  {selectedZone ? 'Save Changes' : 'Create Zone'}
                </Button>
              </div>
            </div>
          </div>
        </div>
      )}
    </DashboardLayout>
  );
} 
