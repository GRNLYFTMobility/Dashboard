'use client';

import React, { useState, useEffect } from 'react';
import DashboardLayout from '../../layouts/DashboardLayout';
import { Card } from '../../components/Card';
import { Button } from '../../components/Button';
import { Input } from '../../components/Input';
import { supabase } from '../../lib/supabaseClient';
import { MapPin, Search, X, Plus, Edit, Trash2, ToggleLeft, ToggleRight, DollarSign, Map } from 'lucide-react';
import dynamic from 'next/dynamic';

// Import map dynamically to avoid SSR issues
const MapWithNoSSR = dynamic(() => import('../../components/ZoneMap'), {
  ssr: false,
  loading: () => <div className="h-64 bg-gray-100 rounded-md flex items-center justify-center">Loading map...</div>
});

// Enhanced zone type with boundaries and pricing
type Zone = {
  id: string;
  name: string;
  description: string | null;
  is_active: boolean;
  created_at: string;
  updated_at: string;
  boundaries: GeoJSON.Polygon | null;
  base_fare: number | null;
  per_km_rate: number | null;
  per_minute_rate: number | null;
  min_fare: number | null;
  surge_multiplier: number | null;
};

export default function ZonesPage() {
  const [zones, setZones] = useState<Zone[]>([]);
  const [filteredZones, setFilteredZones] = useState<Zone[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [isLoading, setIsLoading] = useState(true);
  const [showAddModal, setShowAddModal] = useState(false);
  const [newZone, setNewZone] = useState({
    name: '',
    description: '',
    is_active: true,
    boundaries: null as GeoJSON.Polygon | null,
    base_fare: 50,
    per_km_rate: 15,
    per_minute_rate: 2,
    min_fare: 50,
    surge_multiplier: 1.0
  });
  const [error, setError] = useState<string | null>(null);
  const [selectedZone, setSelectedZone] = useState<Zone | null>(null);
  const [activeTab, setActiveTab] = useState('details');
  
  // Fetch zones data
  useEffect(() => {
    const fetchZones = async () => {
      setIsLoading(true);
      setError(null);
      
      try {
        const { data, error } = await supabase
          .from('zones')
          .select('*')
          .order('created_at', { ascending: false });
        
        if (error) throw error;
        
        setZones(data || []);
        setFilteredZones(data || []);
      } catch (error) {
        console.error('Error fetching zones:', error);
        setError('Failed to load zones data');
      } finally {
        setIsLoading(false);
      }
    };
    
    fetchZones();
    
    // Set up real-time subscription
    const subscription = supabase
      .channel('public:zones')
      .on('postgres_changes', { 
        event: '*', 
        schema: 'public', 
        table: 'zones' 
      }, () => {
        fetchZones();
      })
      .subscribe();
    
    return () => {
      supabase.removeChannel(subscription);
    };
  }, []);
  
  // Filter zones based on search query and status
  useEffect(() => {
    let result = zones;
    
    // Filter by search query
    if (searchQuery) {
      const query = searchQuery.toLowerCase();
      result = result.filter(
        zone => 
          zone.name.toLowerCase().includes(query) || 
          (zone.description && zone.description.toLowerCase().includes(query))
      );
    }
    
    // Filter by status
    if (statusFilter !== 'all') {
      const isActive = statusFilter === 'active';
      result = result.filter(zone => zone.is_active === isActive);
    }
    
    setFilteredZones(result);
  }, [searchQuery, statusFilter, zones]);
  
  // Format date from ISO to readable format
  const formatDate = (isoDate: string) => {
    const date = new Date(isoDate);
    return date.toLocaleDateString('en-IN', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
    });
  };
  
  // Handle adding a new zone
  const handleAddZone = async () => {
    setError(null);
    
    // Validate input
    if (!newZone.name) {
      setError('Zone name is required');
      return;
    }
    
    if (!newZone.boundaries) {
      setError('Zone boundaries must be defined on the map');
      return;
    }
    
    try {
      const { data, error } = await supabase
        .from('zones')
        .insert([
          {
            name: newZone.name,
            description: newZone.description || null,
            is_active: newZone.is_active,
            boundaries: newZone.boundaries,
            base_fare: newZone.base_fare,
            per_km_rate: newZone.per_km_rate,
            per_minute_rate: newZone.per_minute_rate,
            min_fare: newZone.min_fare,
            surge_multiplier: newZone.surge_multiplier
          }
        ])
        .select();
      
      if (error) throw error;
      
      // Close modal and reset form
      setShowAddModal(false);
      setNewZone({
        name: '',
        description: '',
        is_active: true,
        boundaries: null,
        base_fare: 50,
        per_km_rate: 15,
        per_minute_rate: 2,
        min_fare: 50,
        surge_multiplier: 1.0
      });
      setActiveTab('details');
      
    } catch (error) {
      console.error('Error adding zone:', error);
      setError('Failed to add zone');
    }
  };
  
  // Handle updating zone status
  const toggleZoneStatus = async (zoneId: string, currentStatus: boolean) => {
    try {
      const { error } = await supabase
        .from('zones')
        .update({ is_active: !currentStatus })
        .eq('id', zoneId);
      
      if (error) throw error;
      
    } catch (error) {
      console.error('Error updating zone status:', error);
      setError('Failed to update zone status');
    }
  };

  // Handle zone boundary update
  const handleBoundariesUpdate = (polygon: GeoJSON.Polygon) => {
    setNewZone({...newZone, boundaries: polygon});
  };
  
  return (
    <DashboardLayout>
      <div className="space-y-6">
        <div className="flex justify-between items-center">
          <div>
            <h1 className="text-2xl font-bold text-gray-900">Zones Management</h1>
            <p className="text-gray-500">View and manage service zones and pricing across all cities</p>
          </div>
          
          <Button 
            onClick={() => setShowAddModal(true)}
          >
            <Plus size={16} className="mr-2" />
            Add Zone
          </Button>
        </div>
        
        {error && (
          <div className="bg-red-50 text-red-600 p-3 rounded-md border border-red-100">
            {error}
          </div>
        )}
        
        <div className="flex flex-col md:flex-row gap-4 items-center justify-between bg-white p-4 rounded-lg border border-gray-200">
          <div className="relative w-full md:w-64">
            <Search className="absolute left-3 top-2.5 h-4 w-4 text-gray-400" />
            <Input 
              placeholder="Search zones..." 
              className="pl-10"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
            />
            {searchQuery && (
              <button 
                className="absolute right-3 top-2.5" 
                onClick={() => setSearchQuery('')}
              >
                <X size={16} className="text-gray-400" />
              </button>
            )}
          </div>
          
          <div className="flex items-center space-x-4 w-full md:w-auto">
            <span className="text-sm text-gray-500 whitespace-nowrap">Status:</span>
            <select
              className="rounded-md border border-gray-300 p-2 text-sm"
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
            >
              <option value="all">All</option>
              <option value="active">Active</option>
              <option value="inactive">Inactive</option>
            </select>
          </div>
        </div>
        
        {isLoading ? (
          <div className="flex justify-center items-center min-h-[200px]">
            <div className="animate-spin rounded-full h-8 w-8 border-t-2 border-b-2 border-primary-500"></div>
          </div>
        ) : filteredZones.length === 0 ? (
          <div className="bg-white p-8 rounded-lg border border-gray-200 text-center">
            <div className="flex flex-col items-center justify-center">
              <MapPin size={48} className="text-gray-300 mb-2" />
              <h3 className="text-xl font-medium text-gray-700">No zones found</h3>
              <p className="text-gray-500 mt-1">
                {searchQuery || statusFilter !== 'all' 
                  ? 'Try adjusting your search or filters' 
                  : 'Start by adding a new zone'}
              </p>
              
              {(searchQuery || statusFilter !== 'all') && (
                <Button 
                  variant="outline" 
                  className="mt-4"
                  onClick={() => {
                    setSearchQuery('');
                    setStatusFilter('all');
                  }}
                >
                  Clear Filters
                </Button>
              )}
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-4">
            {filteredZones.map((zone) => (
              <Card key={zone.id} className="p-0 overflow-hidden">
                <div className="flex flex-col sm:flex-row justify-between items-start p-4 border-b border-gray-100">
                  <div>
                    <div className="flex items-center gap-3">
                      <h3 className="font-medium text-gray-900">{zone.name}</h3>
                      <span className={`text-xs px-2 py-1 rounded-full ${
                        zone.is_active 
                          ? 'bg-green-100 text-green-800' 
                          : 'bg-gray-100 text-gray-800'
                      }`}>
                        {zone.is_active ? 'Active' : 'Inactive'}
                      </span>
                    </div>
                    {zone.description && (
                      <p className="text-sm text-gray-500 mt-1">{zone.description}</p>
                    )}
                    {zone.base_fare && (
                      <div className="mt-2 flex items-center text-sm">
                        <DollarSign size={14} className="text-gray-500 mr-1" />
                        <span className="text-gray-700">Base fare: ₹{zone.base_fare} | Per km: ₹{zone.per_km_rate} | Per min: ₹{zone.per_minute_rate}</span>
                      </div>
                    )}
                  </div>
                  <div className="flex items-center space-x-2 mt-2 sm:mt-0">
                    <Button 
                      variant="outline" 
                      size="sm" 
                      className="text-gray-600 border-gray-300"
                      onClick={() => {
                        setSelectedZone(zone);
                        setNewZone({
                          name: zone.name,
                          description: zone.description || '',
                          is_active: zone.is_active,
                          boundaries: zone.boundaries,
                          base_fare: zone.base_fare || 50,
                          per_km_rate: zone.per_km_rate || 15,
                          per_minute_rate: zone.per_minute_rate || 2,
                          min_fare: zone.min_fare || 50,
                          surge_multiplier: zone.surge_multiplier || 1.0
                        });
                        setShowAddModal(true);
                      }}
                    >
                      <Edit size={14} className="mr-1" />
                      Edit
                    </Button>
                    <Button
                      variant="outline"
                      size="sm"
                      className={`${zone.is_active 
                        ? 'text-amber-600 border-amber-300 hover:bg-amber-50' 
                        : 'text-green-600 border-green-300 hover:bg-green-50'}`}
                      onClick={() => toggleZoneStatus(zone.id, zone.is_active)}
                    >
                      {zone.is_active ? (
                        <>
                          <ToggleRight size={14} className="mr-1" />
                          Deactivate
                        </>
                      ) : (
                        <>
                          <ToggleLeft size={14} className="mr-1" />
                          Activate
                        </>
                      )}
                    </Button>
                  </div>
                </div>
                <div className="bg-gray-50 px-4 py-2 text-sm text-gray-500 flex items-center justify-between">
                  <div className="flex items-center">
                    <MapPin size={14} className="mr-1" />
                    <span className="text-xs">
                      Created on {formatDate(zone.created_at)}
                    </span>
                  </div>
                  <button 
                    className="text-red-500 hover:text-red-700 text-xs flex items-center"
                    onClick={() => {
                      if (window.confirm('Are you sure you want to delete this zone?')) {
                        supabase
                          .from('zones')
                          .delete()
                          .eq('id', zone.id)
                          .then(({ error }) => {
                            if (error) {
                              setError('Failed to delete zone');
                              console.error('Error deleting zone:', error);
                            }
                          });
                      }
                    }}
                  >
                    <Trash2 size={14} className="mr-1" />
                    Delete
                  </button>
                </div>
              </Card>
            ))}
          </div>
        )}
      </div>
      
      {/* Add/Edit Zone Modal with tabs for Details, Map, and Pricing */}
      {showAddModal && (
        <div className="fixed inset-0 bg-gray-900 bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg shadow-lg w-full max-w-2xl mx-4">
            <div className="p-4 border-b border-gray-200">
              <h3 className="text-lg font-medium text-gray-900">
                {selectedZone ? 'Edit Zone' : 'Add New Zone'}
              </h3>
            </div>
            
            {/* Tab navigation */}
            <div className="border-b border-gray-200">
              <nav className="flex -mb-px">
                <button
                  onClick={() => setActiveTab('details')}
                  className={`py-3 px-4 text-sm font-medium ${
                    activeTab === 'details'
                      ? 'border-b-2 border-primary-500 text-primary-600'
                      : 'text-gray-500 hover:text-gray-700'
                  }`}
                >
                  Basic Details
                </button>
                <button
                  onClick={() => setActiveTab('map')}
                  className={`py-3 px-4 text-sm font-medium ${
                    activeTab === 'map'
                      ? 'border-b-2 border-primary-500 text-primary-600'
                      : 'text-gray-500 hover:text-gray-700'
                  }`}
                >
                  <Map size={14} className="inline mr-1" />
                  Map Boundaries
                </button>
                <button
                  onClick={() => setActiveTab('pricing')}
                  className={`py-3 px-4 text-sm font-medium ${
                    activeTab === 'pricing'
                      ? 'border-b-2 border-primary-500 text-primary-600'
                      : 'text-gray-500 hover:text-gray-700'
                  }`}
                >
                  <DollarSign size={14} className="inline mr-1" />
                  Pricing
                </button>
              </nav>
            </div>
            
            <div className="p-4">
              {activeTab === 'details' && (
                <div className="space-y-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Zone Name*
                    </label>
                    <Input
                      value={newZone.name}
                      onChange={(e) => setNewZone({...newZone, name: e.target.value})}
                      placeholder="Enter zone name"
                      className="w-full"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Description
                    </label>
                    <textarea
                      value={newZone.description}
                      onChange={(e) => setNewZone({...newZone, description: e.target.value})}
                      placeholder="Enter zone description"
                      className="w-full p-2 border border-gray-300 rounded-md focus:ring-primary-500 focus:border-primary-500"
                      rows={3}
                    />
                  </div>
                  <div className="flex items-center">
                    <input
                      type="checkbox"
                      id="is_active"
                      checked={newZone.is_active}
                      onChange={(e) => setNewZone({...newZone, is_active: e.target.checked})}
                      className="h-4 w-4 text-primary-600 focus:ring-primary-500 border-gray-300 rounded"
                    />
                    <label htmlFor="is_active" className="ml-2 block text-sm text-gray-700">
                      Zone is active
                    </label>
                  </div>
                </div>
              )}
              
              {activeTab === 'map' && (
                <div className="space-y-4">
                  <p className="text-sm text-gray-500">
                    Draw the zone boundaries on the map below. Click to add points, complete the polygon by connecting to the first point.
                  </p>
                  <div className="h-80 w-full border border-gray-300 rounded-md overflow-hidden">
                    <MapWithNoSSR 
                      initialBoundaries={newZone.boundaries} 
                      onBoundaryChange={handleBoundariesUpdate} 
                    />
                  </div>
                  {!newZone.boundaries && (
                    <p className="text-xs text-amber-600">
                      You must define the zone boundaries on the map before saving.
                    </p>
                  )}
                </div>
              )}
              
              {activeTab === 'pricing' && (
                <div className="space-y-4">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">
                        Base Fare (₹)
                      </label>
                      <Input
                        type="number"
                        value={newZone.base_fare || ''}
                        onChange={(e) => setNewZone({...newZone, base_fare: parseFloat(e.target.value) || 0})}
                        placeholder="50"
                        min="0"
                        step="5"
                        className="w-full"
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">
                        Per Kilometer Rate (₹)
                      </label>
                      <Input
                        type="number"
                        value={newZone.per_km_rate || ''}
                        onChange={(e) => setNewZone({...newZone, per_km_rate: parseFloat(e.target.value) || 0})}
                        placeholder="15"
                        min="0"
                        step="0.5"
                        className="w-full"
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">
                        Per Minute Rate (₹)
                      </label>
                      <Input
                        type="number"
                        value={newZone.per_minute_rate || ''}
                        onChange={(e) => setNewZone({...newZone, per_minute_rate: parseFloat(e.target.value) || 0})}
                        placeholder="2"
                        min="0"
                        step="0.5"
                        className="w-full"
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">
                        Minimum Fare (₹)
                      </label>
                      <Input
                        type="number"
                        value={newZone.min_fare || ''}
                        onChange={(e) => setNewZone({...newZone, min_fare: parseFloat(e.target.value) || 0})}
                        placeholder="50"
                        min="0"
                        step="5"
                        className="w-full"
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">
                        Surge Multiplier
                      </label>
                      <Input
                        type="number"
                        value={newZone.surge_multiplier || ''}
                        onChange={(e) => setNewZone({...newZone, surge_multiplier: parseFloat(e.target.value) || 1})}
                        placeholder="1.0"
                        min="1"
                        max="3"
                        step="0.1"
                        className="w-full"
                      />
                    </div>
                  </div>
                  <div className="text-sm text-gray-500 p-3 bg-gray-50 rounded-md">
                    <p>Price calculation formula: Base fare + (Distance × Per km rate) + (Duration × Per minute rate)</p>
                    <p className="mt-1">The final price will be greater of calculated fare or minimum fare.</p>
                    <p className="mt-1">During high demand, the fare will be multiplied by the surge multiplier.</p>
                  </div>
                </div>
              )}
            </div>
            <div className="p-4 border-t border-gray-200 flex justify-end space-x-3">
              <Button
                variant="outline"
                onClick={() => {
                  setShowAddModal(false);
                  setSelectedZone(null);
                  setNewZone({
                    name: '',
                    description: '',
                    is_active: true,
                    boundaries: null,
                    base_fare: 50,
                    per_km_rate: 15,
                    per_minute_rate: 2,
                    min_fare: 50,
                    surge_multiplier: 1.0
                  });
                  setActiveTab('details');
                }}
              >
                Cancel
              </Button>
              <Button
                onClick={() => {
                  if (selectedZone) {
                    // Update existing zone
                    supabase
                      .from('zones')
                      .update({
                        name: newZone.name,
                        description: newZone.description || null,
                        is_active: newZone.is_active,
                        boundaries: newZone.boundaries,
                        base_fare: newZone.base_fare,
                        per_km_rate: newZone.per_km_rate,
                        per_minute_rate: newZone.per_minute_rate,
                        min_fare: newZone.min_fare,
                        surge_multiplier: newZone.surge_multiplier,
                        updated_at: new Date().toISOString()
                      })
                      .eq('id', selectedZone.id)
                      .then(({ error }) => {
                        if (error) {
                          setError('Failed to update zone');
                          console.error('Error updating zone:', error);
                        } else {
                          setShowAddModal(false);
                          setSelectedZone(null);
                          setNewZone({
                            name: '',
                            description: '',
                            is_active: true,
                            boundaries: null,
                            base_fare: 50,
                            per_km_rate: 15,
                            per_minute_rate: 2,
                            min_fare: 50,
                            surge_multiplier: 1.0
                          });
                          setActiveTab('details');
                        }
                      });
                  } else {
                    // Add new zone
                    handleAddZone();
                  }
                }}
              >
                {selectedZone ? 'Update Zone' : 'Add Zone'}
              </Button>
            </div>
          </div>
        </div>
      )}
    </DashboardLayout>
  );
} 
