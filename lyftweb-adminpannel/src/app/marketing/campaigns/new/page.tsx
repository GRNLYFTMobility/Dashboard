'use client';

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '../../../../hooks/useAuth';
import DashboardLayout from '../../../../layouts/DashboardLayout';
import { Card, CardContent } from '../../../../components/Card';
import { Button } from '../../../../components/Button';
import { Input } from '../../../../components/Input';
import { 
  Megaphone, 
  ArrowLeft,
  Calendar,
  Users,
  Target,
  DollarSign
} from 'lucide-react';

// Types for campaign form
type CampaignFormData = {
  name: string;
  description: string;
  campaign_type_id: string;
  target_audience: 'rider' | 'driver' | 'both';
  start_date: string;
  end_date: string;
  budget: string;
  expected_reach: string;
};

// Mock campaign types for the form
const CAMPAIGN_TYPES = [
  { id: 'type-001', name: 'promo_based', description: 'Campaigns offering promotional discounts' },
  { id: 'type-002', name: 'referral', description: 'Referral rewards campaigns' },
  { id: 'type-003', name: 'notification', description: 'Notification-driven campaigns' }
];

export default function NewCampaignPage() {
  const { user } = useAuth();
  const router = useRouter();
  
  // Initial form state
  const [formData, setFormData] = useState<CampaignFormData>({
    name: '',
    description: '',
    campaign_type_id: '',
    target_audience: 'both',
    start_date: '',
    end_date: '',
    budget: '',
    expected_reach: ''
  });
  
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  
  // For date inputs, ensure today is the minimum date
  const today = new Date().toISOString().split('T')[0];
  
  // Handle input changes
  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => {
    const { name, value } = e.target;
    setFormData({
      ...formData,
      [name]: value
    });
    
    // Clear error when field is modified
    if (errors[name]) {
      setErrors({
        ...errors,
        [name]: ''
      });
    }
  };
  
  // Form validation
  const validateForm = (): boolean => {
    const newErrors: Record<string, string> = {};
    
    if (!formData.name.trim()) {
      newErrors.name = 'Campaign name is required';
    }
    
    if (!formData.campaign_type_id) {
      newErrors.campaign_type_id = 'Campaign type is required';
    }
    
    if (!formData.start_date) {
      newErrors.start_date = 'Start date is required';
    }
    
    if (!formData.end_date) {
      newErrors.end_date = 'End date is required';
    } else if (formData.start_date && new Date(formData.end_date) <= new Date(formData.start_date)) {
      newErrors.end_date = 'End date must be after start date';
    }
    
    if (formData.budget && isNaN(parseFloat(formData.budget))) {
      newErrors.budget = 'Budget must be a number';
    }
    
    if (formData.expected_reach && isNaN(parseInt(formData.expected_reach))) {
      newErrors.expected_reach = 'Expected reach must be a number';
    }
    
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };
  
  // Handle form submission
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!validateForm()) {
      return;
    }
    
    setIsSubmitting(true);
    
    try {
      // In a real app, we would send this to the API
      // const response = await fetch('/api/marketing/campaigns', {
      //   method: 'POST',
      //   headers: {
      //     'Content-Type': 'application/json',
      //     'x-user-id': user?.id || ''
      //   },
      //   body: JSON.stringify({
      //     ...formData,
      //     budget: formData.budget ? parseFloat(formData.budget) : null,
      //     expected_reach: formData.expected_reach ? parseInt(formData.expected_reach) : null,
      //     created_by: user?.id || 'unknown'
      //   })
      // });
      
      // const data = await response.json();
      
      // if (!response.ok) {
      //   throw new Error(data.error || 'Failed to create campaign');
      // }
      
      // For now, just simulate a successful creation
      
      
      // Redirect to campaigns list
      router.push('/marketing/campaigns');
    } catch (error) {
        if (process.env.NODE_ENV !== "production") {
          console.error('Error creating campaign:', error);
        }
      setErrors({
        ...errors,
        submit: (error as Error).message
      });
    } finally {
      setIsSubmitting(false);
    }
  };
  
  // Handle cancel
  const handleCancel = () => {
    router.push('/marketing/campaigns');
  };
  
  return (
    <DashboardLayout>
      <div className="space-y-6">
        <div className="flex items-center">
          <Button
            variant="ghost"
            onClick={handleCancel}
            className="mr-4"
          >
            <ArrowLeft className="h-4 w-4 mr-2" />
            Back
          </Button>
          <div>
            <h1 className="text-2xl font-bold">Create New Campaign</h1>
            <p className="text-gray-500">Set up a new marketing campaign for drivers or riders</p>
          </div>
        </div>

        <Card>
          <CardContent className="pt-6">
            <form onSubmit={handleSubmit} className="space-y-6">
              {/* Campaign Details Section */}
              <div className="space-y-4">
                <div className="flex items-center mb-4">
                  <Megaphone className="h-5 w-5 mr-2 text-primary-600" />
                  <h2 className="text-xl font-semibold">Campaign Details</h2>
                </div>
                
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label htmlFor="name" className="block text-sm font-medium mb-1">
                      Campaign Name <span className="text-red-500">*</span>
                    </label>
                    <Input
                      id="name"
                      name="name"
                      value={formData.name}
                      onChange={handleChange}
                      className={errors.name ? 'border-red-500' : ''}
                    />
                    {errors.name && (
                      <p className="text-red-500 text-xs mt-1">{errors.name}</p>
                    )}
                  </div>
                  
                  <div>
                    <label htmlFor="campaign_type_id" className="block text-sm font-medium mb-1">
                      Campaign Type <span className="text-red-500">*</span>
                    </label>
                    <select
                      id="campaign_type_id"
                      name="campaign_type_id"
                      value={formData.campaign_type_id}
                      onChange={handleChange}
                      className={`w-full rounded-md border ${errors.campaign_type_id ? 'border-red-500' : 'border-gray-300'} p-2`}
                    >
                      <option value="">Select Campaign Type</option>
                      {CAMPAIGN_TYPES.map(type => (
                        <option key={type.id} value={type.id}>
                          {type.name.replace('_', ' ')} - {type.description}
                        </option>
                      ))}
                    </select>
                    {errors.campaign_type_id && (
                      <p className="text-red-500 text-xs mt-1">{errors.campaign_type_id}</p>
                    )}
                  </div>
                </div>
                
                <div>
                  <label htmlFor="description" className="block text-sm font-medium mb-1">
                    Campaign Description
                  </label>
                  <textarea
                    id="description"
                    name="description"
                    value={formData.description}
                    onChange={handleChange}
                    rows={3}
                    className="w-full rounded-md border border-gray-300 p-2"
                  />
                </div>
              </div>
              
              {/* Targeting Section */}
              <div className="space-y-4 pt-4 border-t border-gray-200">
                <div className="flex items-center mb-4">
                  <Target className="h-5 w-5 mr-2 text-primary-600" />
                  <h2 className="text-xl font-semibold">Target Audience</h2>
                </div>
                
                <div>
                  <label htmlFor="target_audience" className="block text-sm font-medium mb-1">
                    Who should see this campaign? <span className="text-red-500">*</span>
                  </label>
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mt-2">
                    <div>
                      <input
                        type="radio"
                        id="target_riders"
                        name="target_audience"
                        value="rider"
                        checked={formData.target_audience === 'rider'}
                        onChange={handleChange}
                        className="mr-2"
                      />
                      <label htmlFor="target_riders" className="flex items-center">
                        <Users className="h-4 w-4 mr-2 text-blue-600" />
                        Riders Only
                      </label>
                    </div>
                    
                    <div>
                      <input
                        type="radio"
                        id="target_drivers"
                        name="target_audience"
                        value="driver"
                        checked={formData.target_audience === 'driver'}
                        onChange={handleChange}
                        className="mr-2"
                      />
                      <label htmlFor="target_drivers" className="flex items-center">
                        <Users className="h-4 w-4 mr-2 text-green-600" />
                        Drivers Only
                      </label>
                    </div>
                    
                    <div>
                      <input
                        type="radio"
                        id="target_both"
                        name="target_audience"
                        value="both"
                        checked={formData.target_audience === 'both'}
                        onChange={handleChange}
                        className="mr-2"
                      />
                      <label htmlFor="target_both" className="flex items-center">
                        <Users className="h-4 w-4 mr-2 text-purple-600" />
                        Both Riders and Drivers
                      </label>
                    </div>
                  </div>
                </div>
                
                <div className="pt-2">
                  <p className="text-sm text-gray-500 mb-2">You'll be able to add detailed targeting criteria after creating the campaign.</p>
                </div>
              </div>
              
              {/* Schedule Section */}
              <div className="space-y-4 pt-4 border-t border-gray-200">
                <div className="flex items-center mb-4">
                  <Calendar className="h-5 w-5 mr-2 text-primary-600" />
                  <h2 className="text-xl font-semibold">Campaign Schedule</h2>
                </div>
                
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label htmlFor="start_date" className="block text-sm font-medium mb-1">
                      Start Date <span className="text-red-500">*</span>
                    </label>
                    <Input
                      id="start_date"
                      name="start_date"
                      type="date"
                      min={today}
                      value={formData.start_date}
                      onChange={handleChange}
                      className={errors.start_date ? 'border-red-500' : ''}
                    />
                    {errors.start_date && (
                      <p className="text-red-500 text-xs mt-1">{errors.start_date}</p>
                    )}
                  </div>
                  
                  <div>
                    <label htmlFor="end_date" className="block text-sm font-medium mb-1">
                      End Date <span className="text-red-500">*</span>
                    </label>
                    <Input
                      id="end_date"
                      name="end_date"
                      type="date"
                      min={today}
                      value={formData.end_date}
                      onChange={handleChange}
                      className={errors.end_date ? 'border-red-500' : ''}
                    />
                    {errors.end_date && (
                      <p className="text-red-500 text-xs mt-1">{errors.end_date}</p>
                    )}
                  </div>
                </div>
              </div>
              
              {/* Budget Section */}
              <div className="space-y-4 pt-4 border-t border-gray-200">
                <div className="flex items-center mb-4">
                  <DollarSign className="h-5 w-5 mr-2 text-primary-600" />
                  <h2 className="text-xl font-semibold">Budget & Goals</h2>
                </div>
                
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label htmlFor="budget" className="block text-sm font-medium mb-1">
                      Budget (₹)
                    </label>
                    <Input
                      id="budget"
                      name="budget"
                      type="number"
                      placeholder="e.g., 50000"
                      value={formData.budget}
                      onChange={handleChange}
                      className={errors.budget ? 'border-red-500' : ''}
                    />
                    {errors.budget && (
                      <p className="text-red-500 text-xs mt-1">{errors.budget}</p>
                    )}
                    <p className="text-xs text-gray-500 mt-1">Leave blank if not applicable</p>
                  </div>
                  
                  <div>
                    <label htmlFor="expected_reach" className="block text-sm font-medium mb-1">
                      Expected Reach
                    </label>
                    <Input
                      id="expected_reach"
                      name="expected_reach"
                      type="number"
                      placeholder="e.g., 10000"
                      value={formData.expected_reach}
                      onChange={handleChange}
                      className={errors.expected_reach ? 'border-red-500' : ''}
                    />
                    {errors.expected_reach && (
                      <p className="text-red-500 text-xs mt-1">{errors.expected_reach}</p>
                    )}
                    <p className="text-xs text-gray-500 mt-1">Estimated number of users you expect to reach</p>
                  </div>
                </div>
              </div>
              
              {/* Submit error */}
              {errors.submit && (
                <div className="bg-red-50 p-4 rounded-md">
                  <p className="text-red-500">{errors.submit}</p>
                </div>
              )}
              
              {/* Form Actions */}
              <div className="flex justify-end space-x-4 pt-4 border-t border-gray-200">
                <Button
                  type="button"
                  variant="outline"
                  onClick={handleCancel}
                  disabled={isSubmitting}
                >
                  Cancel
                </Button>
                <Button
                  type="submit"
                  disabled={isSubmitting}
                >
                  {isSubmitting ? "Creating..." : "Create Campaign"}
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>
      </div>
    </DashboardLayout>
  );
} 
