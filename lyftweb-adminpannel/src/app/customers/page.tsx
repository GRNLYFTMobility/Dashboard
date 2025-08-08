'use client';

import React, { useState, useEffect } from 'react';
import DashboardLayout from '../../layouts/DashboardLayout';
import { Card } from '../../components/Card';
import { Button } from '../../components/Button';
import { Input } from '../../components/Input';
import { supabase } from '../../lib/supabaseClient';
import { 
  User, 
  Search, 
  Phone, 
  Mail, 
  Calendar, 
  Clock, 
  MapPin, 
  Star, 
  CreditCard,
  Car,
  Check,
  X,
  MoreHorizontal,
  AlertTriangle
} from 'lucide-react';

type Customer = {
  id: string;
  full_name: string;
  email: string;
  phone?: string;
  profile_image_url?: string;
  home_address?: string;
  work_address?: string;
  rating?: number;
  total_rides?: number;
  preferred_payment_method?: string;
  created_at: string;
  updated_at?: string;
};

type CustomerRide = {
  id: string;
  service_type: string;
  status: string;
  fare_amount?: number;
  pickup_location?: {
    address?: string;
  };
  dropoff_location?: {
    address?: string;
  };
  driver?: {
    full_name: string;
  };
  created_at: string;
  completed_at?: string;
};

export default function CustomerManagement() {
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [filteredCustomers, setFilteredCustomers] = useState<Customer[]>([]);
  const [selectedCustomer, setSelectedCustomer] = useState<Customer | null>(null);
  const [customerRides, setCustomerRides] = useState<CustomerRide[]>([]);
  const [isLoadingCustomers, setIsLoadingCustomers] = useState(true);
  const [isLoadingRides, setIsLoadingRides] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const [isProcessing, setIsProcessing] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [editForm, setEditForm] = useState({
    full_name: '',
    email: '',
    phone: '',
    home_address: '',
    work_address: '',
    preferred_payment_method: ''
  });
  const [activeTab, setActiveTab] = useState<'rides' | 'payments' | 'details'>('details');
  
  useEffect(() => {
    fetchCustomers();
    
    // Set up real-time subscription
    const customersSubscription = supabase
      .channel('public:riders')
      .on('postgres_changes', { 
        event: '*', 
        schema: 'public', 
        table: 'riders' 
      }, () => {
        fetchCustomers();
      })
      .subscribe();
    
    return () => {
      supabase.removeChannel(customersSubscription);
    };
  }, []);
  
  useEffect(() => {
    if (searchTerm) {
      const filtered = customers.filter(customer => 
        customer.full_name.toLowerCase().includes(searchTerm.toLowerCase()) ||
        customer.email.toLowerCase().includes(searchTerm.toLowerCase()) ||
        customer.phone?.toLowerCase().includes(searchTerm.toLowerCase())
      );
      setFilteredCustomers(filtered);
    } else {
      setFilteredCustomers(customers);
    }
  }, [customers, searchTerm]);
  
  const fetchCustomers = async () => {
    setIsLoadingCustomers(true);
    setError(null);
    
    try {
      const { data, error } = await supabase
        .from('riders')
        .select('*')
        .order('created_at', { ascending: false });
      
      if (error) throw error;
      
      setCustomers(data || []);
      setFilteredCustomers(data || []);
    } catch (error) {
      console.error('Error fetching customers:', error);
      setError('Failed to load customer data. Please try again.');
    } finally {
      setIsLoadingCustomers(false);
    }
  };
  
  const fetchCustomerRides = async (customerId: string) => {
    setIsLoadingRides(true);
    
    try {
      const { data, error } = await supabase
        .from('rides')
        .select(`
          id,
          service_type,
          status,
          fare_amount,
          created_at,
          completed_at,
          pickup:pickup_location_id (
            address
          ),
          dropoff:dropoff_location_id (
            address
          ),
          drivers:driver_id (
            full_name
          )
        `)
        .eq('rider_id', customerId)
        .order('created_at', { ascending: false });
      
      if (error) throw error;
      
      const formattedRides: CustomerRide[] = (data || []).map((ride: any) => ({
        id: ride.id,
        service_type: ride.service_type,
        status: ride.status,
        fare_amount: ride.fare_amount,
        pickup_location: ride.pickup,
        dropoff_location: ride.dropoff,
        driver: ride.drivers,
        created_at: ride.created_at,
        completed_at: ride.completed_at
      }));
      
      setCustomerRides(formattedRides);
    } catch (error) {
      console.error('Error fetching customer rides:', error);
      setError('Failed to load customer rides. Please try again.');
    } finally {
      setIsLoadingRides(false);
    }
  };
  
  const handleCustomerSelect = (customer: Customer) => {
    setSelectedCustomer(customer);
    setEditForm({
      full_name: customer.full_name,
      email: customer.email,
      phone: customer.phone || '',
      home_address: customer.home_address || '',
      work_address: customer.work_address || '',
      preferred_payment_method: customer.preferred_payment_method || ''
    });
    fetchCustomerRides(customer.id);
    setActiveTab('details');
  };
  
  const handleUpdateCustomer = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!selectedCustomer) return;
    
    setIsProcessing(true);
    
    try {
      const { error } = await supabase
        .from('riders')
        .update({
          full_name: editForm.full_name,
          phone: editForm.phone,
          home_address: editForm.home_address,
          work_address: editForm.work_address,
          preferred_payment_method: editForm.preferred_payment_method,
          updated_at: new Date().toISOString()
        })
        .eq('id', selectedCustomer.id);
      
      if (error) throw error;
      
      // Refresh customers data
      await fetchCustomers();
      
      // Update selected customer with new data
      if (selectedCustomer) {
        const updatedCustomer = {
          ...selectedCustomer,
          full_name: editForm.full_name,
          phone: editForm.phone,
          home_address: editForm.home_address,
          work_address: editForm.work_address,
          preferred_payment_method: editForm.preferred_payment_method,
          updated_at: new Date().toISOString()
        };
        setSelectedCustomer(updatedCustomer);
      }
      
      setShowEditModal(false);
    } catch (error) {
      console.error('Error updating customer:', error);
      setError('Failed to update customer. Please try again.');
    } finally {
      setIsProcessing(false);
    }
  };
  
  const handleDeleteCustomer = async () => {
    if (!selectedCustomer) return;
    
    setIsProcessing(true);
    
    try {
      // In a real app, you might want to archive the customer instead of deleting
      const { error } = await supabase
        .from('riders')
        .delete()
        .eq('id', selectedCustomer.id);
      
      if (error) throw error;
      
      // Refresh customers data
      await fetchCustomers();
      setSelectedCustomer(null);
      setShowDeleteConfirm(false);
    } catch (error) {
      console.error('Error deleting customer:', error);
      setError('Failed to delete customer. Please try again.');
    } finally {
      setIsProcessing(false);
    }
  };
  
  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    return date.toLocaleString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  };
  
  const formatCurrency = (amount?: number) => {
    if (amount === undefined) return '₹0.00';
    return `₹${amount.toFixed(2)}`;
  };
  
  const getRideStatusBadge = (status: string) => {
    switch (status) {
      case 'completed':
        return <span className="px-2 py-1 text-xs font-semibold rounded-full bg-green-100 text-green-800">Completed</span>;
      case 'cancelled':
        return <span className="px-2 py-1 text-xs font-semibold rounded-full bg-red-100 text-red-800">Cancelled</span>;
      case 'in_progress':
        return <span className="px-2 py-1 text-xs font-semibold rounded-full bg-blue-100 text-blue-800">In Progress</span>;
      default:
        return <span className="px-2 py-1 text-xs font-semibold rounded-full bg-gray-100 text-gray-800">{status}</span>;
    }
  };
  
  return (
    <DashboardLayout>
      <div className="space-y-6">
        <div className="flex justify-between items-center">
          <div>
            <h1 className="text-2xl font-bold text-gray-900">Customer Management</h1>
            <p className="text-gray-500">Manage your customers and their ride history</p>
          </div>
        </div>
        
        {error && (
          <div className="bg-red-50 text-red-600 p-3 rounded-md border border-red-100">
            {error}
          </div>
        )}
        
        <div className="relative w-full sm:w-96">
          <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400" size={18} />
          <Input
            placeholder="Search customers..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="pl-10"
          />
        </div>
        
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div>
            <h2 className="text-lg font-medium mb-4">Customers</h2>
            {isLoadingCustomers ? (
              <div className="py-4 text-center text-gray-500">Loading...</div>
            ) : filteredCustomers.length === 0 ? (
              <div className="bg-white p-6 rounded-lg border border-gray-200 text-center text-gray-500">
                No customers found
              </div>
            ) : (
              <div className="space-y-3 max-h-[calc(100vh-250px)] overflow-y-auto">
                {filteredCustomers.map(customer => (
                  <Card
                    key={customer.id}
                    className={`p-4 cursor-pointer ${
                      selectedCustomer?.id === customer.id ? 'ring-2 ring-primary-500' : ''
                    }`}
                    onClick={() => handleCustomerSelect(customer)}
                  >
                    <div className="flex items-start justify-between">
                      <div className="flex items-start space-x-3">
                        <div className="w-10 h-10 rounded-full bg-gray-200 flex items-center justify-center uppercase text-gray-600 font-semibold">
                          {customer.full_name.charAt(0)}
                        </div>
                        <div>
                          <div className="font-medium">{customer.full_name}</div>
                          <div className="text-sm text-gray-500 flex items-center gap-1">
                            <Mail size={12} />
                            {customer.email}
                          </div>
                          {customer.phone && (
                            <div className="text-sm text-gray-500 flex items-center gap-1">
                              <Phone size={12} />
                              {customer.phone}
                            </div>
                          )}
                        </div>
                      </div>
                      {customer.rating && (
                        <div className="flex items-center gap-1 text-yellow-500">
                          <Star size={16} />
                          <span>{customer.rating.toFixed(1)}</span>
                        </div>
                      )}
                    </div>
                    <div className="mt-2 text-xs text-gray-500 flex justify-between">
                      <span>Customer ID: {customer.id.slice(0, 8)}</span>
                      <span>{customer.total_rides || 0} rides</span>
                    </div>
                  </Card>
                ))}
              </div>
            )}
          </div>
          
          <div className="lg:col-span-2">
            <h2 className="text-lg font-medium mb-4">Customer Details</h2>
            {!selectedCustomer ? (
              <div className="bg-white p-6 rounded-lg border border-gray-200 text-center text-gray-500">
                Select a customer to view details
              </div>
            ) : (
              <Card className="p-6">
                <div className="flex justify-between mb-6">
                  <div className="flex items-center gap-4">
                    <div className="w-16 h-16 rounded-full bg-gray-200 flex items-center justify-center uppercase text-gray-600 text-xl font-semibold">
                      {selectedCustomer.full_name.charAt(0)}
                    </div>
                    <div>
                      <h3 className="text-xl font-semibold">{selectedCustomer.full_name}</h3>
                      <div className="text-sm text-gray-500 flex items-center gap-1 mt-1">
                        <Mail size={14} className="text-gray-400" />
                        {selectedCustomer.email}
                      </div>
                      {selectedCustomer.phone && (
                        <div className="text-sm text-gray-500 flex items-center gap-1 mt-1">
                          <Phone size={14} className="text-gray-400" />
                          {selectedCustomer.phone}
                        </div>
                      )}
                    </div>
                  </div>
                  
                  <div className="flex gap-2">
                    <Button 
                      variant="outline"
                      onClick={() => setShowEditModal(true)}
                    >
                      Edit Profile
                    </Button>
                    <Button 
                      variant="outline" 
                      onClick={() => setShowDeleteConfirm(true)}
                    >
                      <X size={16} className="text-red-500" />
                    </Button>
                  </div>
                </div>
                
                <div className="border-b border-gray-200 mb-4">
                  <div className="flex space-x-4">
                    <button
                      className={`pb-2 px-1 ${activeTab === 'details' ? 'border-b-2 border-primary-500 text-primary-600 font-medium' : 'text-gray-500'}`}
                      onClick={() => setActiveTab('details')}
                    >
                      Details
                    </button>
                    <button
                      className={`pb-2 px-1 ${activeTab === 'rides' ? 'border-b-2 border-primary-500 text-primary-600 font-medium' : 'text-gray-500'}`}
                      onClick={() => setActiveTab('rides')}
                    >
                      Ride History
                    </button>
                    <button
                      className={`pb-2 px-1 ${activeTab === 'payments' ? 'border-b-2 border-primary-500 text-primary-600 font-medium' : 'text-gray-500'}`}
                      onClick={() => setActiveTab('payments')}
                    >
                      Payment Info
                    </button>
                  </div>
                </div>
                
                {activeTab === 'details' && (
                  <div className="space-y-4">
                    <div className="grid grid-cols-2 gap-4">
                      <div>
                        <div className="text-sm text-gray-500">Customer Since</div>
                        <div className="font-medium flex items-center gap-1 mt-1">
                          <Calendar size={16} className="text-gray-400" />
                          {formatDate(selectedCustomer.created_at)}
                        </div>
                      </div>
                      <div>
                        <div className="text-sm text-gray-500">Rating</div>
                        <div className="font-medium flex items-center gap-1 mt-1">
                          <Star size={16} className="text-yellow-500" />
                          {selectedCustomer.rating?.toFixed(1) || 'No ratings yet'}
                        </div>
                      </div>
                    </div>
                    
                    <div>
                      <div className="text-sm text-gray-500">Total Rides</div>
                      <div className="font-medium flex items-center gap-1 mt-1">
                        <Car size={16} className="text-gray-400" />
                        {selectedCustomer.total_rides || 0} rides completed
                      </div>
                    </div>
                    
                    {selectedCustomer.home_address && (
                      <div>
                        <div className="text-sm text-gray-500">Home Address</div>
                        <div className="font-medium flex items-center gap-1 mt-1">
                          <MapPin size={16} className="text-gray-400" />
                          {selectedCustomer.home_address}
                        </div>
                      </div>
                    )}
                    
                    {selectedCustomer.work_address && (
                      <div>
                        <div className="text-sm text-gray-500">Work Address</div>
                        <div className="font-medium flex items-center gap-1 mt-1">
                          <MapPin size={16} className="text-gray-400" />
                          {selectedCustomer.work_address}
                        </div>
                      </div>
                    )}
                    
                    {selectedCustomer.preferred_payment_method && (
                      <div>
                        <div className="text-sm text-gray-500">Preferred Payment Method</div>
                        <div className="font-medium flex items-center gap-1 mt-1">
                          <CreditCard size={16} className="text-gray-400" />
                          {selectedCustomer.preferred_payment_method}
                        </div>
                      </div>
                    )}
                  </div>
                )}
                
                {activeTab === 'rides' && (
                  <div>
                    {isLoadingRides ? (
                      <div className="py-4 text-center text-gray-500">Loading ride history...</div>
                    ) : customerRides.length === 0 ? (
                      <div className="py-8 text-center text-gray-500">
                        <Car className="mx-auto h-12 w-12 text-gray-400 mb-2" />
                        <p>No ride history found for this customer.</p>
                      </div>
                    ) : (
                      <div className="space-y-4 max-h-[500px] overflow-y-auto">
                        {customerRides.map(ride => (
                          <div key={ride.id} className="bg-gray-50 p-4 rounded-lg">
                            <div className="flex justify-between items-start">
                              <div>
                                <div className="flex items-center gap-2">
                                  <span className="font-medium">
                                    {ride.service_type.charAt(0).toUpperCase() + ride.service_type.slice(1)} Ride
                                  </span>
                                  {getRideStatusBadge(ride.status)}
                                </div>
                                <div className="text-sm text-gray-500 mt-1 flex items-center gap-1">
                                  <Clock size={14} />
                                  {formatDate(ride.created_at)}
                                </div>
                              </div>
                              <div className="text-lg font-semibold">
                                {ride.fare_amount ? formatCurrency(ride.fare_amount) : 'N/A'}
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
                            
                            {ride.driver && (
                              <div className="mt-3 text-sm text-gray-500">
                                Driver: {ride.driver.full_name}
                              </div>
                            )}
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                )}
                
                {activeTab === 'payments' && (
                  <div className="py-6 text-center">
                    <CreditCard className="mx-auto h-12 w-12 text-gray-400 mb-2" />
                    <h3 className="text-lg font-medium mb-2">Payment Information</h3>
                    <p className="text-gray-500 mb-4">
                      {selectedCustomer.preferred_payment_method 
                        ? `Preferred payment method: ${selectedCustomer.preferred_payment_method}`
                        : 'No preferred payment method has been set.'
                      }
                    </p>
                    
                    <div className="bg-yellow-50 border border-yellow-100 rounded-lg p-4 flex items-start gap-2 text-left">
                      <AlertTriangle className="text-yellow-500 flex-shrink-0 mt-0.5" size={20} />
                      <div>
                        <p className="text-sm text-yellow-800">
                          For privacy and security reasons, detailed payment information is not shown here.
                          Please use the Payments section to view payment transactions.
                        </p>
                      </div>
                    </div>
                  </div>
                )}
              </Card>
            )}
          </div>
        </div>
      </div>
      
      {/* Edit Customer Modal */}
      {showEditModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg p-6 max-w-md w-full">
            <h3 className="text-lg font-medium mb-4">Edit Customer Details</h3>
            <form onSubmit={handleUpdateCustomer} className="space-y-4">
              <div>
                <label className="block text-sm font-medium mb-1">Full Name</label>
                <Input
                  value={editForm.full_name}
                  onChange={(e) => setEditForm({...editForm, full_name: e.target.value})}
                  required
                />
              </div>
              
              <div>
                <label className="block text-sm font-medium mb-1">Email</label>
                <Input
                  value={editForm.email}
                  disabled
                  type="email"
                />
                <p className="text-xs text-gray-500 mt-1">Email cannot be changed</p>
              </div>
              
              <div>
                <label className="block text-sm font-medium mb-1">Phone</label>
                <Input
                  value={editForm.phone}
                  onChange={(e) => setEditForm({...editForm, phone: e.target.value})}
                />
              </div>
              
              <div>
                <label className="block text-sm font-medium mb-1">Home Address</label>
                <Input
                  value={editForm.home_address}
                  onChange={(e) => setEditForm({...editForm, home_address: e.target.value})}
                />
              </div>
              
              <div>
                <label className="block text-sm font-medium mb-1">Work Address</label>
                <Input
                  value={editForm.work_address}
                  onChange={(e) => setEditForm({...editForm, work_address: e.target.value})}
                />
              </div>
              
              <div>
                <label className="block text-sm font-medium mb-1">Preferred Payment Method</label>
                <select
                  className="w-full rounded-md border border-gray-300 p-2"
                  value={editForm.preferred_payment_method}
                  onChange={(e) => setEditForm({...editForm, preferred_payment_method: e.target.value})}
                >
                  <option value="">Select a payment method</option>
                  <option value="card">Credit/Debit Card</option>
                  <option value="upi">UPI</option>
                  <option value="wallet">Wallet</option>
                  <option value="cash">Cash</option>
                </select>
              </div>
              
              <div className="flex justify-end gap-2 mt-6">
                <Button 
                  type="button"
                  variant="outline"
                  onClick={() => setShowEditModal(false)}
                >
                  Cancel
                </Button>
                <Button 
                  type="submit"
                  isLoading={isProcessing}
                >
                  Save Changes
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}
      
      {/* Confirm Delete Modal */}
      {showDeleteConfirm && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg p-6 max-w-md w-full">
            <h3 className="text-lg font-medium mb-2">Confirm Delete</h3>
            <p className="text-gray-500 mb-4">
              Are you sure you want to delete customer <strong>{selectedCustomer?.full_name}</strong>?
              This action cannot be undone.
            </p>
            <div className="flex justify-end gap-2">
              <Button 
                variant="outline"
                onClick={() => setShowDeleteConfirm(false)}
              >
                Cancel
              </Button>
              <Button 
                variant="destructive"
                onClick={handleDeleteCustomer}
                isLoading={isProcessing}
              >
                Delete Customer
              </Button>
            </div>
          </div>
        </div>
      )}
    </DashboardLayout>
  );
} 
