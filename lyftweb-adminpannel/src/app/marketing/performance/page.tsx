'use client';

import React from 'react';
import { useAuth } from '../../../hooks/useAuth';
import DashboardLayout from '../../../layouts/DashboardLayout';
import { Card, CardHeader, CardTitle, CardContent } from '../../../components/Card';
import { 
  BarChart2, 
  TrendingUp, 
  DollarSign, 
  Users,
  Target
} from 'lucide-react';

export default function MarketingPerformancePage() {
  const auth = useAuth();
  
  if (auth.isLoading) {
    return <div>Loading...</div>;
  }
  
  return (
    <DashboardLayout>
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl font-bold">Marketing Performance</h1>
          <p className="text-gray-500">Analyze the performance of all marketing campaigns and segments</p>
        </div>

        {/* Summary Cards */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          <Card className="p-4">
            <div className="flex items-center gap-4">
              <div className="bg-blue-100 p-3 rounded-md">
                <Target className="h-6 w-6 text-blue-600" />
              </div>
              <div>
                <p className="text-sm text-gray-500">Active Campaigns</p>
                <p className="text-xl font-semibold">5</p>
              </div>
            </div>
          </Card>
          
          <Card className="p-4">
            <div className="flex items-center gap-4">
              <div className="bg-green-100 p-3 rounded-md">
                <Users className="h-6 w-6 text-green-600" />
              </div>
              <div>
                <p className="text-sm text-gray-500">Total Reach</p>
                <p className="text-xl font-semibold">125,483</p>
              </div>
            </div>
          </Card>
          
          <Card className="p-4">
            <div className="flex items-center gap-4">
              <div className="bg-purple-100 p-3 rounded-md">
                <TrendingUp className="h-6 w-6 text-purple-600" />
              </div>
              <div>
                <p className="text-sm text-gray-500">Conversion Rate</p>
                <p className="text-xl font-semibold">4.8%</p>
              </div>
            </div>
          </Card>
          
          <Card className="p-4">
            <div className="flex items-center gap-4">
              <div className="bg-amber-100 p-3 rounded-md">
                <DollarSign className="h-6 w-6 text-amber-600" />
              </div>
              <div>
                <p className="text-sm text-gray-500">Revenue Generated</p>
                <p className="text-xl font-semibold">₹2.4M</p>
              </div>
            </div>
          </Card>
        </div>

        {/* Main Content */}
        <Card>
          <CardHeader>
            <CardTitle>Performance Dashboard</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex items-center justify-center h-64 bg-gray-50 rounded-md">
              <div className="text-center">
                <BarChart2 className="h-12 w-12 mx-auto text-gray-300 mb-3" />
                <p className="text-gray-500">Performance dashboard charts will be implemented here.</p>
                <p className="text-sm text-gray-400 mt-2">Coming soon!</p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    </DashboardLayout>
  );
} 
