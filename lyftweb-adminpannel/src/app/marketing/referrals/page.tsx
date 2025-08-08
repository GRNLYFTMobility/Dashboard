'use client';

import React from 'react';
import { useAuth } from '../../../hooks/useAuth';
import DashboardLayout from '../../../layouts/DashboardLayout';
import { Card, CardHeader, CardTitle, CardContent } from '../../../components/Card';
import { Button } from '../../../components/Button';
import { 
  ThumbsUp, 
  Users, 
  Award,
  Gift,
  Plus
} from 'lucide-react';

export default function ReferralProgramsPage() {
  const auth = useAuth();
  
  if (auth.isLoading) {
    return <div>Loading...</div>;
  }
  
  return (
    <DashboardLayout>
      <div className="space-y-6">
        <div className="flex justify-between items-center">
          <div>
            <h1 className="text-2xl font-bold">Referral Programs</h1>
            <p className="text-gray-500">Manage referral programs for drivers and riders</p>
          </div>
          <Button>
            <Plus className="h-4 w-4 mr-2" />
            New Referral Program
          </Button>
        </div>

        {/* Summary Cards */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <Card className="p-4">
            <div className="flex items-center gap-4">
              <div className="bg-blue-100 p-3 rounded-md">
                <ThumbsUp className="h-6 w-6 text-blue-600" />
              </div>
              <div>
                <p className="text-sm text-gray-500">Active Programs</p>
                <p className="text-xl font-semibold">3</p>
              </div>
            </div>
          </Card>
          
          <Card className="p-4">
            <div className="flex items-center gap-4">
              <div className="bg-green-100 p-3 rounded-md">
                <Users className="h-6 w-6 text-green-600" />
              </div>
              <div>
                <p className="text-sm text-gray-500">Referred Users</p>
                <p className="text-xl font-semibold">2,483</p>
              </div>
            </div>
          </Card>
          
          <Card className="p-4">
            <div className="flex items-center gap-4">
              <div className="bg-purple-100 p-3 rounded-md">
                <Award className="h-6 w-6 text-purple-600" />
              </div>
              <div>
                <p className="text-sm text-gray-500">Total Rewards</p>
                <p className="text-xl font-semibold">₹1.2M</p>
              </div>
            </div>
          </Card>
        </div>

        {/* Active Referral Programs */}
        <Card>
          <CardHeader>
            <CardTitle>Active Referral Programs</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="border rounded-lg p-4">
                <div className="flex items-center mb-3">
                  <div className="bg-blue-100 p-2 rounded-md mr-3">
                    <Gift className="h-5 w-5 text-blue-600" />
                  </div>
                  <h3 className="text-lg font-medium">Driver Referral Bonus</h3>
                </div>
                <p className="text-gray-600 mb-4">Drivers get ₹500 for every new driver they refer who completes 50 rides</p>
                <div className="flex justify-between text-sm">
                  <span className="text-gray-500">Active since: June 1, 2023</span>
                  <span className="text-green-600 font-medium">1,245 referrals</span>
                </div>
              </div>
              
              <div className="border rounded-lg p-4">
                <div className="flex items-center mb-3">
                  <div className="bg-purple-100 p-2 rounded-md mr-3">
                    <Gift className="h-5 w-5 text-purple-600" />
                  </div>
                  <h3 className="text-lg font-medium">Rider Invitation Program</h3>
                </div>
                <p className="text-gray-600 mb-4">Riders get ₹100 off their next 5 rides when they refer a new user</p>
                <div className="flex justify-between text-sm">
                  <span className="text-gray-500">Active since: July 15, 2023</span>
                  <span className="text-green-600 font-medium">982 referrals</span>
                </div>
              </div>
              
              <div className="border rounded-lg p-4">
                <div className="flex items-center mb-3">
                  <div className="bg-amber-100 p-2 rounded-md mr-3">
                    <Gift className="h-5 w-5 text-amber-600" />
                  </div>
                  <h3 className="text-lg font-medium">Premium User Referral</h3>
                </div>
                <p className="text-gray-600 mb-4">Premium users get ₹1000 for referring another premium subscription</p>
                <div className="flex justify-between text-sm">
                  <span className="text-gray-500">Active since: August 5, 2023</span>
                  <span className="text-green-600 font-medium">256 referrals</span>
                </div>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    </DashboardLayout>
  );
} 
