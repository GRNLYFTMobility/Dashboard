'use client';

import React, { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '../../../../hooks/useAuth';
import DashboardLayout from '../../../../layouts/DashboardLayout';
import { Card, CardHeader, CardTitle, CardContent } from '../../../../components/Card';
import { Button } from '../../../../components/Button';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '../../../../components/Tabs';
import { 
  Megaphone,
  ArrowLeft,
  Calendar,
  Users,
  Target,
  DollarSign,
  BarChart2,
  Tag,
  Clock,
  CheckCircle,
  XCircle,
  PauseCircle,
  PlayCircle,
  Trash2,
  Edit,
  Eye
} from 'lucide-react';

// Type definitions
import { CampaignType, MarketingCampaign, CampaignTargeting, CampaignAsset, CampaignMetrics } from '../../../../services/marketingCampaignService';

// Mock campaign for display
const MOCK_CAMPAIGN: MarketingCampaign = {
  id: 'cam-001',
  name: 'Summer Discount',
  description: 'Special discounts for summer season',
  campaign_type_id: 'type-001',
  campaign_type: { 
    id: 'type-001', 
    name: 'promo_based', 
    description: 'Campaigns offering promotional discounts',
    is_active: true,
    created_at: '2023-05-01T10:00:00',
    updated_at: '2023-05-01T10:00:00'
  },
  target_audience: 'both',
  start_date: '2023-06-01T00:00:00',
  end_date: '2023-08-31T23:59:59',
  is_active: true,
  status: 'active',
  budget: 50000,
  expected_reach: 10000,
  created_by: 'user-001',
  created_at: '2023-05-15T10:30:00',
  updated_at: '2023-05-15T10:30:00'
};

// Mock targeting criteria
const MOCK_TARGETING: CampaignTargeting[] = [
  {
    id: 'target-001',
    campaign_id: 'cam-001',
    criterion_type: 'city',
    criterion_value: ['bangalore', 'delhi', 'mumbai'],
    created_at: '2023-05-15T10:35:00',
    updated_at: '2023-05-15T10:35:00'
  },
  {
    id: 'target-002',
    campaign_id: 'cam-001',
    criterion_type: 'ride_count',
    criterion_value: { min: 5, max: null },
    created_at: '2023-05-15T10:36:00',
    updated_at: '2023-05-15T10:36:00'
  }
];

// Mock metrics
const MOCK_METRICS: CampaignMetrics[] = [
  {
    id: 'metric-001',
    campaign_id: 'cam-001',
    date: '2023-06-01',
    impressions: 1200,
    clicks: 350,
    conversions: 42,
    redemptions: 38,
    revenue_generated: 7600,
    cost: 1000,
    created_at: '2023-06-02T10:00:00',
    updated_at: '2023-06-02T10:00:00'
  },
  {
    id: 'metric-002',
    campaign_id: 'cam-001',
    date: '2023-06-02',
    impressions: 1500,
    clicks: 420,
    conversions: 55,
    redemptions: 48,
    revenue_generated: 9600,
    cost: 1000,
    created_at: '2023-06-03T10:00:00',
    updated_at: '2023-06-03T10:00:00'
  },
  {
    id: 'metric-003',
    campaign_id: 'cam-001',
    date: '2023-06-03',
    impressions: 1800,
    clicks: 510,
    conversions: 67,
    redemptions: 61,
    revenue_generated: 12200,
    cost: 1000,
    created_at: '2023-06-04T10:00:00',
    updated_at: '2023-06-04T10:00:00'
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

// Helper function to format dates
function formatDate(dateString: string): string {
  return new Date(dateString).toLocaleDateString('en-IN', {
    year: 'numeric',
    month: 'long',
    day: 'numeric'
  });
}

export default function CampaignDetailPage({ params }: { params: { id: string } }) {
  const { id } = params;
  const { user } = useAuth();
  const router = useRouter();
  
  const [campaign, setCampaign] = useState<MarketingCampaign | null>(null);
  const [targeting, setTargeting] = useState<CampaignTargeting[]>([]);
  const [metrics, setMetrics] = useState<CampaignMetrics[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  
  // Fetch campaign data
  useEffect(() => {
    const fetchCampaignData = async () => {
      setIsLoading(true);
      try {
        // In a real app, we'd fetch from the API
        // const response = await fetch(`/api/marketing/campaigns/${id}`);
        // const data = await response.json();
        
        // if (!response.ok) {
        //   throw new Error(data.error || 'Failed to fetch campaign');
        // }
        
        // setCampaign(data.campaign);
        // setTargeting(data.targeting);
        // setMetrics(data.metrics);
        
        // Using mock data instead
        setTimeout(() => {
          setCampaign(MOCK_CAMPAIGN);
          setTargeting(MOCK_TARGETING);
          setMetrics(MOCK_METRICS);
          setIsLoading(false);
        }, 500);
      } catch (err) {
        if (process.env.NODE_ENV !== "production") {
      console.error('Error fetching campaign:', err);
        }
        setError((err as Error).message);
        setIsLoading(false);
      }
    };
    
    fetchCampaignData();
  }, [id]);
  
  // Handler for status change
  const handleStatusChange = async (newStatus: MarketingCampaign['status']) => {
    try {
      // In a real app, we'd call the API
      // const response = await fetch(`/api/marketing/campaigns/${id}/status`, {
      //   method: 'PUT',
      //   headers: {
      //     'Content-Type': 'application/json',
      //     'x-user-id': user?.id || ''
      //   },
      //   body: JSON.stringify({ status: newStatus })
      // });
      
      // const data = await response.json();
      
      // if (!response.ok) {
      //   throw new Error(data.error || 'Failed to update campaign status');
      // }
      
      // setCampaign(data.campaign);
      
      // For now, just update the state directly
      if (campaign) {
        setCampaign({
          ...campaign,
          status: newStatus,
          is_active: newStatus === 'active',
          updated_at: new Date().toISOString()
        });
      }
    } catch (err) {
        if (process.env.NODE_ENV !== "production") {
      console.error('Error updating campaign status:', err);
        }
      // Show error notification
    }
  };
  
  // Handle edit
  const handleEdit = () => {
    router.push(`/marketing/campaigns/${id}/edit`);
  };
  
  // Handle back button
  const handleBack = () => {
    router.push('/marketing/campaigns');
  };
  
  // Calculate summary metrics
  const totalImpressions = metrics.reduce((sum, m) => sum + m.impressions, 0);
  const totalClicks = metrics.reduce((sum, m) => sum + m.clicks, 0);
  const totalConversions = metrics.reduce((sum, m) => sum + m.conversions, 0);
  const totalRedemptions = metrics.reduce((sum, m) => sum + m.redemptions, 0);
  const totalRevenue = metrics.reduce((sum, m) => sum + m.revenue_generated, 0);
  const totalCost = metrics.reduce((sum, m) => sum + m.cost, 0);
  
  // Calculate CTR, CVR, ROI if we have data
  const ctr = totalImpressions > 0 ? (totalClicks / totalImpressions) * 100 : 0;
  const cvr = totalClicks > 0 ? (totalConversions / totalClicks) * 100 : 0;
  const roi = totalCost > 0 ? ((totalRevenue - totalCost) / totalCost) * 100 : 0;
  
  if (isLoading) {
    return (
      <DashboardLayout>
        <div className="flex justify-center items-center h-64">
          <div className="text-gray-500">Loading campaign details...</div>
        </div>
      </DashboardLayout>
    );
  }
  
  if (error || !campaign) {
    return (
      <DashboardLayout>
        <div className="flex flex-col items-center justify-center h-64">
          <div className="text-red-500 mb-4">{error || 'Campaign not found'}</div>
          <Button onClick={handleBack}>
            <ArrowLeft className="h-4 w-4 mr-2" />
            Back to Campaigns
          </Button>
        </div>
      </DashboardLayout>
    );
  }
  
  return (
    <DashboardLayout>
      <div className="space-y-6">
        {/* Header */}
        <div className="flex flex-col md:flex-row md:items-center md:justify-between">
          <div className="flex items-center">
            <Button
              variant="ghost"
              onClick={handleBack}
              className="mr-4"
            >
              <ArrowLeft className="h-4 w-4 mr-2" />
              Back
            </Button>
            <div>
              <h1 className="text-2xl font-bold">{campaign.name}</h1>
              <div className="flex items-center mt-1">
                {getStatusBadge(campaign.status)}
                <span className="mx-2 text-gray-300">•</span>
                <span className="text-gray-500">{campaign.campaign_type?.name.replace('_', ' ')}</span>
                <span className="mx-2 text-gray-300">•</span>
                <span className="text-gray-500">ID: {campaign.id}</span>
              </div>
            </div>
          </div>
          
          <div className="flex mt-4 md:mt-0 space-x-2">
            {campaign.status === 'active' && (
              <Button
                variant="outline"
                onClick={() => handleStatusChange('paused')}
              >
                <PauseCircle className="h-4 w-4 mr-2" />
                Pause
              </Button>
            )}
            
            {campaign.status === 'paused' && (
              <Button
                variant="outline"
                onClick={() => handleStatusChange('active')}
              >
                <PlayCircle className="h-4 w-4 mr-2" />
                Activate
              </Button>
            )}
            
            {(campaign.status === 'active' || campaign.status === 'paused') && (
              <Button
                variant="outline"
                className="text-red-500 border-red-200 hover:bg-red-50"
                onClick={() => handleStatusChange('cancelled')}
              >
                <XCircle className="h-4 w-4 mr-2" />
                Cancel
              </Button>
            )}
            
            <Button onClick={handleEdit}>
              <Edit className="h-4 w-4 mr-2" />
              Edit
            </Button>
          </div>
        </div>
        
        {/* Description */}
        {campaign.description && (
          <Card>
            <CardContent className="p-4">
              <p className="text-gray-700">{campaign.description}</p>
            </CardContent>
          </Card>
        )}
        
        {/* Summary Stats */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          <Card className="p-4">
            <div className="flex items-center gap-4">
              <div className="bg-blue-100 p-3 rounded-md">
                <Eye className="h-6 w-6 text-blue-600" />
              </div>
              <div>
                <p className="text-sm text-gray-500">Impressions</p>
                <p className="text-xl font-semibold">{totalImpressions.toLocaleString()}</p>
              </div>
            </div>
          </Card>
          
          <Card className="p-4">
            <div className="flex items-center gap-4">
              <div className="bg-green-100 p-3 rounded-md">
                <CheckCircle className="h-6 w-6 text-green-600" />
              </div>
              <div>
                <p className="text-sm text-gray-500">Conversions</p>
                <p className="text-xl font-semibold">{totalConversions.toLocaleString()}</p>
              </div>
            </div>
          </Card>
          
          <Card className="p-4">
            <div className="flex items-center gap-4">
              <div className="bg-purple-100 p-3 rounded-md">
                <DollarSign className="h-6 w-6 text-purple-600" />
              </div>
              <div>
                <p className="text-sm text-gray-500">Revenue</p>
                <p className="text-xl font-semibold">₹{totalRevenue.toLocaleString()}</p>
              </div>
            </div>
          </Card>
          
          <Card className="p-4">
            <div className="flex items-center gap-4">
              <div className="bg-indigo-100 p-3 rounded-md">
                <BarChart2 className="h-6 w-6 text-indigo-600" />
              </div>
              <div>
                <p className="text-sm text-gray-500">ROI</p>
                <p className="text-xl font-semibold">{roi.toFixed(2)}%</p>
              </div>
            </div>
          </Card>
        </div>

        {/* Campaign Details Tabs */}
        <Tabs defaultValue="overview">
          <TabsList>
            <TabsTrigger value="overview">Overview</TabsTrigger>
            <TabsTrigger value="targeting">Targeting</TabsTrigger>
            <TabsTrigger value="performance">Performance</TabsTrigger>
          </TabsList>
          
          <TabsContent value="overview" className="pt-4">
            <Card>
              <CardHeader>
                <CardTitle>Campaign Overview</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div>
                    <h3 className="text-lg font-medium mb-3">Campaign Details</h3>
                    <dl className="space-y-3">
                      <div className="flex justify-between">
                        <dt className="text-gray-500">Campaign Type</dt>
                        <dd className="font-medium capitalize">{campaign.campaign_type?.name.replace('_', ' ')}</dd>
                      </div>
                      <div className="flex justify-between">
                        <dt className="text-gray-500">Target Audience</dt>
                        <dd className="font-medium capitalize">{campaign.target_audience}</dd>
                      </div>
                      <div className="flex justify-between">
                        <dt className="text-gray-500">Status</dt>
                        <dd className="font-medium">{getStatusBadge(campaign.status)}</dd>
                      </div>
                      <div className="flex justify-between">
                        <dt className="text-gray-500">Created</dt>
                        <dd className="font-medium">{formatDate(campaign.created_at)}</dd>
                      </div>
                      <div className="flex justify-between">
                        <dt className="text-gray-500">Last Updated</dt>
                        <dd className="font-medium">{formatDate(campaign.updated_at)}</dd>
                      </div>
                    </dl>
                  </div>
                  
                  <div>
                    <h3 className="text-lg font-medium mb-3">Schedule & Budget</h3>
                    <dl className="space-y-3">
                      <div className="flex justify-between">
                        <dt className="text-gray-500">Start Date</dt>
                        <dd className="font-medium">{formatDate(campaign.start_date)}</dd>
                      </div>
                      <div className="flex justify-between">
                        <dt className="text-gray-500">End Date</dt>
                        <dd className="font-medium">{formatDate(campaign.end_date)}</dd>
                      </div>
                      <div className="flex justify-between">
                        <dt className="text-gray-500">Budget</dt>
                        <dd className="font-medium">₹{campaign.budget?.toLocaleString() || 'N/A'}</dd>
                      </div>
                      <div className="flex justify-between">
                        <dt className="text-gray-500">Expected Reach</dt>
                        <dd className="font-medium">{campaign.expected_reach?.toLocaleString() || 'N/A'}</dd>
                      </div>
                      <div className="flex justify-between">
                        <dt className="text-gray-500">Duration</dt>
                        <dd className="font-medium">
                          {Math.ceil((new Date(campaign.end_date).getTime() - new Date(campaign.start_date).getTime()) / (1000 * 60 * 60 * 24))} days
                        </dd>
                      </div>
                    </dl>
                  </div>
                </div>
              </CardContent>
            </Card>
          </TabsContent>
          
          <TabsContent value="targeting" className="pt-4">
            <Card>
              <CardHeader>
                <CardTitle>Targeting Criteria</CardTitle>
              </CardHeader>
              <CardContent>
                {targeting.length === 0 ? (
                  <div className="text-center py-10 text-gray-500">
                    <Target className="h-12 w-12 mx-auto text-gray-300 mb-3" />
                    <p>No targeting criteria defined for this campaign.</p>
                    <p className="text-sm mt-2">Campaign will be shown to all {campaign.target_audience === 'both' ? 'users' : campaign.target_audience + 's'}.</p>
                  </div>
                ) : (
                  <div className="space-y-4">
                    {targeting.map((criterion) => (
                      <div key={criterion.id} className="p-4 border rounded-md">
                        <div className="flex items-center">
                          <div className="bg-blue-100 p-2 rounded-md">
                            <Target className="h-5 w-5 text-blue-600" />
                          </div>
                          <h3 className="ml-3 text-lg font-medium capitalize">{criterion.criterion_type.replace('_', ' ')}</h3>
                        </div>
                        
                        <div className="mt-3 ml-12">
                          {criterion.criterion_type === 'city' && (
                            <div>
                              <span className="text-sm text-gray-500">Cities:</span>
                              <div className="flex flex-wrap gap-2 mt-1">
                                {(criterion.criterion_value as string[]).map((city) => (
                                  <span key={city} className="px-2 py-1 bg-gray-100 rounded-full text-xs capitalize">
                                    {city}
                                  </span>
                                ))}
                              </div>
                            </div>
                          )}
                          
                          {criterion.criterion_type === 'ride_count' && (
                            <div>
                              <span className="text-sm text-gray-500">Ride Count:</span>
                              <div className="mt-1">
                                <p>
                                  {criterion.criterion_value.min !== null && `Minimum: ${criterion.criterion_value.min}`}
                                  {criterion.criterion_value.min !== null && criterion.criterion_value.max !== null && ' • '}
                                  {criterion.criterion_value.max !== null && `Maximum: ${criterion.criterion_value.max}`}
                                  {criterion.criterion_value.min === null && criterion.criterion_value.max === null && 'No limits defined'}
                                </p>
                              </div>
                            </div>
                          )}
                          
                          {criterion.criterion_type === 'zone' && (
                            <div>
                              <span className="text-sm text-gray-500">Zones:</span>
                              <div className="flex flex-wrap gap-2 mt-1">
                                {(criterion.criterion_value as string[]).map((zone) => (
                                  <span key={zone} className="px-2 py-1 bg-gray-100 rounded-full text-xs">
                                    {zone}
                                  </span>
                                ))}
                              </div>
                            </div>
                          )}
                          
                          {criterion.criterion_type === 'joining_date' && (
                            <div>
                              <span className="text-sm text-gray-500">User Joining Date:</span>
                              <div className="mt-1">
                                {criterion.criterion_value.from && (
                                  <p>From: {new Date(criterion.criterion_value.from).toLocaleDateString()}</p>
                                )}
                                {criterion.criterion_value.to && (
                                  <p>To: {new Date(criterion.criterion_value.to).toLocaleDateString()}</p>
                                )}
                              </div>
                            </div>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>
          </TabsContent>
          
          <TabsContent value="performance" className="pt-4">
            <Card>
              <CardHeader>
                <CardTitle>Performance Metrics</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-6">
                  {/* Performance Overview */}
                  <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                    <div className="p-4 border rounded-md">
                      <div className="text-sm text-gray-500">CTR</div>
                      <div className="text-2xl font-bold">{ctr.toFixed(2)}%</div>
                      <div className="text-xs text-gray-500">Click-through Rate</div>
                    </div>
                    
                    <div className="p-4 border rounded-md">
                      <div className="text-sm text-gray-500">CVR</div>
                      <div className="text-2xl font-bold">{cvr.toFixed(2)}%</div>
                      <div className="text-xs text-gray-500">Conversion Rate</div>
                    </div>
                    
                    <div className="p-4 border rounded-md">
                      <div className="text-sm text-gray-500">Cost</div>
                      <div className="text-2xl font-bold">₹{totalCost.toLocaleString()}</div>
                      <div className="text-xs text-gray-500">Total Spent</div>
                    </div>
                    
                    <div className="p-4 border rounded-md">
                      <div className="text-sm text-gray-500">ROI</div>
                      <div className="text-2xl font-bold">{roi.toFixed(2)}%</div>
                      <div className="text-xs text-gray-500">Return on Investment</div>
                    </div>
                  </div>
                  
                  {/* Metrics Table */}
                  <div className="overflow-x-auto">
                    <table className="w-full text-sm">
                      <thead>
                        <tr className="border-b border-gray-200">
                          <th className="text-left py-3 px-4 font-medium text-gray-500">Date</th>
                          <th className="text-right py-3 px-4 font-medium text-gray-500">Impressions</th>
                          <th className="text-right py-3 px-4 font-medium text-gray-500">Clicks</th>
                          <th className="text-right py-3 px-4 font-medium text-gray-500">CTR</th>
                          <th className="text-right py-3 px-4 font-medium text-gray-500">Conversions</th>
                          <th className="text-right py-3 px-4 font-medium text-gray-500">Redemptions</th>
                          <th className="text-right py-3 px-4 font-medium text-gray-500">Revenue</th>
                          <th className="text-right py-3 px-4 font-medium text-gray-500">Cost</th>
                        </tr>
                      </thead>
                      <tbody>
                        {metrics.map((metric) => {
                          const dayCtr = metric.impressions > 0 ? (metric.clicks / metric.impressions) * 100 : 0;
                          
                          return (
                            <tr key={metric.id} className="border-b border-gray-100">
                              <td className="py-3 px-4">{new Date(metric.date).toLocaleDateString()}</td>
                              <td className="py-3 px-4 text-right">{metric.impressions.toLocaleString()}</td>
                              <td className="py-3 px-4 text-right">{metric.clicks.toLocaleString()}</td>
                              <td className="py-3 px-4 text-right">{dayCtr.toFixed(2)}%</td>
                              <td className="py-3 px-4 text-right">{metric.conversions.toLocaleString()}</td>
                              <td className="py-3 px-4 text-right">{metric.redemptions.toLocaleString()}</td>
                              <td className="py-3 px-4 text-right">₹{metric.revenue_generated.toLocaleString()}</td>
                              <td className="py-3 px-4 text-right">₹{metric.cost.toLocaleString()}</td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                </div>
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </div>
    </DashboardLayout>
  );
} 