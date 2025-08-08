'use client';

import React, { useState, useEffect } from 'react';
import DashboardLayout from '../../layouts/DashboardLayout';
import { Card } from '../../components/Card';
import { Button } from '../../components/Button';
import { Input } from '../../components/Input';
import { supabase } from '../../lib/supabaseClient';
import { User, Phone, Mail, Clock, Search, X, Plus, Edit, Trash2 } from 'lucide-react';

// Types for our app
type Rider = {
  id: string;
  full_name: string;
  phone: string;
  email?: string;
  status: string;
  created_at: string;
};

export default function RidersPage() {
  const [riders, setRiders] = useState<Rider[]>([]);
  const [filteredRiders, setFilteredRiders] = useState<Rider[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [isLoading, setIsLoading] = useState(true);
  const [showAddModal, setShowAddModal] = useState(false);
  const [newRider, setNewRider] = useState({
    full_name: '',
    phone: '',
    email: '',
    status: 'active'
  });
  const [error, setError] = useState<string | null>(null);
  const [selectedRider, setSelectedRider] = useState<Rider | null>(null);
  
  // Fetch riders data
  useEffect(() => {
    const fetchRiders = async () => {
      setIsLoading(true);
      setError(null);
      
      try {
        const { data, error } = await supabase
          .from('riders')
          .select('*')
          .order('created_at', { ascending: false });
        
        if (error) throw error;
        
        setRiders(data || []);
        setFilteredRiders(data || []);
      } catch (error) {
        console.error('Error fetching riders:', error);
        setError('Failed to load riders data');
      } finally {
        setIsLoading(false);
      }
    };
    
    fetchRiders();
    
    // Set up real-time subscription
    const subscription = supabase
      .channel('public:riders')
      .on('postgres_changes', { 
        event: '*', 
        schema: 'public', 
        table: 'riders' 
      }, () => {
        fetchRiders();
      })
      .subscribe();
    
    return () => {
      supabase.removeChannel(subscription);
    };
  }, []);
  
  // Filter riders based on search query and status
  useEffect(() => {
    let result = riders;
    
    // Filter by search query
    if (searchQuery) {
      const query = searchQuery.toLowerCase();
      result = result.filter(
        rider => 
          rider.full_name.toLowerCase().includes(query) || 
          rider.phone.includes(query) ||
          (rider.email && rider.email.toLowerCase().includes(query))
      );
    }
    
    // Filter by status
    if (statusFilter !== 'all') {
      result = result.filter(rider => rider.status === statusFilter);
    }
    
    setFilteredRiders(result);
  }, [searchQuery, statusFilter, riders]);
  
  // Format date from ISO to readable format
  const formatDate = (isoDate: string) => {
    const date = new Date(isoDate);
    return date.toLocaleDateString('en-IN', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
    });
  };
  
  // Handle adding a new rider
  const handleAddRider = async () => {
    setError(null);
    
    // Validate input
    if (!newRider.full_name || !newRider.phone) {
      setError('Name and phone are required');
      return;
    }
    
    try {
      const { data, error } = await supabase
        .from('riders')
        .insert([
          {
            full_name: newRider.full_name,
            phone: newRider.phone,
            email: newRider.email || null,
            status: newRider.status,
          }
        ])
        .select();
      
      if (error) throw error;
      
      // Close modal and reset form
      setShowAddModal(false);
      setNewRider({
        full_name: '',
        phone: '',
        email: '',
        status: 'active'
      });
      
    } catch (error) {
      console.error('Error adding rider:', error);
      setError('Failed to add rider');
    }
  };
  
  // Handle updating rider status
  const updateRiderStatus = async (riderId: string, newStatus: string) => {
    try {
      const { error } = await supabase
        .from('riders')
        .update({ status: newStatus })
        .eq('id', riderId);
      
      if (error) throw error;
      
    } catch (error) {
      console.error('Error updating rider status:', error);
      setError('Failed to update rider status');
    }
  };
  
  return (
    <DashboardLayout>
      <div className="space-y-6">
        <div className="flex justify-between items-center">
          <div>
            <h1 className="text-2xl font-bold text-gray-900">Riders Management</h1>
            <p className="text-gray-500">View and manage all riders on the platform</p>
          </div>
          
          <Button 
            onClick={() => setShowAddModal(true)}
          >
            <Plus size={16} className="mr-2" />
            Add Rider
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
              placeholder="Search riders..." 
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
              <option value="blocked">Blocked</option>
            </select>
          </div>
        </div>
        
        {isLoading ? (
          <div className="flex justify-center items-center min-h-[200px]">
            <div className="animate-spin rounded-full h-8 w-8 border-t-2 border-b-2 border-primary-500"></div>
          </div>
        ) : filteredRiders.length === 0 ? (
          <div className="bg-white p-8 rounded-lg border border-gray-200 text-center">
            <div className="flex flex-col items-center justify-center">
              <User size={48} className="text-gray-300 mb-2" />
              <h3 className="text-xl font-medium text-gray-700">No riders found</h3>
              <p className="text-gray-500 mt-1">
                {searchQuery || statusFilter !== 'all' 
                  ? 'Try adjusting your search or filters' 
                  : 'Start by adding a new rider'}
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
          <div className="bg-white rounded-lg border border-gray-200 overflow-hidden">
            <table className="min-w-full divide-y divide-gray-200">
              <thead className="bg-gray-50">
                <tr>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Rider
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Contact
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Status
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Joined
                  </th>
                  <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Actions
                  </th>
                </tr>
              </thead>
              <tbody className="bg-white divide-y divide-gray-200">
                {filteredRiders.map((rider) => (
                  <tr 
                    key={rider.id} 
                    className="hover:bg-gray-50"
                  >
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="flex items-center">
                        <div className="flex-shrink-0 h-10 w-10 rounded-full bg-primary-100 flex items-center justify-center">
                          <User size={20} className="text-primary-600" />
                        </div>
                        <div className="ml-4">
                          <div className="text-sm font-medium text-gray-900">
                            {rider.full_name}
                          </div>
                          <div className="text-sm text-gray-500">
                            ID: {rider.id.slice(0, 8)}...
                          </div>
                        </div>
                      </div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="flex flex-col">
                        <div className="flex items-center text-sm text-gray-900">
                          <Phone size={14} className="mr-1" /> 
                          {rider.phone}
                        </div>
                        {rider.email && (
                          <div className="flex items-center text-sm text-gray-500 mt-1">
                            <Mail size={14} className="mr-1" /> 
                            {rider.email}
                          </div>
                        )}
                      </div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <span 
                        className={`px-2 inline-flex text-xs leading-5 font-semibold rounded-full 
                          ${rider.status === 'active' 
                            ? 'bg-green-100 text-green-800' 
                            : rider.status === 'inactive'
                            ? 'bg-yellow-100 text-yellow-800' 
                            : 'bg-red-100 text-red-800'}`}
                      >
                        {rider.status.charAt(0).toUpperCase() + rider.status.slice(1)}
                      </span>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                      <div className="flex items-center">
                        <Clock size={14} className="mr-1" />
                        {formatDate(rider.created_at)}
                      </div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-right text-sm font-medium">
                      <div className="flex justify-end gap-2">
                        <button 
                          className="text-indigo-600 hover:text-indigo-900"
                          onClick={() => setSelectedRider(rider)}
                        >
                          <Edit size={16} />
                        </button>
                        
                        <div className="relative inline-block text-left group">
                          <button className="text-gray-500 hover:text-gray-700">
                            <svg className="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 9l-7 7-7-7"></path>
                            </svg>
                          </button>
                          <div className="origin-top-right absolute right-0 mt-2 w-36 rounded-md shadow-lg bg-white ring-1 ring-black ring-opacity-5 focus:outline-none hidden group-hover:block z-10">
                            <div className="py-1" role="menu" aria-orientation="vertical">
                              {rider.status !== 'active' && (
                                <button
                                  onClick={() => updateRiderStatus(rider.id, 'active')}
                                  className="text-gray-700 w-full text-left block px-4 py-2 text-sm hover:bg-gray-100"
                                >
                                  Set as Active
                                </button>
                              )}
                              {rider.status !== 'inactive' && (
                                <button
                                  onClick={() => updateRiderStatus(rider.id, 'inactive')}
                                  className="text-gray-700 w-full text-left block px-4 py-2 text-sm hover:bg-gray-100"
                                >
                                  Set as Inactive
                                </button>
                              )}
                              {rider.status !== 'blocked' && (
                                <button
                                  onClick={() => updateRiderStatus(rider.id, 'blocked')}
                                  className="text-red-600 w-full text-left block px-4 py-2 text-sm hover:bg-gray-100"
                                >
                                  Block Rider
                                </button>
                              )}
                            </div>
                          </div>
                        </div>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
      
      {/* Add Rider Modal */}
      {showAddModal && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg p-6 w-full max-w-md">
            <div className="flex justify-between items-center mb-4">
              <h3 className="text-lg font-medium">Add New Rider</h3>
              <button onClick={() => setShowAddModal(false)}>
                <X size={20} />
              </button>
            </div>
            
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Full Name</label>
                <Input 
                  value={newRider.full_name} 
                  onChange={(e) => setNewRider({...newRider, full_name: e.target.value})}
                  placeholder="Enter full name"
                />
              </div>
              
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Phone Number</label>
                <Input 
                  value={newRider.phone} 
                  onChange={(e) => setNewRider({...newRider, phone: e.target.value})}
                  placeholder="Enter phone number (with country code)"
                />
              </div>
              
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Email (Optional)</label>
                <Input 
                  value={newRider.email} 
                  onChange={(e) => setNewRider({...newRider, email: e.target.value})}
                  placeholder="Enter email address"
                  type="email"
                />
              </div>
              
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Status</label>
                <select
                  className="w-full border border-gray-300 rounded-md shadow-sm py-2 px-3 focus:outline-none focus:ring-primary-500 focus:border-primary-500"
                  value={newRider.status}
                  onChange={(e) => setNewRider({...newRider, status: e.target.value})}
                >
                  <option value="active">Active</option>
                  <option value="inactive">Inactive</option>
                  <option value="blocked">Blocked</option>
                </select>
              </div>
              
              {error && (
                <div className="bg-red-50 text-red-600 p-3 rounded-md text-sm">
                  {error}
                </div>
              )}
              
              <div className="flex justify-end gap-2 pt-4">
                <Button variant="outline" onClick={() => setShowAddModal(false)}>
                  Cancel
                </Button>
                <Button onClick={handleAddRider}>
                  Add Rider
                </Button>
              </div>
            </div>
          </div>
        </div>
      )}
      
      {/* Edit Rider Modal */}
      {selectedRider && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg p-6 w-full max-w-md">
            <div className="flex justify-between items-center mb-4">
              <h3 className="text-lg font-medium">Edit Rider</h3>
              <button onClick={() => setSelectedRider(null)}>
                <X size={20} />
              </button>
            </div>
            
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Full Name</label>
                <Input 
                  value={selectedRider.full_name} 
                  onChange={(e) => setSelectedRider({...selectedRider, full_name: e.target.value})}
                  placeholder="Enter full name"
                />
              </div>
              
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Phone Number</label>
                <Input 
                  value={selectedRider.phone} 
                  onChange={(e) => setSelectedRider({...selectedRider, phone: e.target.value})}
                  placeholder="Enter phone number (with country code)"
                />
              </div>
              
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Email (Optional)</label>
                <Input 
                  value={selectedRider.email || ''} 
                  onChange={(e) => setSelectedRider({...selectedRider, email: e.target.value})}
                  placeholder="Enter email address"
                  type="email"
                />
              </div>
              
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Status</label>
                <select
                  className="w-full border border-gray-300 rounded-md shadow-sm py-2 px-3 focus:outline-none focus:ring-primary-500 focus:border-primary-500"
                  value={selectedRider.status}
                  onChange={(e) => setSelectedRider({...selectedRider, status: e.target.value})}
                >
                  <option value="active">Active</option>
                  <option value="inactive">Inactive</option>
                  <option value="blocked">Blocked</option>
                </select>
              </div>
              
              {error && (
                <div className="bg-red-50 text-red-600 p-3 rounded-md text-sm">
                  {error}
                </div>
              )}
              
              <div className="flex justify-end gap-2 pt-4">
                <Button variant="outline" onClick={() => setSelectedRider(null)}>
                  Cancel
                </Button>
                <Button 
                  onClick={async () => {
                    try {
                      const { error } = await supabase
                        .from('riders')
                        .update({
                          full_name: selectedRider.full_name,
                          phone: selectedRider.phone,
                          email: selectedRider.email || null,
                          status: selectedRider.status,
                        })
                        .eq('id', selectedRider.id);
                      
                      if (error) throw error;
                      setSelectedRider(null);
                    } catch (error) {
                      console.error('Error updating rider:', error);
                      setError('Failed to update rider');
                    }
                  }}
                >
                  Save Changes
                </Button>
              </div>
            </div>
          </div>
        </div>
      )}
    </DashboardLayout>
  );
} 
