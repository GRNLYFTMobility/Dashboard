'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import DashboardLayout from '../../../layouts/DashboardLayout';
import PageHeader from '@/components/PageHeader';
import { Card } from '../../../components/Card';
import { Button } from '../../../components/Button';
import { Input } from '../../../components/Input';
import { 
  ToggleLeft, 
  Save, 
  Globe, 
  Clock, 
  DollarSign, 
  Percent,
  MapPin,
  Users
} from 'lucide-react';
import { toast } from 'react-hot-toast';

export default function SystemPreferencesPage() {
  const router = useRouter();
  
  // State for system preferences
  const [preferences, setPreferences] = useState({
    defaultTimezone: 'Asia/Kolkata',
    defaultCurrency: 'INR',
    defaultLanguage: 'en-IN',
    baseUrl: 'https://api.lyftindia.com',
    mapProvider: 'Google Maps',
    serviceRadius: '50',
    serviceTax: '5',
    platformFee: '2',
    maxDriversPerRequest: '3',
    driverWaitTime: '5',
    cancellationChargePercent: '10',
    supportEmail: 'support@lyftindia.com',
    supportPhone: '+91 1234567890'
  });
  
  // State for loading state
  const [isLoading, setIsLoading] = useState(false);
  
  // Handle input change
  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    const { name, value } = e.target;
    setPreferences(prev => ({
      ...prev,
      [name]: value
    }));
  };
  
  // Handle form submission
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    
    try {
      // Here would normally be an API call to save the settings
      // For now, we'll just simulate a successful save
      await new Promise(resolve => setTimeout(resolve, 800));
      
      toast.success('System preferences saved successfully');
    } catch (error) {
      toast.error('Failed to save preferences');
      console.error('Error saving preferences:', error);
    } finally {
      setIsLoading(false);
    }
  };
  
  return (
    <DashboardLayout>
      <div className="space-y-6">
        <PageHeader
          title="System Preferences"
          description="Configure general system settings for the Lyft India platform"
          icon={<ToggleLeft size={28} />}
        />
        
        <form onSubmit={handleSubmit}>
          <div className="space-y-6">
            {/* Regional Settings */}
            <Card className="p-6">
              <h2 className="text-lg font-medium text-gray-900 mb-4">Regional Settings</h2>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Default Timezone
                  </label>
                  <div className="flex items-center">
                    <Clock size={18} className="text-gray-400 mr-2" />
                    <select
                      name="defaultTimezone"
                      value={preferences.defaultTimezone}
                      onChange={handleChange}
                      className="w-full rounded-md border border-gray-300 p-2 text-sm focus:ring-primary-500 focus:border-primary-500"
                    >
                      <option value="Asia/Kolkata">Asia/Kolkata (IST)</option>
                      <option value="Asia/Dubai">Asia/Dubai (GST)</option>
                      <option value="Asia/Singapore">Asia/Singapore (SGT)</option>
                      <option value="UTC">UTC</option>
                    </select>
                  </div>
                </div>
                
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Default Currency
                  </label>
                  <div className="flex items-center">
                    <DollarSign size={18} className="text-gray-400 mr-2" />
                    <select
                      name="defaultCurrency"
                      value={preferences.defaultCurrency}
                      onChange={handleChange}
                      className="w-full rounded-md border border-gray-300 p-2 text-sm focus:ring-primary-500 focus:border-primary-500"
                    >
                      <option value="INR">Indian Rupee (₹)</option>
                      <option value="USD">US Dollar ($)</option>
                      <option value="EUR">Euro (€)</option>
                      <option value="GBP">British Pound (£)</option>
                    </select>
                  </div>
                </div>
                
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Default Language
                  </label>
                  <div className="flex items-center">
                    <Globe size={18} className="text-gray-400 mr-2" />
                    <select
                      name="defaultLanguage"
                      value={preferences.defaultLanguage}
                      onChange={handleChange}
                      className="w-full rounded-md border border-gray-300 p-2 text-sm focus:ring-primary-500 focus:border-primary-500"
                    >
                      <option value="en-IN">English (India)</option>
                      <option value="hi-IN">Hindi</option>
                      <option value="bn-IN">Bengali</option>
                      <option value="ta-IN">Tamil</option>
                      <option value="te-IN">Telugu</option>
                    </select>
                  </div>
                </div>
                
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    API Base URL
                  </label>
                  <Input
                    name="baseUrl"
                    value={preferences.baseUrl}
                    onChange={handleChange}
                    placeholder="https://api.example.com"
                  />
                </div>
              </div>
            </Card>
            
            {/* Service Settings */}
            <Card className="p-6">
              <h2 className="text-lg font-medium text-gray-900 mb-4">Service Settings</h2>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Map Provider
                  </label>
                  <div className="flex items-center">
                    <MapPin size={18} className="text-gray-400 mr-2" />
                    <select
                      name="mapProvider"
                      value={preferences.mapProvider}
                      onChange={handleChange}
                      className="w-full rounded-md border border-gray-300 p-2 text-sm focus:ring-primary-500 focus:border-primary-500"
                    >
                      <option value="Google Maps">Google Maps</option>
                      <option value="Mapbox">Mapbox</option>
                      <option value="OpenStreetMap">OpenStreetMap</option>
                    </select>
                  </div>
                </div>
                
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Service Radius (km)
                  </label>
                  <Input
                    type="number"
                    name="serviceRadius"
                    value={preferences.serviceRadius}
                    onChange={handleChange}
                    placeholder="50"
                    min="1"
                  />
                </div>
                
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Service Tax (%)
                  </label>
                  <div className="flex items-center">
                    <Percent size={18} className="text-gray-400 mr-2" />
                    <Input
                      type="number"
                      name="serviceTax"
                      value={preferences.serviceTax}
                      onChange={handleChange}
                      placeholder="5"
                      min="0"
                      max="100"
                    />
                  </div>
                </div>
                
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Platform Fee (%)
                  </label>
                  <div className="flex items-center">
                    <Percent size={18} className="text-gray-400 mr-2" />
                    <Input
                      type="number"
                      name="platformFee"
                      value={preferences.platformFee}
                      onChange={handleChange}
                      placeholder="2"
                      min="0"
                      max="100"
                    />
                  </div>
                </div>
              </div>
            </Card>
            
            {/* Driver & Ride Settings */}
            <Card className="p-6">
              <h2 className="text-lg font-medium text-gray-900 mb-4">Driver & Ride Settings</h2>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Max Drivers Per Request
                  </label>
                  <div className="flex items-center">
                    <Users size={18} className="text-gray-400 mr-2" />
                    <Input
                      type="number"
                      name="maxDriversPerRequest"
                      value={preferences.maxDriversPerRequest}
                      onChange={handleChange}
                      placeholder="3"
                      min="1"
                    />
                  </div>
                </div>
                
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Driver Wait Time (minutes)
                  </label>
                  <div className="flex items-center">
                    <Clock size={18} className="text-gray-400 mr-2" />
                    <Input
                      type="number"
                      name="driverWaitTime"
                      value={preferences.driverWaitTime}
                      onChange={handleChange}
                      placeholder="5"
                      min="1"
                    />
                  </div>
                </div>
                
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Cancellation Charge (%)
                  </label>
                  <div className="flex items-center">
                    <Percent size={18} className="text-gray-400 mr-2" />
                    <Input
                      type="number"
                      name="cancellationChargePercent"
                      value={preferences.cancellationChargePercent}
                      onChange={handleChange}
                      placeholder="10"
                      min="0"
                      max="100"
                    />
                  </div>
                </div>
              </div>
            </Card>
            
            {/* Contact Information */}
            <Card className="p-6">
              <h2 className="text-lg font-medium text-gray-900 mb-4">Contact Information</h2>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Support Email
                  </label>
                  <Input
                    type="email"
                    name="supportEmail"
                    value={preferences.supportEmail}
                    onChange={handleChange}
                    placeholder="support@example.com"
                  />
                </div>
                
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Support Phone
                  </label>
                  <Input
                    type="tel"
                    name="supportPhone"
                    value={preferences.supportPhone}
                    onChange={handleChange}
                    placeholder="+91 1234567890"
                  />
                </div>
              </div>
            </Card>
            
            {/* Form Actions */}
            <div className="flex justify-end">
              <Button
                type="button"
                variant="outline"
                onClick={() => router.back()}
                className="mr-2"
              >
                Cancel
              </Button>
              <Button
                type="submit"
                isLoading={isLoading}
              >
                <Save size={18} className="mr-2" />
                Save Preferences
              </Button>
            </div>
          </div>
        </form>
      </div>
    </DashboardLayout>
  );
} 
