'use client';

import React, { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useRequireAuth } from '../../../hooks/useAuth';
import DashboardLayout from '../../../layouts/DashboardLayout';
import { Card, CardHeader, CardTitle, CardContent } from '../../../components/Card';
import { Button } from '../../../components/Button';
import { Input } from '../../../components/Input';
import { useToast } from '../../../hooks/useToast';
import { 
  Megaphone, 
  Plus, 
  Search, 
  Edit, 
  Trash2, 
  CheckCircle, 
  XCircle, 
  PauseCircle,
  Calendar, 
  Users,
  BarChart4,
  Clock,
  Zap
} from 'lucide-react';
import { formatDate, formatCurrency } from '../../../utils/formatters';

// Types for marketing campaigns
type CampaignType = {
  id: string;
  name: string;
  description: string | null;
  is_active: boolean;
};

type MarketingCampaign = {
  id: string;
  name: string;
  description: string | null;
  campaign_type_id: string;
  campaign_type?: CampaignType;
  target_audience: 'rider' | 'driver' | 'both';
  start_date: string;
  end_date: string;
  is_active: boolean;
  status: 'draft' | 'scheduled' | 'active' | 'paused' | 'completed' | 'cancelled';
  budget: number | null;
  expected_reach: number | null;
  created_at: string;
  updated_at: string;
};

// Mock data for marketing campaigns
const MOCK_CAMPAIGNS: MarketingCampaign[] = [
  {
    id: 'cam-001',
    name: 'Summer Discount',
    description: 'Special discounts for summer season',
    campaign_type_id: 'type-001',
    campaign_type: { 
      id: 'type-001', 
      name: 'promo_based', 
      description: 'Campaigns offering promotional discounts',
      is_active: true 
    },
    target_audience: 'both',
    start_date: '2023-06-01T00:00:00',
    end_date: '2023-08-31T23:59:59',
    is_active: true,
    status: 'active',
    budget: 50000,
    expected_reach: 10000,
    created_at: '2023-05-15T10:30:00',
    updated_at: '2023-05-15T10:30:00'
  },
  {
    id: 'cam-002',
    name: 'Driver Referral Program',
    description: 'Incentivize drivers to refer new drivers',
    campaign_type_id: 'type-002',
    campaign_type: { 
      id: 'type-002', 
      name: 'referral', 
      description: 'Referral rewards campaigns',
      is_active: true 
    },
    target_audience: 'driver',
    start_date: '2023-05-01T00:00:00',
    end_date: '2023-07-31T23:59:59',
    is_active: true,
    status: 'active',
    budget: 100000,
    expected_reach: 5000,
    created_at: '2023-04-20T14:45:00',
    updated_at: '2023-04-20T14:45:00'
  },
  {
    id: 'cam-003',
    name: 'Weekend Flash Deals',
    description: 'Special flash deals for weekend rides',
    campaign_type_id: 'type-001',
    campaign_type: { 
      id: 'type-001', 
      name: 'promo_based', 
      description: 'Campaigns offering promotional discounts',
      is_active: true 
    },
    target_audience: 'rider',
    start_date: '2023-07-01T00:00:00',
    end_date: '2023-09-30T23:59:59',
    is_active: false,
    status: 'scheduled',
    budget: 75000,
    expected_reach: 20000,
    created_at: '2023-05-25T09:15:00',
    updated_at: '2023-05-25T09:15:00'
  },
  {
    id: 'cam-004',
    name: 'New Year Campaign',
    description: 'Special offers for the new year',
    campaign_type_id: 'type-003',
    campaign_type: { 
      id: 'type-003', 
      name: 'notification', 
      description: 'Notification-driven campaigns',
      is_active: true 
    },
    target_audience: 'both',
    start_date: '2022-12-15T00:00:00',
    end_date: '2023-01-15T23:59:59',
    is_active: false,
    status: 'completed',
    budget: 80000,
    expected_reach: 25000,
    created_at: '2022-11-30T11:00:00',
    updated_at: '2023-01-16T10:00:00'
  }
];

// Helper function to get status badge
function getStatusBadge(status: MarketingCampaign['status']) {
  switch(status) {
    case 'active':
      return (
        <div className="flex items-center space-x-1">
          <CheckCircle className="h-4 w-4 text-green-500" />
          <span className="text-green-700">Active</span>
        </div>
      );
    case 'scheduled':
      return (
        <div className="flex items-center space-x-1">
          <Calendar className="h-4 w-4 text-blue-500" />
          <span className="text-blue-700">Scheduled</span>
        </div>
      );
    case 'paused':
      return (
        <div className="flex items-center space-x-1">
          <PauseCircle className="h-4 w-4 text-amber-500" />
          <span className="text-amber-700">Paused</span>
        </div>
      );
    case 'completed':
      return (
        <div className="flex items-center space-x-1">
          <CheckCircle className="h-4 w-4 text-gray-500" />
          <span className="text-gray-700">Completed</span>
        </div>
      );
    case 'cancelled':
      return (
        <div className="flex items-center space-x-1">
          <XCircle className="h-4 w-4 text-red-500" />
          <span className="text-red-700">Cancelled</span>
        </div>
      );
    default:
      return (
        <div className="flex items-center space-x-1">
          <Clock className="h-4 w-4 text-gray-500" />
          <span className="text-gray-700">Draft</span>
        </div>
      );
  }
}

// Helper function to get audience badge
function getAudienceBadge(audience: MarketingCampaign['target_audience']) {
  switch(audience) {
    case 'rider':
      return (
        <div className="flex items-center px-2 py-1 rounded-full bg-blue-100 text-blue-800 text-xs">
          <Users className="h-3 w-3 mr-1" />
          Riders
        </div>
      );
    case 'driver':
      return (
        <div className="flex items-center px-2 py-1 rounded-full bg-green-100 text-green-800 text-xs">
          <Users className="h-3 w-3 mr-1" />
          Drivers
        </div>
      );
    case 'both':
      return (
        <div className="flex items-center px-2 py-1 rounded-full bg-purple-100 text-purple-800 text-xs">
          <Users className="h-3 w-3 mr-1" />
          All Users
        </div>
      );
    default:
      return null;
  }
}

export default function MarketingCampaignsPage() {
  const auth = useRequireAuth();
  const router = useRouter();
  const { toast } = useToast();
  
  const [campaigns, setCampaigns] = useState<MarketingCampaign[]>(MOCK_CAMPAIGNS);
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [audienceFilter, setAudienceFilter] = useState<string>('all');
  const [isLoading, setIsLoading] = useState(false);
  
  useEffect(() => {
    fetchCampaigns();
  }, []);
  
  // Function to fetch campaigns from the API
  const fetchCampaigns = async () => {
    // In a real app, we would fetch campaigns from the backend
    // For now, we're using mock data
    setIsLoading(true);
    try {
      // const response = await fetch('/api/marketing/campaigns');
      // const data = await response.json();
      // setCampaigns(data.campaigns);
      
      // Using mock data instead
      setCampaigns(MOCK_CAMPAIGNS);
    } catch (error) {
        if (process.env.NODE_ENV !== "production") {
          console.error('Error fetching campaigns:', error);
        }
      toast({
        title: 'Error',
        description: 'Failed to fetch marketing campaigns',
        type: 'error'
      });
    } finally {
      setIsLoading(false);
    }
  };
  
  // Filter campaigns based on search, status, and audience
  const filteredCampaigns = campaigns.filter(campaign => {
    const matchesSearch = !searchTerm || 
      campaign.name.toLowerCase().includes(searchTerm.toLowerCase()) || 
      (campaign.description && campaign.description.toLowerCase().includes(searchTerm.toLowerCase()));
    
    const matchesStatus = statusFilter === 'all' || campaign.status === statusFilter;
    
    const matchesAudience = audienceFilter === 'all' || campaign.target_audience === audienceFilter;
    
    return matchesSearch && matchesStatus && matchesAudience;
  });
  
  // Handle creating a new campaign
  const handleCreateCampaign = () => {
    router.push('/marketing/campaigns/new');
  };
  
  // Handle editing a campaign
  const handleEditCampaign = (id: string) => {
    router.push(`/marketing/campaigns/${id}/edit`);
  };
  
  // Handle viewing campaign details
  const handleViewCampaign = (id: string) => {
    router.push(`/marketing/campaigns/${id}`);
  };
  
  if (auth.isLoading) {
    return <div>Loading...</div>;
  }
  
  // Calculate summary stats
  const activeCampaigns = campaigns.filter(c => c.status === 'active').length;
  const scheduledCampaigns = campaigns.filter(c => c.status === 'scheduled').length;
  const completedCampaigns = campaigns.filter(c => c.status === 'completed').length;
  const totalBudget = campaigns.reduce((sum, c) => sum + (c.budget || 0), 0);
  
  return (
    <DashboardLayout>
      <div className="space-y-6">
        <div className="flex justify-between items-center">
          <div>
            <h1 className="text-2xl font-bold">Marketing Campaigns</h1>
            <p className="text-gray-500">Create and manage marketing campaigns for drivers and riders</p>
          </div>
          <Button onClick={handleCreateCampaign}>
            <Plus className="h-4 w-4 mr-2" />
            New Campaign
          </Button>
        </div>

        {/* Stats Cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          <Card className="p-4">
            <div className="flex items-center gap-4">
              <div className="bg-blue-100 p-3 rounded-md">
                <Zap className="h-6 w-6 text-blue-600" />
              </div>
              <div>
                <p className="text-sm text-gray-500">Active Campaigns</p>
                <p className="text-xl font-semibold">{activeCampaigns}</p>
              </div>
            </div>
          </Card>
          
          <Card className="p-4">
            <div className="flex items-center gap-4">
              <div className="bg-amber-100 p-3 rounded-md">
                <Calendar className="h-6 w-6 text-amber-600" />
              </div>
              <div>
                <p className="text-sm text-gray-500">Scheduled</p>
                <p className="text-xl font-semibold">{scheduledCampaigns}</p>
              </div>
            </div>
          </Card>
          
          <Card className="p-4">
            <div className="flex items-center gap-4">
              <div className="bg-green-100 p-3 rounded-md">
                <CheckCircle className="h-6 w-6 text-green-600" />
              </div>
              <div>
                <p className="text-sm text-gray-500">Completed</p>
                <p className="text-xl font-semibold">{completedCampaigns}</p>
              </div>
            </div>
          </Card>
          
          <Card className="p-4">
            <div className="flex items-center gap-4">
              <div className="bg-purple-100 p-3 rounded-md">
                <BarChart4 className="h-6 w-6 text-purple-600" />
              </div>
              <div>
                <p className="text-sm text-gray-500">Total Budget</p>
                <p className="text-xl font-semibold">₹{totalBudget.toLocaleString()}</p>
              </div>
            </div>
          </Card>
        </div>

        {/* Campaigns Table */}
        <Card>
          <CardHeader className="pb-3">
            <CardTitle>All Campaigns</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="mb-6 flex flex-col sm:flex-row justify-between gap-4">
              <div className="relative w-full sm:w-1/3">
                <Input
                  placeholder="Search campaigns..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="pl-10"
                />
                <Search className="h-4 w-4 absolute left-3 top-3 text-gray-400" />
              </div>
              
              <div className="flex gap-2">
                <select
                  className="rounded-md border border-gray-300 p-2 text-sm"
                  value={statusFilter}
                  onChange={(e) => setStatusFilter(e.target.value)}
                >
                  <option value="all">All Status</option>
                  <option value="active">Active</option>
                  <option value="scheduled">Scheduled</option>
                  <option value="paused">Paused</option>
                  <option value="completed">Completed</option>
                  <option value="cancelled">Cancelled</option>
                </select>
                
                <select
                  className="rounded-md border border-gray-300 p-2 text-sm"
                  value={audienceFilter}
                  onChange={(e) => setAudienceFilter(e.target.value)}
                >
                  <option value="all">All Audiences</option>
                  <option value="rider">Riders</option>
                  <option value="driver">Drivers</option>
                  <option value="both">Both</option>
                </select>
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-gray-200">
                    <th className="text-left py-3 px-4 font-medium text-gray-500">Campaign</th>
                    <th className="text-left py-3 px-4 font-medium text-gray-500">Type</th>
                    <th className="text-left py-3 px-4 font-medium text-gray-500">Audience</th>
                    <th className="text-left py-3 px-4 font-medium text-gray-500">Duration</th>
                    <th className="text-left py-3 px-4 font-medium text-gray-500">Budget</th>
                    <th className="text-left py-3 px-4 font-medium text-gray-500">Status</th>
                    <th className="text-right py-3 px-4 font-medium text-gray-500">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {isLoading ? (
                    <tr>
                      <td colSpan={7} className="py-8 text-center text-gray-500">
                        Loading campaigns...
                      </td>
                    </tr>
                  ) : filteredCampaigns.length === 0 ? (
                    <tr>
                      <td colSpan={7} className="py-8 text-center text-gray-500">
                        No campaigns found matching the filters
                      </td>
                    </tr>
                  ) : (
                    filteredCampaigns.map((campaign) => (
                      <tr 
                        key={campaign.id} 
                        className="border-b border-gray-100 hover:bg-gray-50 cursor-pointer"
                        onClick={() => handleViewCampaign(campaign.id)}
                      >
                        <td className="py-3 px-4">
                          <div className="flex items-center">
                            <Megaphone className="h-5 w-5 text-gray-400 mr-3" />
                            <div>
                              <div className="font-medium text-gray-900">{campaign.name}</div>
                              {campaign.description && (
                                <div className="text-xs text-gray-500 mt-1">{campaign.description}</div>
                              )}
                            </div>
                          </div>
                        </td>
                        <td className="py-3 px-4 capitalize">
                          {campaign.campaign_type?.name.replace('_', ' ')}
                        </td>
                        <td className="py-3 px-4">
                          {getAudienceBadge(campaign.target_audience)}
                        </td>
                        <td className="py-3 px-4">
                          <div className="flex flex-col">
                            <span className="text-xs text-gray-500">From</span>
                            <span className="font-medium">
                              {new Date(campaign.start_date).toLocaleDateString()}
                            </span>
                            <span className="text-xs text-gray-500 mt-1">To</span>
                            <span className="font-medium">
                              {new Date(campaign.end_date).toLocaleDateString()}
                            </span>
                          </div>
                        </td>
                        <td className="py-3 px-4">
                          {campaign.budget ? (
                            <span>₹{campaign.budget.toLocaleString()}</span>
                          ) : (
                            <span className="text-gray-400">-</span>
                          )}
                        </td>
                        <td className="py-3 px-4">
                          {getStatusBadge(campaign.status)}
                        </td>
                        <td className="py-3 px-4 text-right">
                          <div className="flex justify-end space-x-2" onClick={(e) => e.stopPropagation()}>
                            <Button 
                              variant="ghost" 
                              size="sm"
                              onClick={(e) => {
                                e.stopPropagation();
                                handleEditCampaign(campaign.id);
                              }}
                            >
                              <Edit className="h-4 w-4" />
                            </Button>
                          </div>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </CardContent>
        </Card>
      </div>
    </DashboardLayout>
  );
} 
