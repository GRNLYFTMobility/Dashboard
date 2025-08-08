'use client';

import React, { useState, useEffect } from 'react';
import { useParams } from 'next/navigation';
import DashboardLayout from '@/layouts/DashboardLayout';
import { supabase } from '@/lib/supabaseClient';
import { 
  MapPin, Clock, User, Car, CreditCard, 
  Phone, AlertTriangle, CheckCircle, X, Bell, Mail 
} from 'lucide-react';
import { Button } from '@/components/Button';
import { Card, CardContent } from '@/components/Card';
import { broadcastRideToDrivers, notifyRideAssignment, notifyRideStatus } from '@/services/notificationService';
import { usePermissions } from '@/hooks/usePermissions';
import BroadcastModal from './BroadcastModal';
import { useToast } from '../../../hooks/useToast';
import BroadcastStats from './BroadcastStats';
import Link from 'next/link';

type RideDetails = {
  id: string;
  status: string;
  service_type: string;
  fare: number | null;
  distance: number | null;
  duration: number | null;
  rider: {
    id: string;
    full_name: string;
    phone: string;
    email?: string;
  } | null;
  driver: {
    id: string;
    full_name: string;
    phone: string;
    vehicle?: {
      license_plate: string;
      make: string;
      model: string;
      color: string;
    } | null;
  } | null;
  pickup_address: string;
  dropoff_address: string;
  pickup_location: {
    latitude: number;
    longitude: number;
  } | null;
  dropoff_location: {
    latitude: number;
    longitude: number;
  } | null;
  created_at: string;
  updated_at: string;
  completed_at: string | null;
};

export default function RideDetailsPage() {
  const { id } = useParams();
  const [ride, setRide] = useState<RideDetails | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [isBroadcasting, setIsBroadcasting] = useState(false);
  const [broadcastCount, setBroadcastCount] = useState(0);
  const [isNotifying, setIsNotifying] = useState(false);
  const { hasPermission } = usePermissions();
  const [isBroadcastModalOpen, setIsBroadcastModalOpen] = useState(false);
  const { toast } = useToast();
  const [broadcastId, setBroadcastId] = useState<string | null>(null);

  useEffect(() => {
    fetchRideDetails();
  }, [id]);

  const fetchRideDetails = async () => {
    try {
      setIsLoading(true);
      
      const { data, error: fetchError } = await supabase
        .from('rides')
        .select(`
          id, 
          status, 
          service_type, 
          fare,
          distance,
          duration,
          rider:rider_id (
            id,
            full_name,
            phone,
            email
          ),
          driver:driver_id (
            id,
            full_name,
            phone,
            vehicle:vehicle_id (
              license_plate,
              make,
              model,
              color
            )
          ),
          pickup_address,
          dropoff_address,
          pickup_location:pickup_location_id (
            latitude,
            longitude
          ),
          dropoff_location:dropoff_location_id (
            latitude,
            longitude
          ),
          created_at,
          updated_at,
          completed_at
        `)
        .eq('id', id)
        .single();
      
      if (fetchError) throw fetchError;
      
      setRide(data as unknown as RideDetails);
    } catch (err) {
      process.env.NODE_ENV !== "production" && console.error('Error fetching ride details:', err);
      setError('Failed to load ride details. Please try again.');
    } finally {
      setIsLoading(false);
    }
  };

  const handleUpdateStatus = async (newStatus: string) => {
    try {
      const { error: updateError } = await supabase
        .from('rides')
        .update({ 
          status: newStatus,
          updated_at: new Date().toISOString(),
          ...(newStatus === 'completed' ? { completed_at: new Date().toISOString() } : {})
        })
        .eq('id', id);
      
      if (updateError) throw updateError;
      
      // Send notification for status change
      await notifyRideStatus(
        id as string, 
        newStatus as 'accepted' | 'started' | 'completed' | 'cancelled'
      );
      
      fetchRideDetails();
      toast({
        title: 'Status Updated',
        description: `Ride status has been updated to ${newStatus}`,
        type: 'success'
      });
    } catch (err) {
      process.env.NODE_ENV !== "production" && console.error('Error updating ride status:', err);
      toast({
        title: 'Update Failed',
        description: 'Failed to update ride status. Please try again.',
        type: 'error'
      });
    }
  };

  const handleBroadcastToDrivers = () => {
    if (!ride?.pickup_location) {
      toast({
        title: 'Broadcast Failed',
        description: 'Pickup location information is missing',
        type: 'error'
      });
      return;
    }
    
    // Open the broadcast modal instead of immediately broadcasting
    setIsBroadcastModalOpen(true);
  };
  
  const handleBroadcastComplete = (result: any) => {
    if (result.success) {
      setBroadcastCount(result.notifiedCount);
      if (result.broadcastId) {
        setBroadcastId(result.broadcastId);
      }
      toast({
        title: 'Broadcast Sent',
        description: `Notification sent to ${result.notifiedCount} nearby drivers`,
        type: 'success'
      });
    }
  };

  const handleNotifyDriver = async () => {
    if (!ride?.driver?.id) {
      toast({
        title: 'Notification Failed',
        description: 'No driver assigned to this ride',
        type: 'error'
      });
      return;
    }
    
    try {
      setIsNotifying(true);
      
      await notifyRideAssignment(id as string, ride.driver.id);
      
      toast({
        title: 'Notification Sent',
        description: 'Driver has been notified about this ride',
        type: 'success'
      });
    } catch (err) {
      process.env.NODE_ENV !== "production" && console.error('Error notifying driver:', err);
      toast({
        title: 'Notification Failed',
        description: 'Failed to send notification to driver',
        type: 'error'
      });
    } finally {
      setIsNotifying(false);
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'requested':
        return 'bg-yellow-100 text-yellow-800';
      case 'driver_assigned':
      case 'accepted':
        return 'bg-blue-100 text-blue-800';
      case 'arrived':
      case 'started':
        return 'bg-indigo-100 text-indigo-800';
      case 'completed':
        return 'bg-green-100 text-green-800';
      case 'cancelled':
        return 'bg-red-100 text-red-800';
      default:
        return 'bg-gray-100 text-gray-800';
    }
  };

  if (isLoading) {
    return (
      <DashboardLayout>
        <div className="py-10 text-center">
          <p>Loading ride details...</p>
        </div>
      </DashboardLayout>
    );
  }

  if (error || !ride) {
    return (
      <DashboardLayout>
        <div className="py-10 text-center">
          <AlertTriangle className="h-12 w-12 text-red-500 mx-auto mb-4" />
          <h2 className="text-xl font-semibold mb-2">Error Loading Ride</h2>
          <p className="text-gray-600">{error || 'Ride not found'}</p>
          <Link href="/rides">
            <Button className="mt-4">
              Back to Rides
            </Button>
          </Link>
        </div>
      </DashboardLayout>
    );
  }

  return (
    <DashboardLayout>
      <div className="space-y-6">
        <div className="flex justify-between items-center">
          <div>
            <h1 className="text-2xl font-bold">Ride Details</h1>
            <p className="text-gray-500">ID: {ride.id}</p>
          </div>
          <div className="flex gap-2">
            {ride.status === 'requested' && hasPermission('rides', 'edit') && (
              <Button
                variant="default"
                onClick={handleBroadcastToDrivers}
                disabled={
                  !hasPermission('notifications', 'send') || 
                  !['pending'].includes(ride.status) ||
                  isLoading
                }
              >
                <Bell className="w-4 h-4 mr-2" />
                Broadcast to Drivers
              </Button>
            )}
            
            {ride.status === 'driver_assigned' && hasPermission('rides', 'edit') && (
              <Button
                variant="default"
                onClick={handleNotifyDriver}
                disabled={
                  !hasPermission('notifications', 'send') || 
                  !ride.driver?.id ||
                  isNotifying
                }
                isLoading={isNotifying}
              >
                <Bell className="w-4 h-4 mr-2" />
                Notify Driver
              </Button>
            )}
            
            {ride.status === 'requested' && hasPermission('rides', 'edit') && (
              <Button
                variant="destructive"
                onClick={() => handleUpdateStatus('cancelled')}
              >
                <X className="h-4 w-4 mr-2" />
                Cancel Ride
              </Button>
            )}
            
            {ride.status === 'driver_assigned' && hasPermission('rides', 'edit') && (
              <Button
                variant="default"
                onClick={() => handleUpdateStatus('started')}
              >
                <CheckCircle className="h-4 w-4 mr-2" />
                Start Ride
              </Button>
            )}
            
            {ride.status === 'started' && hasPermission('rides', 'edit') && (
              <Button
                variant="default"
                onClick={() => handleUpdateStatus('completed')}
              >
                <CheckCircle className="h-4 w-4 mr-2" />
                Complete Ride
              </Button>
            )}
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Ride Summary Card */}
          <Card className="col-span-2">
            <CardContent className="p-6">
              <div className="flex justify-between items-start mb-4">
                <h2 className="text-xl font-semibold">Ride Summary</h2>
                <span className={`px-3 py-1 rounded-full text-sm font-medium ${getStatusColor(ride.status)}`}>
                  {ride.status.replace('_', ' ').charAt(0).toUpperCase() + ride.status.replace('_', ' ').slice(1)}
                </span>
              </div>
              
              <div className="space-y-4">
                <div className="flex items-start gap-3">
                  <div className="flex-shrink-0 bg-gray-100 p-2 rounded-full">
                    <MapPin className="h-5 w-5 text-gray-600" />
                  </div>
                  <div>
                    <p className="text-sm text-gray-500">Pickup Location</p>
                    <p className="font-medium">{ride.pickup_address}</p>
                    {ride.pickup_location && (
                      <p className="text-xs text-gray-500 mt-1">
                        {ride.pickup_location.latitude.toFixed(6)}, {ride.pickup_location.longitude.toFixed(6)}
                      </p>
                    )}
                  </div>
                </div>
                
                <div className="border-l-2 border-dashed border-gray-300 h-6 ml-6"></div>
                
                <div className="flex items-start gap-3">
                  <div className="flex-shrink-0 bg-gray-100 p-2 rounded-full">
                    <MapPin className="h-5 w-5 text-gray-600" />
                  </div>
                  <div>
                    <p className="text-sm text-gray-500">Dropoff Location</p>
                    <p className="font-medium">{ride.dropoff_address}</p>
                    {ride.dropoff_location && (
                      <p className="text-xs text-gray-500 mt-1">
                        {ride.dropoff_location.latitude.toFixed(6)}, {ride.dropoff_location.longitude.toFixed(6)}
                      </p>
                    )}
                  </div>
                </div>
                
                <div className="flex justify-between pt-4 mt-4 border-t border-gray-200">
                  <div>
                    <p className="text-sm text-gray-500">Service Type</p>
                    <p className="font-medium capitalize">{ride.service_type}</p>
                  </div>
                  
                  <div>
                    <p className="text-sm text-gray-500">Distance</p>
                    <p className="font-medium">{ride.distance ? `${ride.distance} km` : 'N/A'}</p>
                  </div>
                  
                  <div>
                    <p className="text-sm text-gray-500">Duration</p>
                    <p className="font-medium">{ride.duration ? `${ride.duration} min` : 'N/A'}</p>
                  </div>
                  
                  <div>
                    <p className="text-sm text-gray-500">Fare</p>
                    <p className="font-medium">{ride.fare ? `₹${ride.fare.toFixed(2)}` : 'N/A'}</p>
                  </div>
                </div>
                
                {broadcastCount > 0 && (
                  <div className="mt-4 p-3 bg-blue-50 rounded-md">
                    <p className="text-sm text-blue-700">
                      <Bell className="h-4 w-4 inline mr-1" />
                      Ride broadcast to {broadcastCount} nearby drivers
                    </p>
                  </div>
                )}
              </div>
            </CardContent>
          </Card>

          {/* Time Information Card */}
          <Card>
            <CardContent className="p-6">
              <h2 className="text-xl font-semibold mb-4">Time Information</h2>
              
              <div className="space-y-4">
                <div className="flex items-start gap-3">
                  <div className="flex-shrink-0">
                    <Clock className="h-5 w-5 text-gray-600" />
                  </div>
                  <div>
                    <p className="text-sm text-gray-500">Requested At</p>
                    <p className="font-medium">
                      {new Date(ride.created_at).toLocaleString('en-IN')}
                    </p>
                  </div>
                </div>
                
                {ride.status === 'completed' && ride.completed_at && (
                  <div className="flex items-start gap-3">
                    <div className="flex-shrink-0">
                      <Clock className="h-5 w-5 text-gray-600" />
                    </div>
                    <div>
                      <p className="text-sm text-gray-500">Completed At</p>
                      <p className="font-medium">
                        {new Date(ride.completed_at).toLocaleString('en-IN')}
                      </p>
                    </div>
                  </div>
                )}
                
                <div className="flex items-start gap-3">
                  <div className="flex-shrink-0">
                    <Clock className="h-5 w-5 text-gray-600" />
                  </div>
                  <div>
                    <p className="text-sm text-gray-500">Last Updated At</p>
                    <p className="font-medium">
                      {new Date(ride.updated_at).toLocaleString('en-IN')}
                    </p>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Rider Information Card */}
          {ride.rider && (
            <Card>
              <CardContent className="p-6">
                <h2 className="text-xl font-semibold mb-4">Rider Information</h2>
                
                <div className="space-y-4">
                  <div className="flex items-start gap-3">
                    <div className="flex-shrink-0 bg-gray-100 p-2 rounded-full">
                      <User className="h-5 w-5 text-gray-600" />
                    </div>
                    <div>
                      <p className="text-sm text-gray-500">Rider Name</p>
                      <p className="font-medium">{ride.rider.full_name}</p>
                    </div>
                  </div>
                  
                  <div className="flex items-start gap-3">
                    <div className="flex-shrink-0">
                      <Phone className="h-5 w-5 text-gray-600" />
                    </div>
                    <div>
                      <p className="text-sm text-gray-500">Phone Number</p>
                      <p className="font-medium">{ride.rider.phone}</p>
                    </div>
                  </div>
                  
                  {ride.rider.email && (
                    <div className="flex items-start gap-3">
                      <div className="flex-shrink-0">
                        <Mail className="h-5 w-5 text-gray-600" />
                      </div>
                      <div>
                        <p className="text-sm text-gray-500">Email</p>
                        <p className="font-medium">{ride.rider.email}</p>
                      </div>
                    </div>
                  )}
                </div>
              </CardContent>
            </Card>
          )}

          {/* Driver Information Card */}
          {ride.driver ? (
            <Card>
              <CardContent className="p-6">
                <h2 className="text-xl font-semibold mb-4">Driver Information</h2>
                
                <div className="space-y-4">
                  <div className="flex items-start gap-3">
                    <div className="flex-shrink-0 bg-gray-100 p-2 rounded-full">
                      <User className="h-5 w-5 text-gray-600" />
                    </div>
                    <div>
                      <p className="text-sm text-gray-500">Driver Name</p>
                      <p className="font-medium">{ride.driver.full_name}</p>
                    </div>
                  </div>
                  
                  <div className="flex items-start gap-3">
                    <div className="flex-shrink-0">
                      <Phone className="h-5 w-5 text-gray-600" />
                    </div>
                    <div>
                      <p className="text-sm text-gray-500">Phone Number</p>
                      <p className="font-medium">{ride.driver.phone}</p>
                    </div>
                  </div>
                  
                  {ride.driver.vehicle && (
                    <div className="flex items-start gap-3">
                      <div className="flex-shrink-0">
                        <Car className="h-5 w-5 text-gray-600" />
                      </div>
                      <div>
                        <p className="text-sm text-gray-500">Vehicle Information</p>
                        <p className="font-medium">
                          {ride.driver.vehicle.color} {ride.driver.vehicle.make} {ride.driver.vehicle.model}
                        </p>
                        <p className="text-sm text-gray-500 mt-1">
                          License Plate: {ride.driver.vehicle.license_plate}
                        </p>
                      </div>
                    </div>
                  )}
                </div>
              </CardContent>
            </Card>
          ) : (
            <div className="col-span-1">
              <Card>
                <CardContent className="p-6">
                  <h2 className="text-xl font-semibold mb-4">Driver Information</h2>
                  <div className="py-8 text-center text-gray-500">
                    <Car className="h-10 w-10 text-gray-300 mx-auto mb-2" />
                    <p>No driver assigned yet</p>
                  </div>
                </CardContent>
              </Card>
            </div>
          )}

          {/* Payment Information Card (if applicable) */}
          {ride.status === 'completed' && ride.fare && (
            <Card>
              <CardContent className="p-6">
                <h2 className="text-xl font-semibold mb-4">Payment Information</h2>
                
                <div className="space-y-4">
                  <div className="flex items-start gap-3">
                    <div className="flex-shrink-0">
                      <CreditCard className="h-5 w-5 text-gray-600" />
                    </div>
                    <div>
                      <p className="text-sm text-gray-500">Payment Method</p>
                      <p className="font-medium">Cash</p>
                    </div>
                  </div>
                  
                  <div className="flex items-start gap-3">
                    <div className="flex-shrink-0">
                      <CreditCard className="h-5 w-5 text-gray-600" />
                    </div>
                    <div>
                      <p className="text-sm text-gray-500">Payment Status</p>
                      <p className="font-medium">
                        <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-green-100 text-green-800">
                          Paid
                        </span>
                      </p>
                    </div>
                  </div>
                  
                  <div className="flex items-start gap-3">
                    <div className="flex-shrink-0">
                      <CreditCard className="h-5 w-5 text-gray-600" />
                    </div>
                    <div>
                      <p className="text-sm text-gray-500">Total Fare</p>
                      <p className="font-medium text-lg">₹{ride.fare.toFixed(2)}</p>
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>
          )}
        </div>

        {/* Add the broadcast modal component */}
        {ride && ride.pickup_location && (
          <BroadcastModal
            isOpen={isBroadcastModalOpen}
            onClose={() => setIsBroadcastModalOpen(false)}
            rideId={id as string}
            pickupLatitude={ride.pickup_location.latitude}
            pickupLongitude={ride.pickup_location.longitude}
            onBroadcastComplete={handleBroadcastComplete}
          />
        )}

        {/* Add broadcast statistics if a broadcast has been sent */}
        {broadcastId && (
          <BroadcastStats broadcastId={broadcastId} />
        )}
      </div>
    </DashboardLayout>
  );
} 