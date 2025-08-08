'use client';

import React, { useState } from 'react';
import { useRequireAuth } from '../../../hooks/useAuth';
import DashboardLayout from '../../../layouts/DashboardLayout';
import { Card, CardHeader, CardTitle, CardContent } from '../../../components/Card';
import { Button } from '../../../components/Button';
import { Input } from '../../../components/Input';
import { Tag, Plus, Edit, Trash2, CheckCircle, XCircle, BarChart4, Calendar, Percent } from 'lucide-react';

// Types for promo codes
type PromoCode = {
  id: string;
  code: string;
  description: string;
  discount_type: 'percentage' | 'fixed';
  discount_value: number;
  max_discount: number | null;
  min_ride_value: number | null;
  valid_from: string;
  valid_until: string;
  usage_limit: number | null;
  times_used: number;
  is_active: boolean;
};

// Mock data for promo codes
const MOCK_PROMO_CODES: PromoCode[] = [
  {
    id: 'PROMO-001',
    code: 'WELCOME50',
    description: 'Welcome offer for new users - 50% off first ride',
        discount_type: 'percentage',
    discount_value: 50,
    max_discount: 150,
    min_ride_value: 100,
    valid_from: '2023-05-01T00:00:00',
    valid_until: '2023-12-31T23:59:59',
    usage_limit: 1,
    times_used: 453,
    is_active: true
  },
  {
    id: 'PROMO-002',
    code: 'FLAT100',
    description: 'Flat ₹100 off on all rides',
    discount_type: 'fixed',
    discount_value: 100,
        max_discount: null,
    min_ride_value: 200,
    valid_from: '2023-05-15T00:00:00',
    valid_until: '2023-07-15T23:59:59',
    usage_limit: null,
    times_used: 1245,
    is_active: true
  },
  {
    id: 'PROMO-003',
    code: 'WEEKEND25',
    description: '25% off on weekend rides',
    discount_type: 'percentage',
    discount_value: 25,
    max_discount: 100,
        min_ride_value: null,
    valid_from: '2023-06-01T00:00:00',
    valid_until: '2023-08-31T23:59:59',
    usage_limit: 5,
    times_used: 826,
    is_active: true
  },
  {
    id: 'PROMO-004',
    code: 'MONSOON20',
    description: '20% off during monsoon season',
    discount_type: 'percentage',
    discount_value: 20,
    max_discount: 75,
    min_ride_value: 150,
    valid_from: '2023-06-15T00:00:00',
    valid_until: '2023-09-15T23:59:59',
        usage_limit: null,
    times_used: 530,
    is_active: false
  }
];

// Format date from ISO string
function formatDate(dateString: string): string {
  const date = new Date(dateString);
  return new Intl.DateTimeFormat('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric'
  }).format(date);
}

// Format currency
function formatCurrency(amount: number): string {
  return `₹${amount.toFixed(2)}`;
}

export default function PromoCodesPage() {
  const auth = useRequireAuth();
  const [promoCodes, setPromoCodes] = useState<PromoCode[]>(MOCK_PROMO_CODES);
  const [searchTerm, setSearchTerm] = useState('');
  const [showAddModal, setShowAddModal] = useState(false);
  
  if (auth.isLoading) {
    return <div>Loading...</div>;
  }

  // Filter promo codes based on search
  const filteredCodes = promoCodes.filter(code => {
    return !searchTerm || 
      code.code.toLowerCase().includes(searchTerm.toLowerCase()) ||
      code.description.toLowerCase().includes(searchTerm.toLowerCase());
  });

    return (
    <DashboardLayout>
      <div className="space-y-6">
        <div className="flex justify-between items-center">
          <div>
            <h1 className="text-2xl font-bold">Promo Codes</h1>
            <p className="text-gray-500">Create and manage promotional offers for your customers</p>
          </div>
          <Button onClick={() => setShowAddModal(true)}>
            <Plus className="h-4 w-4 mr-2" />
            New Promo Code
          </Button>
        </div>

        {/* Stats Cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          <Card className="p-4">
            <div className="flex items-center gap-4">
              <div className="bg-blue-100 p-3 rounded-md">
                <Tag className="h-6 w-6 text-blue-600" />
              </div>
              <div>
                <p className="text-sm text-gray-500">Active Codes</p>
                <p className="text-xl font-semibold">{promoCodes.filter(code => code.is_active).length}</p>
              </div>
            </div>
          </Card>
          
          <Card className="p-4">
            <div className="flex items-center gap-4">
              <div className="bg-green-100 p-3 rounded-md">
                <Percent className="h-6 w-6 text-green-600" />
              </div>
              <div>
                <p className="text-sm text-gray-500">Total Redemptions</p>
                <p className="text-xl font-semibold">{promoCodes.reduce((sum, code) => sum + code.times_used, 0)}</p>
        </div>
      </div>
          </Card>
          
          <Card className="p-4">
            <div className="flex items-center gap-4">
              <div className="bg-yellow-100 p-3 rounded-md">
                <Calendar className="h-6 w-6 text-yellow-600" />
              </div>
              <div>
                <p className="text-sm text-gray-500">Expiring Soon</p>
                <p className="text-xl font-semibold">2</p>
              </div>
            </div>
          </Card>
          
          <Card className="p-4">
            <div className="flex items-center gap-4">
              <div className="bg-purple-100 p-3 rounded-md">
                <BarChart4 className="h-6 w-6 text-purple-600" />
              </div>
              <div>
                <p className="text-sm text-gray-500">Conversion Rate</p>
                <p className="text-xl font-semibold">24.5%</p>
              </div>
            </div>
          </Card>
        </div>

        {/* Promo Codes Table */}
        <Card>
          <CardHeader className="pb-3">
            <CardTitle>All Promo Codes</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="mb-6">
              <div className="relative w-full md:w-1/3">
              <Input
                placeholder="Search by code or description..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
              />
            </div>
          </div>

          <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-gray-200">
                    <th className="text-left py-3 px-4 font-medium text-gray-500">Code</th>
                    <th className="text-left py-3 px-4 font-medium text-gray-500">Description</th>
                    <th className="text-left py-3 px-4 font-medium text-gray-500">Discount</th>
                    <th className="text-left py-3 px-4 font-medium text-gray-500">Valid Period</th>
                    <th className="text-left py-3 px-4 font-medium text-gray-500">Usage</th>
                    <th className="text-left py-3 px-4 font-medium text-gray-500">Status</th>
                    <th className="text-right py-3 px-4 font-medium text-gray-500">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredCodes.map((code) => (
                    <tr key={code.id} className="border-b border-gray-100 hover:bg-gray-50">
                      <td className="py-3 px-4 font-medium uppercase">{code.code}</td>
                      <td className="py-3 px-4">
                        <div className="text-gray-800 max-w-xs truncate">
                          {code.description}
                        </div>
                      </td>
                      <td className="py-3 px-4">
                        {code.discount_type === 'percentage' ? (
                          <div>
                            <span className="font-medium">{code.discount_value}%</span>
                            {code.max_discount && (
                              <span className="text-gray-500 text-xs block">
                                Up to {formatCurrency(code.max_discount)}
                          </span>
                        )}
                          </div>
                        ) : (
                          <span className="font-medium">{formatCurrency(code.discount_value)}</span>
                        )}
                      </td>
                      <td className="py-3 px-4">
                        <div className="text-gray-800">
                          {formatDate(code.valid_from)} - {formatDate(code.valid_until)}
                        </div>
                      </td>
                      <td className="py-3 px-4">
                        <div>
                          <span className="font-medium">{code.times_used}</span>
                          {code.usage_limit && (
                            <span className="text-gray-500 text-xs block">
                              Limit: {code.usage_limit} per user
                            </span>
                          )}
                        </div>
                      </td>
                      <td className="py-3 px-4">
                        {code.is_active ? (
                          <div className="flex items-center space-x-1">
                            <CheckCircle className="h-4 w-4 text-green-500" />
                            <span className="text-green-700">Active</span>
                          </div>
                        ) : (
                          <div className="flex items-center space-x-1">
                            <XCircle className="h-4 w-4 text-gray-400" />
                            <span className="text-gray-500">Inactive</span>
                          </div>
                        )}
                      </td>
                      <td className="py-3 px-4 text-right">
                        <div className="flex justify-end space-x-2">
                          <Button variant="ghost" size="sm">
                            <Edit className="h-4 w-4" />
                          </Button>
                          <Button variant="ghost" size="sm">
                            <Trash2 className="h-4 w-4 text-red-500" />
                          </Button>
                        </div>
                      </td>
                    </tr>
                  ))}
              </tbody>
            </table>
          </div>
          </CardContent>
        </Card>
      </div>
    </DashboardLayout>
  );
} 
