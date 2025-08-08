'use client';

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '../../../../hooks/useAuth';
import DashboardLayout from '../../../../layouts/DashboardLayout';
import { Card, CardContent } from '../../../../components/Card';
import { Button } from '../../../../components/Button';
import { Input } from '../../../../components/Input';
import { 
  Filter, 
  ArrowLeft,
  Users,
  Car,
  Target
} from 'lucide-react';

export default function NewSegmentPage() {
  const { user } = useAuth();
  const router = useRouter();
  
  // Handle cancel
  const handleCancel = () => {
    router.push('/marketing/segments');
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
            <h1 className="text-2xl font-bold">Create New Segment</h1>
            <p className="text-gray-500">Define a new user segment for targeted marketing</p>
          </div>
        </div>

        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center mb-4">
              <Target className="h-5 w-5 mr-2 text-primary-600" />
              <h2 className="text-xl font-semibold">Segment Details</h2>
            </div>
            
            <p>Form for creating segments will be implemented here.</p>
            
            <div className="flex justify-end space-x-4 pt-4 mt-8 border-t border-gray-200">
              <Button
                type="button"
                variant="outline"
                onClick={handleCancel}
              >
                Cancel
              </Button>
              <Button
                type="button"
                onClick={handleCancel}
              >
                Save Segment
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>
    </DashboardLayout>
  );
} 
