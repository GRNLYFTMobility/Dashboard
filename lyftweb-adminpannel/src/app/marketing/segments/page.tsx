'use client';

import React, { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '../../../hooks/useAuth';
import DashboardLayout from '../../../layouts/DashboardLayout';
import { Card, CardHeader, CardTitle, CardContent } from '../../../components/Card';
import { Button } from '../../../components/Button';
import { Input } from '../../../components/Input';
import { useToast } from '../../../hooks/useToast';
import { 
  Users, 
  Plus, 
  Search, 
  Edit, 
  Trash2, 
  Filter,
  Car,
  MapPin,
  Tag,
  Calendar,
  Clock,
  Languages,
  Target
} from 'lucide-react';

// Types for user segments
type UserSegment = {
  id: string;
  name: string;
  description: string | null;
  user_type: 'driver' | 'rider' | 'both';
  filter_criteria: {
    status?: 'active' | 'all' | 'new';
    regions?: string[];
    vehicle_types?: string[];
    languages?: string[];
    ride_count?: {
      min?: number;
      max?: number;
    };
    joined_date?: {
      from?: string;
      to?: string;
    };
  };
  created_by: string;
  created_at: string;
  updated_at: string;
  estimated_reach?: number;
};

// Mock data for user segments
const MOCK_SEGMENTS: UserSegment[] = [
  {
    id: 'seg-001',
    name: 'Active Drivers in Bangalore',
    description: 'Drivers who are actively taking rides in Bangalore region',
    user_type: 'driver',
    filter_criteria: {
      status: 'active',
      regions: ['bangalore'],
      vehicle_types: ['sedan', 'suv']
    },
    created_by: 'user-001',
    created_at: '2023-04-15T10:30:00',
    updated_at: '2023-04-15T10:30:00',
    estimated_reach: 1250
  },
  {
    id: 'seg-002',
    name: 'New Riders',
    description: 'Riders who joined in the last 30 days',
    user_type: 'rider',
    filter_criteria: {
      status: 'new',
      regions: ['all']
    },
    created_by: 'user-001',
    created_at: '2023-05-20T14:45:00',
    updated_at: '2023-05-20T14:45:00',
    estimated_reach: 3460
  },
  {
    id: 'seg-003',
    name: 'Premium Riders - Delhi',
    description: 'Riders who frequently use premium services in Delhi',
    user_type: 'rider',
    filter_criteria: {
      status: 'active',
      regions: ['delhi'],
      ride_count: {
        min: 10
      }
    },
    created_by: 'user-001',
    created_at: '2023-03-10T09:15:00',
    updated_at: '2023-03-10T09:15:00',
    estimated_reach: 560
  },
  {
    id: 'seg-004',
    name: 'Hindi Speaking Users',
    description: 'All users who prefer Hindi as their language',
    user_type: 'both',
    filter_criteria: {
      languages: ['hindi']
    },
    created_by: 'user-001',
    created_at: '2023-06-05T11:20:00',
    updated_at: '2023-06-05T11:20:00',
    estimated_reach: 8750
  }
];

// Helper function to get icon for user type
function getUserTypeIcon(type: UserSegment['user_type']) {
  switch(type) {
    case 'driver':
      return <Car className="h-4 w-4 text-green-600" />;
    case 'rider':
      return <Users className="h-4 w-4 text-blue-600" />;
    case 'both':
      return <Users className="h-4 w-4 text-purple-600" />;
    default:
      return null;
  }
}

// Helper function to get badge for user type
function getUserTypeBadge(type: UserSegment['user_type']) {
  switch(type) {
    case 'driver':
      return (
        <div className="flex items-center px-2 py-1 rounded-full bg-green-100 text-green-800 text-xs">
          <Car className="h-3 w-3 mr-1" />
          Drivers
        </div>
      );
    case 'rider':
      return (
        <div className="flex items-center px-2 py-1 rounded-full bg-blue-100 text-blue-800 text-xs">
          <Users className="h-3 w-3 mr-1" />
          Riders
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

// Helper function to summarize filter criteria in a readable format
function summarizeFilters(criteria: UserSegment['filter_criteria']): string[] {
  const summaries: string[] = [];
  
  if (criteria.status) {
    switch (criteria.status) {
      case 'active':
        summaries.push('Active users');
        break;
      case 'new':
        summaries.push('New users (last 30 days)');
        break;
      case 'all':
        summaries.push('All user statuses');
        break;
    }
  }
  
  if (criteria.regions && criteria.regions.length > 0) {
    if (criteria.regions.includes('all')) {
      summaries.push('All regions');
    } else {
      summaries.push(`Regions: ${criteria.regions.join(', ')}`);
    }
  }
  
  if (criteria.vehicle_types && criteria.vehicle_types.length > 0) {
    summaries.push(`Vehicle types: ${criteria.vehicle_types.join(', ')}`);
  }
  
  if (criteria.languages && criteria.languages.length > 0) {
    summaries.push(`Languages: ${criteria.languages.join(', ')}`);
  }
  
  if (criteria.ride_count) {
    const { min, max } = criteria.ride_count;
    if (min !== undefined && max !== undefined) {
      summaries.push(`Ride count: ${min} to ${max}`);
    } else if (min !== undefined) {
      summaries.push(`Ride count: ${min}+`);
    } else if (max !== undefined) {
      summaries.push(`Ride count: Up to ${max}`);
    }
  }
  
  if (criteria.joined_date) {
    const { from, to } = criteria.joined_date;
    if (from && to) {
      summaries.push(`Joined between ${new Date(from).toLocaleDateString()} and ${new Date(to).toLocaleDateString()}`);
    } else if (from) {
      summaries.push(`Joined after ${new Date(from).toLocaleDateString()}`);
    } else if (to) {
      summaries.push(`Joined before ${new Date(to).toLocaleDateString()}`);
    }
  }
  
  return summaries;
}

export default function MarketingSegmentsPage() {
  const auth = useAuth();
  const router = useRouter();
  const { toast } = useToast();
  
  const [segments, setSegments] = useState<UserSegment[]>(MOCK_SEGMENTS);
  const [searchTerm, setSearchTerm] = useState('');
  const [userTypeFilter, setUserTypeFilter] = useState<string>('all');
  const [loading, setIsLoading] = useState(false);
  
  useEffect(() => {
    fetchSegments();
  }, []);
  
  // Function to fetch segments from the API
  const fetchSegments = async () => {
    // In a real app, we would fetch segments from the backend
    // For now, we're using mock data
    setIsLoading(true);
    try {
      // const response = await fetch('/api/marketing/segments');
      // const data = await response.json();
      // setSegments(data.segments);
      
      // Using mock data instead
      setSegments(MOCK_SEGMENTS);
    } catch (error) {
        if (process.env.NODE_ENV !== "production") {
          console.error('Error fetching segments:', error);
        }
      toast({
        title: 'Error',
        description: 'Failed to fetch user segments',
        type: 'error'
      });
    } finally {
      setIsLoading(false);
    }
  };
  
  // Filter segments based on search term and user type filter
  const filteredSegments = segments.filter(segment => {
    const matchesSearch = !searchTerm || 
      segment.name.toLowerCase().includes(searchTerm.toLowerCase()) || 
      (segment.description && segment.description.toLowerCase().includes(searchTerm.toLowerCase()));
    
    const matchesUserType = userTypeFilter === 'all' || segment.user_type === userTypeFilter;
    
    return matchesSearch && matchesUserType;
  });
  
  // Handle creating a new segment
  const handleCreateSegment = () => {
    router.push('/marketing/segments/new');
  };
  
  // Handle editing a segment
  const handleEditSegment = (id: string) => {
    router.push(`/marketing/segments/${id}/edit`);
  };
  
  // Handle viewing segment details
  const handleViewSegment = (id: string) => {
    router.push(`/marketing/segments/${id}`);
  };
  
  // Handle deleting a segment
  const handleDeleteSegment = (id: string) => {
    // In a real app, we would call the API to delete the segment
    // For now, we'll just update the state
    if (confirm('Are you sure you want to delete this segment? This action cannot be undone.')) {
      setSegments(segments.filter(segment => segment.id !== id));
      toast({
        title: 'Success',
        description: 'Segment deleted successfully',
        type: 'success'
      });
    }
  };
  
  if (auth.isLoading) {
    return <div>Loading...</div>;
  }
  
  return (
    <DashboardLayout>
      <div className="space-y-6">
        <div className="flex justify-between items-center">
          <div>
            <h1 className="text-2xl font-bold">User Segments</h1>
            <p className="text-gray-500">Create and manage user segments for targeted marketing campaigns</p>
          </div>
          <Button onClick={handleCreateSegment}>
            <Plus className="h-4 w-4 mr-2" />
            New Segment
          </Button>
        </div>

        {/* Stats Summary */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <Card className="p-4">
            <div className="flex items-center gap-4">
              <div className="bg-blue-100 p-3 rounded-md">
                <Target className="h-6 w-6 text-blue-600" />
              </div>
              <div>
                <p className="text-sm text-gray-500">Total Segments</p>
                <p className="text-xl font-semibold">{segments.length}</p>
              </div>
            </div>
          </Card>
          
          <Card className="p-4">
            <div className="flex items-center gap-4">
              <div className="bg-green-100 p-3 rounded-md">
                <Car className="h-6 w-6 text-green-600" />
              </div>
              <div>
                <p className="text-sm text-gray-500">Driver Segments</p>
                <p className="text-xl font-semibold">{segments.filter(s => s.user_type === 'driver').length}</p>
              </div>
            </div>
          </Card>
          
          <Card className="p-4">
            <div className="flex items-center gap-4">
              <div className="bg-purple-100 p-3 rounded-md">
                <Users className="h-6 w-6 text-purple-600" />
              </div>
              <div>
                <p className="text-sm text-gray-500">Rider Segments</p>
                <p className="text-xl font-semibold">{segments.filter(s => s.user_type === 'rider').length}</p>
              </div>
            </div>
          </Card>
        </div>

        {/* Segments List */}
        <Card>
          <CardHeader className="pb-3">
            <CardTitle>All Segments</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="mb-6 flex flex-col sm:flex-row justify-between gap-4">
              <div className="relative w-full sm:w-1/3">
                <Input
                  placeholder="Search segments..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="pl-10"
                />
                <Search className="h-4 w-4 absolute left-3 top-3 text-gray-400" />
              </div>
              
              <div className="flex gap-2">
                <select
                  className="rounded-md border border-gray-300 p-2 text-sm"
                  value={userTypeFilter}
                  onChange={(e) => setUserTypeFilter(e.target.value)}
                >
                  <option value="all">All User Types</option>
                  <option value="driver">Drivers Only</option>
                  <option value="rider">Riders Only</option>
                  <option value="both">Both Drivers & Riders</option>
                </select>
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-gray-200">
                    <th className="text-left py-3 px-4 font-medium text-gray-500">Segment Name</th>
                    <th className="text-left py-3 px-4 font-medium text-gray-500">User Type</th>
                    <th className="text-left py-3 px-4 font-medium text-gray-500">Filters</th>
                    <th className="text-left py-3 px-4 font-medium text-gray-500">Est. Reach</th>
                    <th className="text-right py-3 px-4 font-medium text-gray-500">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {loading ? (
                    <tr>
                      <td colSpan={5} className="py-8 text-center text-gray-500">
                        Loading segments...
                      </td>
                    </tr>
                  ) : filteredSegments.length === 0 ? (
                    <tr>
                      <td colSpan={5} className="py-8 text-center text-gray-500">
                        No segments found matching the filters
                      </td>
                    </tr>
                  ) : (
                    filteredSegments.map((segment) => (
                      <tr 
                        key={segment.id} 
                        className="border-b border-gray-100 hover:bg-gray-50 cursor-pointer"
                        onClick={() => handleViewSegment(segment.id)}
                      >
                        <td className="py-3 px-4">
                          <div className="flex items-center">
                            <Filter className="h-5 w-5 text-gray-400 mr-3" />
                            <div>
                              <div className="font-medium text-gray-900">{segment.name}</div>
                              {segment.description && (
                                <div className="text-xs text-gray-500 mt-1">{segment.description}</div>
                              )}
                            </div>
                          </div>
                        </td>
                        <td className="py-3 px-4">
                          {getUserTypeBadge(segment.user_type)}
                        </td>
                        <td className="py-3 px-4">
                          <div className="flex flex-wrap gap-1">
                            {summarizeFilters(segment.filter_criteria).map((filter, index) => (
                              <div key={index} className="text-xs px-2 py-1 bg-gray-100 rounded-full">
                                {filter}
                              </div>
                            ))}
                          </div>
                        </td>
                        <td className="py-3 px-4">
                          {segment.estimated_reach ? (
                            <span>{segment.estimated_reach.toLocaleString()} users</span>
                          ) : (
                            <span className="text-gray-400">Unknown</span>
                          )}
                        </td>
                        <td className="py-3 px-4 text-right">
                          <div className="flex justify-end space-x-2" onClick={(e) => e.stopPropagation()}>
                            <Button 
                              variant="ghost" 
                              size="sm"
                              onClick={(e) => {
                                e.stopPropagation();
                                handleEditSegment(segment.id);
                              }}
                            >
                              <Edit className="h-4 w-4" />
                            </Button>
                            <Button 
                              variant="ghost" 
                              size="sm"
                              className="text-red-500 hover:text-red-700"
                              onClick={(e) => {
                                e.stopPropagation();
                                handleDeleteSegment(segment.id);
                              }}
                            >
                              <Trash2 className="h-4 w-4" />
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
