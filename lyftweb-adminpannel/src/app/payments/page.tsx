'use client';

import React, { useState, useEffect } from 'react';
import DashboardLayout from '../../layouts/DashboardLayout';
import { Card } from '../../components/Card';
import { Button } from '../../components/Button';
import { Input } from '../../components/Input';
import { supabase } from '../../lib/supabaseClient';
import { 
  CreditCard, 
  Search, 
  Calendar, 
  Download, 
  User, 
  DollarSign, 
  ArrowUpRight, 
  ArrowDownLeft,
  Check,
  X,
  Car,
  Bike,
  Truck,
  Umbrella
} from 'lucide-react';

type Payment = {
  id: string;
  ride_id?: string;
  booking_id?: string;
  rider_id: string;
  amount: number;
  status: string;
  payment_method: string;
  transaction_id?: string;
  created_at: string;
  updated_at?: string;
  rider?: {
    full_name: string;
    email: string;
    phone?: string;
  };
  ride?: {
    pickup_address?: string;
    dropoff_address?: string;
    service_type?: string;
  };
};

export default function PaymentManagement() {
  const [payments, setPayments] = useState<Payment[]>([]);
  const [filteredPayments, setFilteredPayments] = useState<Payment[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [dateRange, setDateRange] = useState({ from: '', to: '' });
  const [statusFilter, setStatusFilter] = useState('all');
  const [methodFilter, setMethodFilter] = useState('all');
  const [serviceFilter, setServiceFilter] = useState('all');
  const [selectedPayment, setSelectedPayment] = useState<Payment | null>(null);
  const [isProcessing, setIsProcessing] = useState(false);
  const [paymentStats, setPaymentStats] = useState({
    total: 0,
    completed: 0,
    pending: 0,
    failed: 0,
    refunded: 0,
    totalAmount: 0,
    totalByCab: 0,
    totalByBike: 0,
    totalByAuto: 0,
    totalByToto: 0
  });
  
  useEffect(() => {
    fetchPayments();
    
    // Set up real-time subscription
    const paymentsSubscription = supabase
      .channel('public:payments')
      .on('postgres_changes', { 
        event: '*', 
        schema: 'public', 
        table: 'payments' 
      }, () => {
        fetchPayments();
      })
      .subscribe();
    
    return () => {
      supabase.removeChannel(paymentsSubscription);
    };
  }, []);
  
  useEffect(() => {
    filterPayments();
  }, [payments, searchTerm, dateRange, statusFilter, methodFilter, serviceFilter]);
  
  const fetchPayments = async () => {
    setIsLoading(true);
    setError(null);
    
    try {
      const { data, error } = await supabase
        .from('payments')
        .select(`
          id,
          ride_id,
          booking_id,
          rider_id,
          amount,
          status,
          payment_method,
          transaction_id,
          created_at,
          updated_at,
          riders:rider_id (
            full_name,
            email,
            phone
          ),
          rides:ride_id (
            pickup_address: pickup_location(address),
            dropoff_address: dropoff_location(address),
            service_type
          )
        `)
        .order('created_at', { ascending: false });
      
      if (error) throw error;
      
      const formattedPayments: Payment[] = (data || []).map((payment: any) => ({
        id: payment.id,
        ride_id: payment.ride_id,
        booking_id: payment.booking_id,
        rider_id: payment.rider_id,
        amount: payment.amount,
        status: payment.status,
        payment_method: payment.payment_method,
        transaction_id: payment.transaction_id,
        created_at: payment.created_at,
        updated_at: payment.updated_at,
        rider: payment.riders,
        ride: payment.rides
      }));
      
      setPayments(formattedPayments);
      
      // Calculate payment stats
      const totalByCab = formattedPayments
        .filter(p => p.status === 'completed' && p.ride?.service_type === 'cab')
        .reduce((sum, p) => sum + p.amount, 0);
      
      const totalByBike = formattedPayments
        .filter(p => p.status === 'completed' && p.ride?.service_type === 'bike')
        .reduce((sum, p) => sum + p.amount, 0);
        
      const totalByAuto = formattedPayments
        .filter(p => p.status === 'completed' && p.ride?.service_type === 'auto')
        .reduce((sum, p) => sum + p.amount, 0);
        
      const totalByToto = formattedPayments
        .filter(p => p.status === 'completed' && p.ride?.service_type === 'toto')
        .reduce((sum, p) => sum + p.amount, 0);
        
      const stats = {
        total: formattedPayments.length,
        completed: formattedPayments.filter(p => p.status === 'completed').length,
        pending: formattedPayments.filter(p => p.status === 'pending').length,
        failed: formattedPayments.filter(p => p.status === 'failed').length,
        refunded: formattedPayments.filter(p => p.status === 'refunded').length,
        totalAmount: formattedPayments
          .filter(p => p.status === 'completed')
          .reduce((sum, p) => sum + p.amount, 0),
        totalByCab,
        totalByBike,
        totalByAuto,
        totalByToto
      };
      
      setPaymentStats(stats);
    } catch (error) {
      console.error('Error fetching payments:', error);
      setError('Failed to load payment data. Please try again.');
    } finally {
      setIsLoading(false);
    }
  };
  
  const filterPayments = () => {
    let filtered = [...payments];
    
    // Apply search term filter
    if (searchTerm) {
      const term = searchTerm.toLowerCase();
      filtered = filtered.filter(payment => 
        payment.id.toLowerCase().includes(term) ||
        payment.transaction_id?.toLowerCase().includes(term) ||
        payment.rider?.full_name.toLowerCase().includes(term) ||
        payment.rider?.email.toLowerCase().includes(term) ||
        payment.rider?.phone?.toLowerCase().includes(term)
      );
    }
    
    // Apply date range filter
    if (dateRange.from) {
      const fromDate = new Date(dateRange.from);
      filtered = filtered.filter(payment => new Date(payment.created_at) >= fromDate);
    }
    
    if (dateRange.to) {
      const toDate = new Date(dateRange.to);
      toDate.setHours(23, 59, 59, 999); // End of the day
      filtered = filtered.filter(payment => new Date(payment.created_at) <= toDate);
    }
    
    // Apply status filter
    if (statusFilter !== 'all') {
      filtered = filtered.filter(payment => payment.status === statusFilter);
    }
    
    // Apply payment method filter
    if (methodFilter !== 'all') {
      filtered = filtered.filter(payment => payment.payment_method === methodFilter);
    }
    
    // Apply service type filter
    if (serviceFilter !== 'all') {
      filtered = filtered.filter(payment => payment.ride?.service_type === serviceFilter);
    }
    
    setFilteredPayments(filtered);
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
  
  const formatCurrency = (amount: number) => {
    return `₹${amount.toFixed(2)}`;
  };
  
  const getStatusBadgeClass = (status: string) => {
    switch (status) {
      case 'completed':
        return 'bg-green-100 text-green-800';
      case 'pending':
        return 'bg-yellow-100 text-yellow-800';
      case 'failed':
        return 'bg-red-100 text-red-800';
      case 'refunded':
        return 'bg-purple-100 text-purple-800';
      default:
        return 'bg-gray-100 text-gray-800';
    }
  };
  
  const refundPayment = async (paymentId: string) => {
    setIsProcessing(true);
    
    try {
      // In a real app, you would integrate with a payment gateway
      // For the demo, we'll just update the status
      const { error } = await supabase
        .from('payments')
        .update({ 
          status: 'refunded',
          updated_at: new Date().toISOString()
        })
        .eq('id', paymentId);
      
      if (error) throw error;
      
      // Refresh data
      await fetchPayments();
    } catch (error) {
      console.error('Error processing refund:', error);
      setError('Failed to process refund. Please try again.');
    } finally {
      setIsProcessing(false);
    }
  };
  
  const retryPayment = async (paymentId: string) => {
    setIsProcessing(true);
    
    try {
      // In a real app, you would retry the payment via a payment gateway
      // For the demo, we'll just update the status
      const { error } = await supabase
        .from('payments')
        .update({ 
          status: 'completed',
          updated_at: new Date().toISOString()
        })
        .eq('id', paymentId);
      
      if (error) throw error;
      
      // Refresh data
      await fetchPayments();
    } catch (error) {
      console.error('Error retrying payment:', error);
      setError('Failed to retry payment. Please try again.');
    } finally {
      setIsProcessing(false);
    }
  };

  const exportPaymentData = () => {
    let dataToExport = filteredPayments;
    
    if (dataToExport.length === 0) {
      setError('No data to export. Please adjust your filters.');
      return;
    }
    
    // Format the data for CSV
    const headers = ['ID', 'Customer', 'Amount', 'Method', 'Status', 'Date', 'Transaction ID'];
    const csvData = dataToExport.map(payment => [
      payment.id,
      payment.rider?.full_name || 'Unknown',
      formatCurrency(payment.amount),
      payment.payment_method,
      payment.status,
      formatDate(payment.created_at),
      payment.transaction_id || ''
    ]);
    
    // Create CSV content
    const csvContent = [
      headers.join(','),
      ...csvData.map(row => row.join(','))
    ].join('\n');
    
    // Create a download link
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', `payment-data-${new Date().toISOString().slice(0, 10)}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };
  
  // Function to get the service type icon
  const getServiceIcon = (serviceType?: string) => {
    if (!serviceType) return <Car size={16} className="text-gray-400" />;
    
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
        return <Car size={16} className="text-gray-400" />;
    }
  };
  
  // Function to get service type badge class
  const getServiceBadgeClass = (serviceType?: string) => {
    if (!serviceType) return 'bg-gray-100 text-gray-800';
    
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
  
  return (
    <DashboardLayout>
      <div className="space-y-6">
        <div className="flex justify-between items-center">
          <div>
            <h1 className="text-2xl font-bold text-gray-900">Payment Management</h1>
            <p className="text-gray-500">Manage and track all payment transactions</p>
          </div>
          
          <Button 
            variant="outline" 
            onClick={exportPaymentData}
            disabled={filteredPayments.length === 0}
          >
            <Download size={16} className="mr-2" />
            Export Data
          </Button>
        </div>
        
        {error && (
          <div className="bg-red-50 text-red-600 p-3 rounded-md border border-red-100">
            {error}
          </div>
        )}
        
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-4">
          <Card className="p-4 flex flex-col">
            <span className="text-sm text-gray-500">Total Transactions</span>
            <span className="text-2xl font-bold mt-2">{paymentStats.total}</span>
          </Card>
          <Card className="p-4 flex flex-col">
            <span className="text-sm text-gray-500">Total Revenue</span>
            <span className="text-2xl font-bold mt-2">{formatCurrency(paymentStats.totalAmount)}</span>
          </Card>
          <Card className="p-4 flex flex-col">
            <span className="text-sm text-green-500">Completed</span>
            <span className="text-2xl font-bold mt-2">{paymentStats.completed}</span>
          </Card>
          <Card className="p-4 flex flex-col">
            <span className="text-sm text-yellow-500">Pending</span>
            <span className="text-2xl font-bold mt-2">{paymentStats.pending}</span>
          </Card>
          <Card className="p-4 flex flex-col">
            <span className="text-sm text-red-500">Failed/Refunded</span>
            <span className="text-2xl font-bold mt-2">{paymentStats.failed + paymentStats.refunded}</span>
          </Card>
        </div>
        
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          <Card className="p-4 flex items-center gap-3">
            <Car size={24} className="text-blue-500" />
            <div>
              <span className="text-sm text-gray-500">Cab Revenue</span>
              <span className="block text-lg font-semibold">{formatCurrency(paymentStats.totalByCab)}</span>
            </div>
          </Card>
          <Card className="p-4 flex items-center gap-3">
            <Bike size={24} className="text-green-500" />
            <div>
              <span className="text-sm text-gray-500">Bike Revenue</span>
              <span className="block text-lg font-semibold">{formatCurrency(paymentStats.totalByBike)}</span>
            </div>
          </Card>
          <Card className="p-4 flex items-center gap-3">
            <Truck size={24} className="text-yellow-500" />
            <div>
              <span className="text-sm text-gray-500">Auto Revenue</span>
              <span className="block text-lg font-semibold">{formatCurrency(paymentStats.totalByAuto)}</span>
            </div>
          </Card>
          <Card className="p-4 flex items-center gap-3">
            <Umbrella size={24} className="text-purple-500" />
            <div>
              <span className="text-sm text-gray-500">Toto Revenue</span>
              <span className="block text-lg font-semibold">{formatCurrency(paymentStats.totalByToto)}</span>
            </div>
          </Card>
        </div>
        
        <div className="bg-white p-4 rounded-lg border border-gray-200 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="relative w-full sm:w-96">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400" size={18} />
            <Input
              placeholder="Search by ID, customer, or transaction..."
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
                onChange={(e) => setStatusFilter(e.target.value)}
              >
                <option value="all">All Statuses</option>
                <option value="completed">Completed</option>
                <option value="pending">Pending</option>
                <option value="failed">Failed</option>
                <option value="refunded">Refunded</option>
              </select>
            </div>
            
            <div>
              <select
                className="rounded-md border border-gray-300 p-2 text-sm"
                value={methodFilter}
                onChange={(e) => setMethodFilter(e.target.value)}
              >
                <option value="all">All Methods</option>
                <option value="card">Card</option>
                <option value="upi">UPI</option>
                <option value="wallet">Wallet</option>
                <option value="cash">Cash</option>
              </select>
            </div>
            
            <div>
              <select
                className="rounded-md border border-gray-300 p-2 text-sm"
                value={serviceFilter}
                onChange={(e) => setServiceFilter(e.target.value)}
              >
                <option value="all">All Services</option>
                <option value="cab">Cab</option>
                <option value="bike">Bike</option>
                <option value="auto">Auto</option>
                <option value="toto">Toto</option>
              </select>
            </div>
            
            <div>
              <Input
                type="date"
                placeholder="From"
                value={dateRange.from}
                onChange={(e) => setDateRange({...dateRange, from: e.target.value})}
              />
            </div>
            
            <div>
              <Input
                type="date"
                placeholder="To"
                value={dateRange.to}
                onChange={(e) => setDateRange({...dateRange, to: e.target.value})}
              />
            </div>
          </div>
        </div>
        
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2">
            <h2 className="text-lg font-medium mb-4">Payment Transactions</h2>
            {isLoading ? (
              <div className="py-4 text-center text-gray-500">Loading...</div>
            ) : filteredPayments.length === 0 ? (
              <div className="bg-white p-6 rounded-lg border border-gray-200 text-center text-gray-500">
                No payment transactions found
              </div>
            ) : (
              <div className="bg-white rounded-lg border border-gray-200 overflow-hidden">
                <table className="min-w-full divide-y divide-gray-200">
                  <thead className="bg-gray-50">
                    <tr>
                      <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                        Customer
                      </th>
                      <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                        Amount
                      </th>
                      <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                        Method
                      </th>
                      <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                        Service
                      </th>
                      <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                        Status
                      </th>
                      <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                        Date
                      </th>
                    </tr>
                  </thead>
                  <tbody className="bg-white divide-y divide-gray-200">
                    {filteredPayments.map(payment => (
                      <tr 
                        key={payment.id} 
                        className="hover:bg-gray-50 cursor-pointer"
                        onClick={() => setSelectedPayment(payment)}
                      >
                        <td className="px-6 py-4 whitespace-nowrap">
                          <div className="flex items-center">
                            <div className="ml-4">
                              <div className="text-sm font-medium text-gray-900">
                                {payment.rider?.full_name || 'Unknown'}
                              </div>
                              <div className="text-sm text-gray-500">
                                {payment.rider?.email || 'No email'}
                              </div>
                            </div>
                          </div>
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap">
                          <div className="text-sm text-gray-900 font-medium">{formatCurrency(payment.amount)}</div>
                          <div className="text-xs text-gray-500">
                            {payment.status === 'refunded' && (
                              <span className="flex items-center">
                                <ArrowDownLeft size={12} className="mr-1 text-purple-500" />
                                Refunded
                              </span>
                            )}
                          </div>
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap">
                          <div className="flex items-center">
                            <CreditCard size={16} className="mr-2 text-gray-400" />
                            <span className="text-sm text-gray-900">
                              {payment.payment_method === 'card' && 'Credit/Debit Card'}
                              {payment.payment_method === 'upi' && 'UPI'}
                              {payment.payment_method === 'wallet' && 'Wallet'}
                              {payment.payment_method === 'cash' && 'Cash'}
                            </span>
                          </div>
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap">
                          {payment.ride?.service_type ? (
                            <div className="flex items-center gap-1">
                              {getServiceIcon(payment.ride.service_type)}
                              <span className={`px-2 inline-flex text-xs leading-5 font-semibold rounded-full ${getServiceBadgeClass(payment.ride.service_type)}`}>
                                {payment.ride.service_type.charAt(0).toUpperCase() + payment.ride.service_type.slice(1)}
                              </span>
                            </div>
                          ) : (
                            <span className="text-gray-400 text-xs">N/A</span>
                          )}
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap">
                          <span className={`px-2 inline-flex text-xs leading-5 font-semibold rounded-full ${getStatusBadgeClass(payment.status)}`}>
                            {payment.status.charAt(0).toUpperCase() + payment.status.slice(1)}
                          </span>
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                          {formatDate(payment.created_at)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
          
          <div>
            <h2 className="text-lg font-medium mb-4">Payment Details</h2>
            {!selectedPayment ? (
              <div className="bg-white p-6 rounded-lg border border-gray-200 text-center text-gray-500">
                Select a payment to view details
              </div>
            ) : (
              <Card className="p-6">
                <div className="flex justify-between items-start mb-4">
                  <div>
                    <h3 className="text-xl font-semibold">Payment #{selectedPayment.id.slice(0, 8)}</h3>
                    <p className="text-gray-500 text-sm">
                      {selectedPayment.transaction_id ? `Transaction: ${selectedPayment.transaction_id}` : 'No transaction ID'}
                    </p>
                  </div>
                  <span className={`px-2 py-1 text-xs font-semibold rounded-full ${getStatusBadgeClass(selectedPayment.status)}`}>
                    {selectedPayment.status.charAt(0).toUpperCase() + selectedPayment.status.slice(1)}
                  </span>
                </div>
                
                <div className="space-y-4 mb-6">
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <div className="text-sm text-gray-500">Amount</div>
                      <div className="text-xl font-bold">{formatCurrency(selectedPayment.amount)}</div>
                    </div>
                    <div>
                      <div className="text-sm text-gray-500">Payment Method</div>
                      <div className="font-medium">
                        {selectedPayment.payment_method === 'card' && 'Credit/Debit Card'}
                        {selectedPayment.payment_method === 'upi' && 'UPI'}
                        {selectedPayment.payment_method === 'wallet' && 'Wallet'}
                        {selectedPayment.payment_method === 'cash' && 'Cash'}
                      </div>
                    </div>
                  </div>
                  
                  <div>
                    <div className="text-sm text-gray-500">Date & Time</div>
                    <div className="text-md mt-1 flex items-center gap-1">
                      <Calendar size={16} className="text-gray-400" />
                      {formatDate(selectedPayment.created_at)}
                    </div>
                  </div>
                  
                  <div className="pt-2 border-t border-gray-100">
                    <div className="text-sm text-gray-500 mb-2">Customer Details</div>
                    <div className="flex items-center gap-2">
                      <User size={16} className="text-gray-400" />
                      <div>
                        <div className="font-medium">{selectedPayment.rider?.full_name || 'Unknown'}</div>
                        <div className="text-sm text-gray-500">{selectedPayment.rider?.email || 'No email'}</div>
                        <div className="text-sm text-gray-500">{selectedPayment.rider?.phone || 'No phone'}</div>
                      </div>
                    </div>
                  </div>
                  
                  {selectedPayment.ride && (
                    <div className="pt-2 border-t border-gray-100">
                      <div className="text-sm text-gray-500 mb-2">Ride Details</div>
                      <div className="flex items-center gap-2 mb-2">
                        {getServiceIcon(selectedPayment.ride.service_type)}
                        <span className={`px-2 py-1 text-xs font-semibold rounded-full ${getServiceBadgeClass(selectedPayment.ride.service_type)}`}>
                          {selectedPayment.ride.service_type 
                            ? selectedPayment.ride.service_type.charAt(0).toUpperCase() + selectedPayment.ride.service_type.slice(1)
                            : 'Unknown Service'
                          }
                        </span>
                      </div>
                      <div className="text-sm">
                        <span className="font-medium">From:</span> {selectedPayment.ride.pickup_address || 'Unknown'}
                      </div>
                      <div className="text-sm">
                        <span className="font-medium">To:</span> {selectedPayment.ride.dropoff_address || 'Unknown'}
                      </div>
                    </div>
                  )}
                </div>
                
                <div className="space-x-2 flex justify-end">
                  {selectedPayment.status === 'completed' && (
                    <Button
                      variant="outline"
                      onClick={() => refundPayment(selectedPayment.id)}
                      isLoading={isProcessing}
                      disabled={isProcessing}
                    >
                      Process Refund
                    </Button>
                  )}
                  
                  {selectedPayment.status === 'failed' && (
                    <Button
                      onClick={() => retryPayment(selectedPayment.id)}
                      isLoading={isProcessing}
                      disabled={isProcessing}
                    >
                      Retry Payment
                    </Button>
                  )}
                </div>
              </Card>
            )}
          </div>
        </div>
      </div>
    </DashboardLayout>
  );
} 
