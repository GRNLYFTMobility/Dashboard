'use client';

import React, { useState } from 'react';
import { useRequireAuth } from '../../hooks/useAuth';
import DashboardLayout from '../../layouts/DashboardLayout';
import { Card, CardHeader, CardTitle, CardContent } from '../../components/Card';
import { Button } from '../../components/Button';
import { Input } from '../../components/Input';
import { Calculator, Plus, Edit, Trash2, Info, DollarSign, Clock, Zap, Map, BarChart4 } from 'lucide-react';
import { ServiceType, SERVICES } from '../../constants';

// Types for pricing models
type PricingModel = {
  id: string;
  name: string;
  description: string;
  serviceType: ServiceType;
  baseFare: number;
  perKmRate: number;
  perMinuteRate: number;
  minFare: number;
  cancellationFee: number;
  waitingChargePerMinute: number;
  surgeMultiplierRange: [number, number];
  isActive: boolean;
  zoneBased: boolean;
  timeOfDayPricing: boolean;
  demandBasedPricing: boolean;
  createdAt: string;
};

// Mock data for pricing models
const MOCK_PRICING_MODELS: PricingModel[] = [
  {
    id: 'PRICING-001',
    name: 'Standard Cab Pricing',
    description: 'Default pricing model for cab services across all zones',
    serviceType: ServiceType.CAB,
    baseFare: 50,
    perKmRate: 15,
    perMinuteRate: 2,
    minFare: 60,
    cancellationFee: 30,
    waitingChargePerMinute: 2,
    surgeMultiplierRange: [1.0, 2.5],
    isActive: true,
    zoneBased: true,
    timeOfDayPricing: true,
    demandBasedPricing: true,
    createdAt: '2023-04-15T10:00:00',
  },
  {
    id: 'PRICING-002',
    name: 'Economy Bike Pricing',
    description: 'Affordable pricing for bike rides',
    serviceType: ServiceType.BIKE,
    baseFare: 20,
    perKmRate: 7,
    perMinuteRate: 1,
    minFare: 25,
    cancellationFee: 15,
    waitingChargePerMinute: 1,
    surgeMultiplierRange: [1.0, 2.0],
    isActive: true,
    zoneBased: true,
    timeOfDayPricing: false,
    demandBasedPricing: true,
    createdAt: '2023-04-20T11:30:00',
  },
  {
    id: 'PRICING-003',
    name: 'Auto Rickshaw Standard',
    description: 'Standard pricing for auto services',
    serviceType: ServiceType.AUTO,
    baseFare: 30,
    perKmRate: 10,
    perMinuteRate: 1.5,
    minFare: 35,
    cancellationFee: 20,
    waitingChargePerMinute: 1.5,
    surgeMultiplierRange: [1.0, 1.8],
    isActive: true,
    zoneBased: false,
    timeOfDayPricing: false,
    demandBasedPricing: false,
    createdAt: '2023-05-01T09:15:00',
  },
  {
    id: 'PRICING-004',
    name: 'Toto E-Rickshaw',
    description: 'Environmentally friendly e-rickshaw pricing',
    serviceType: ServiceType.TOTO,
    baseFare: 25,
    perKmRate: 8,
    perMinuteRate: 1,
    minFare: 30,
    cancellationFee: 15,
    waitingChargePerMinute: 1,
    surgeMultiplierRange: [1.0, 1.5],
    isActive: true,
    zoneBased: false,
    timeOfDayPricing: false,
    demandBasedPricing: false,
    createdAt: '2023-05-05T14:20:00',
  },
  {
    id: 'PRICING-005',
    name: 'Premium Cab Experience',
    description: 'Luxury cab service with premium pricing',
    serviceType: ServiceType.CAB,
    baseFare: 100,
    perKmRate: 25,
    perMinuteRate: 3,
    minFare: 120,
    cancellationFee: 50,
    waitingChargePerMinute: 3,
    surgeMultiplierRange: [1.0, 3.0],
    isActive: false,
    zoneBased: true,
    timeOfDayPricing: true,
    demandBasedPricing: true,
    createdAt: '2023-05-10T16:45:00',
  },
];

// Utility functions
function formatCurrency(amount: number): string {
  return `₹${amount.toFixed(2)}`;
}

function formatDate(dateString: string): string {
  const date = new Date(dateString);
  return new Intl.DateTimeFormat('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  }).format(date);
}

function getServiceIcon(serviceType: ServiceType) {
  switch (serviceType) {
    case ServiceType.CAB:
      return <div className="p-2 rounded-md bg-blue-100 text-blue-600">Car</div>;
    case ServiceType.BIKE:
      return <div className="p-2 rounded-md bg-green-100 text-green-600">Bike</div>;
    case ServiceType.AUTO:
      return <div className="p-2 rounded-md bg-yellow-100 text-yellow-600">Auto</div>;
    case ServiceType.TOTO:
      return <div className="p-2 rounded-md bg-purple-100 text-purple-600">Toto</div>;
    default:
      return null;
  }
}

export default function PricingPage() {
  const auth = useRequireAuth();
  const [pricingModels, setPricingModels] = useState<PricingModel[]>(MOCK_PRICING_MODELS);
  const [searchTerm, setSearchTerm] = useState('');
  const [serviceFilter, setServiceFilter] = useState<ServiceType | 'all'>('all');
  const [showAddModal, setShowAddModal] = useState(false);
  const [selectedModel, setSelectedModel] = useState<PricingModel | null>(null);
  const [activeTab, setActiveTab] = useState('basic');
  const [showFareCalculator, setShowFareCalculator] = useState(false);
  const [calculatorInputs, setCalculatorInputs] = useState({
    distance: 10,
    duration: 30,
    modelId: MOCK_PRICING_MODELS[0].id,
    timeOfDay: 'standard',
    zone: 'standard',
    demand: 'normal'
  });
  
  if (auth.isLoading) {
    return <div>Loading...</div>;
  }

  // Filter pricing models based on search and service filter
  const filteredModels = pricingModels.filter(model => {
    const matchesSearch = !searchTerm || 
      model.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      model.description.toLowerCase().includes(searchTerm.toLowerCase());
    
    const matchesService = serviceFilter === 'all' || model.serviceType === serviceFilter;
    
    return matchesSearch && matchesService;
  });

  // Calculate sample fare based on inputs
  const calculateFare = () => {
    const model = pricingModels.find(m => m.id === calculatorInputs.modelId);
    if (!model) return { baseFare: 0, distanceFare: 0, timeFare: 0, subtotal: 0, surge: 0, total: 0 };
    
    const baseFare = model.baseFare;
    const distanceFare = calculatorInputs.distance * model.perKmRate;
    const timeFare = calculatorInputs.duration * model.perMinuteRate;
    let subtotal = baseFare + distanceFare + timeFare;
    
    // Apply minimum fare
    if (subtotal < model.minFare) {
      subtotal = model.minFare;
    }
    
    // Calculate surge multiplier
    let surgeMultiplier = 1.0;
    if (model.demandBasedPricing) {
      switch(calculatorInputs.demand) {
        case 'high':
          surgeMultiplier = (model.surgeMultiplierRange[0] + model.surgeMultiplierRange[1]) / 2;
          break;
        case 'very-high':
          surgeMultiplier = model.surgeMultiplierRange[1];
          break;
        default:
          surgeMultiplier = 1.0;
      }
    }
    
    // Apply time of day pricing
    if (model.timeOfDayPricing && calculatorInputs.timeOfDay === 'night') {
      surgeMultiplier += 0.25;
    }
    
    // Apply zone-based pricing
    let zoneMultiplier = 1.0;
    if (model.zoneBased && calculatorInputs.zone === 'premium') {
      zoneMultiplier = 1.2;
    }
    
    const surge = subtotal * (surgeMultiplier - 1) * zoneMultiplier;
    const total = subtotal * surgeMultiplier * zoneMultiplier;
    
    return {
      baseFare,
      distanceFare,
      timeFare,
      subtotal,
      surge,
      total
    };
  };

  const fareCalculation = calculateFare();

  return (
    <DashboardLayout>
      <div className="space-y-6">
        <div className="flex justify-between items-center">
          <div>
            <h1 className="text-2xl font-bold">Pricing Management</h1>
            <p className="text-gray-500">Configure and manage fare models across services</p>
          </div>
          <div className="flex gap-2">
            <Button variant="outline" onClick={() => setShowFareCalculator(true)}>
              <Calculator className="h-4 w-4 mr-2" />
              Fare Calculator
            </Button>
            <Button onClick={() => setShowAddModal(true)}>
              <Plus className="h-4 w-4 mr-2" />
              New Pricing Model
            </Button>
          </div>
        </div>

        {/* Stats Cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          <Card className="p-4">
            <div className="flex items-center gap-4">
              <div className="bg-blue-100 p-3 rounded-md">
                <DollarSign className="h-6 w-6 text-blue-600" />
              </div>
              <div>
                <p className="text-sm text-gray-500">Base Cab Fare</p>
                <p className="text-xl font-semibold">{formatCurrency(pricingModels.find(m => m.serviceType === ServiceType.CAB && m.isActive)?.baseFare || 0)}</p>
              </div>
            </div>
          </Card>
          
          <Card className="p-4">
            <div className="flex items-center gap-4">
              <div className="bg-green-100 p-3 rounded-md">
                <Zap className="h-6 w-6 text-green-600" />
              </div>
              <div>
                <p className="text-sm text-gray-500">Active Pricing Models</p>
                <p className="text-xl font-semibold">{pricingModels.filter(m => m.isActive).length}</p>
              </div>
            </div>
          </Card>
          
          <Card className="p-4">
            <div className="flex items-center gap-4">
              <div className="bg-yellow-100 p-3 rounded-md">
                <Map className="h-6 w-6 text-yellow-600" />
              </div>
              <div>
                <p className="text-sm text-gray-500">Zone-Based Models</p>
                <p className="text-xl font-semibold">{pricingModels.filter(m => m.zoneBased).length}</p>
              </div>
            </div>
          </Card>
          
          <Card className="p-4">
            <div className="flex items-center gap-4">
              <div className="bg-purple-100 p-3 rounded-md">
                <BarChart4 className="h-6 w-6 text-purple-600" />
              </div>
              <div>
                <p className="text-sm text-gray-500">Surge Enabled</p>
                <p className="text-xl font-semibold">{pricingModels.filter(m => m.demandBasedPricing).length}</p>
              </div>
            </div>
          </Card>
        </div>

        {/* Filtering and Search */}
        <Card>
          <CardHeader className="pb-3">
            <CardTitle>Pricing Models</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex flex-col md:flex-row gap-4 mb-6">
              <div className="relative w-full md:w-1/3">
                <input
                  type="text"
                  placeholder="Search by name or description..."
                  className="w-full px-4 py-2 border border-gray-300 rounded-md"
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                />
              </div>
              <div className="flex gap-2">
                <button
                  onClick={() => setServiceFilter('all')}
                  className={`px-3 py-2 rounded-md ${serviceFilter === 'all' ? 'bg-gray-200' : 'bg-gray-100 hover:bg-gray-200'}`}
                >
                  All
                </button>
                {SERVICES.map(service => (
                  <button
                    key={service.id}
                    onClick={() => setServiceFilter(service.id)}
                    className={`px-3 py-2 rounded-md ${serviceFilter === service.id ? 'bg-gray-200' : 'bg-gray-100 hover:bg-gray-200'}`}
                  >
                    {service.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Pricing Models Table */}
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-gray-200">
                    <th className="text-left py-3 px-4 font-medium text-gray-500">Service</th>
                    <th className="text-left py-3 px-4 font-medium text-gray-500">Name</th>
                    <th className="text-left py-3 px-4 font-medium text-gray-500">Base Fare</th>
                    <th className="text-left py-3 px-4 font-medium text-gray-500">Per KM</th>
                    <th className="text-left py-3 px-4 font-medium text-gray-500">Per Min</th>
                    <th className="text-left py-3 px-4 font-medium text-gray-500">Features</th>
                    <th className="text-left py-3 px-4 font-medium text-gray-500">Status</th>
                    <th className="text-right py-3 px-4 font-medium text-gray-500">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredModels.map((model) => (
                    <tr key={model.id} className="border-b border-gray-100 hover:bg-gray-50">
                      <td className="py-3 px-4">
                        {getServiceIcon(model.serviceType)}
                      </td>
                      <td className="py-3 px-4">
                        <div>
                          <div className="font-medium">{model.name}</div>
                          <div className="text-gray-500 text-xs">{model.description}</div>
                        </div>
                      </td>
                      <td className="py-3 px-4">
                        {formatCurrency(model.baseFare)}
                      </td>
                      <td className="py-3 px-4">
                        {formatCurrency(model.perKmRate)}
                      </td>
                      <td className="py-3 px-4">
                        {formatCurrency(model.perMinuteRate)}
                      </td>
                      <td className="py-3 px-4">
                        <div className="flex gap-1">
                          {model.zoneBased && (
                            <span className="inline-flex items-center px-2 py-1 text-xs font-medium rounded-full bg-blue-100 text-blue-800">
                              Zone
                            </span>
                          )}
                          {model.timeOfDayPricing && (
                            <span className="inline-flex items-center px-2 py-1 text-xs font-medium rounded-full bg-purple-100 text-purple-800">
                              Time
                            </span>
                          )}
                          {model.demandBasedPricing && (
                            <span className="inline-flex items-center px-2 py-1 text-xs font-medium rounded-full bg-yellow-100 text-yellow-800">
                              Surge
                            </span>
                          )}
                        </div>
                      </td>
                      <td className="py-3 px-4">
                        <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${
                          model.isActive ? 'bg-green-100 text-green-800' : 'bg-gray-100 text-gray-800'
                        }`}>
                          {model.isActive ? 'Active' : 'Inactive'}
                        </span>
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

      {/* Fare Calculator Modal */}
      {showFareCalculator && (
        <div className="fixed inset-0 bg-gray-600 bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg shadow-lg w-full max-w-2xl mx-4 overflow-hidden">
            <div className="flex justify-between items-center p-4 border-b border-gray-200">
              <h3 className="text-lg font-medium">Fare Calculator</h3>
              <button onClick={() => setShowFareCalculator(false)} className="text-gray-500 hover:text-gray-700">
                <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            </div>
            
            <div className="p-6">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-6">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Pricing Model</label>
                  <select
                    className="w-full px-3 py-2 border border-gray-300 rounded-md"
                    value={calculatorInputs.modelId}
                    onChange={(e) => setCalculatorInputs({...calculatorInputs, modelId: e.target.value})}
                  >
                    {pricingModels.map(model => (
                      <option key={model.id} value={model.id}>{model.name}</option>
                    ))}
                  </select>
                </div>
                
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Time of Day</label>
                  <select
                    className="w-full px-3 py-2 border border-gray-300 rounded-md"
                    value={calculatorInputs.timeOfDay}
                    onChange={(e) => setCalculatorInputs({...calculatorInputs, timeOfDay: e.target.value})}
                  >
                    <option value="standard">Standard (Day)</option>
                    <option value="night">Night (10PM - 6AM)</option>
                  </select>
                </div>
                
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Distance (km)</label>
                  <input
                    type="number"
                    className="w-full px-3 py-2 border border-gray-300 rounded-md"
                    value={calculatorInputs.distance}
                    onChange={(e) => setCalculatorInputs({...calculatorInputs, distance: parseFloat(e.target.value) || 0})}
                    min="0"
                    step="0.1"
                  />
                </div>
                
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Duration (minutes)</label>
                  <input
                    type="number"
                    className="w-full px-3 py-2 border border-gray-300 rounded-md"
                    value={calculatorInputs.duration}
                    onChange={(e) => setCalculatorInputs({...calculatorInputs, duration: parseFloat(e.target.value) || 0})}
                    min="0"
                    step="1"
                  />
                </div>
                
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Zone Type</label>
                  <select
                    className="w-full px-3 py-2 border border-gray-300 rounded-md"
                    value={calculatorInputs.zone}
                    onChange={(e) => setCalculatorInputs({...calculatorInputs, zone: e.target.value})}
                  >
                    <option value="standard">Standard Zone</option>
                    <option value="premium">Premium Zone</option>
                  </select>
                </div>
                
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Demand Level</label>
                  <select
                    className="w-full px-3 py-2 border border-gray-300 rounded-md"
                    value={calculatorInputs.demand}
                    onChange={(e) => setCalculatorInputs({...calculatorInputs, demand: e.target.value})}
                  >
                    <option value="normal">Normal</option>
                    <option value="high">High</option>
                    <option value="very-high">Very High</option>
                  </select>
                </div>
              </div>
              
              <div className="border rounded-lg overflow-hidden">
                <div className="bg-gray-50 px-4 py-3 border-b">
                  <h4 className="font-medium">Fare Breakdown</h4>
                </div>
                <div className="p-4 space-y-3">
                  <div className="flex justify-between items-center">
                    <span className="text-gray-600">Base Fare</span>
                    <span>{formatCurrency(fareCalculation.baseFare)}</span>
                  </div>
                  <div className="flex justify-between items-center">
                    <span className="text-gray-600">Distance Charge ({calculatorInputs.distance} km)</span>
                    <span>{formatCurrency(fareCalculation.distanceFare)}</span>
                  </div>
                  <div className="flex justify-between items-center">
                    <span className="text-gray-600">Time Charge ({calculatorInputs.duration} min)</span>
                    <span>{formatCurrency(fareCalculation.timeFare)}</span>
                  </div>
                  <div className="border-t pt-2 flex justify-between items-center">
                    <span className="font-medium">Subtotal</span>
                    <span>{formatCurrency(fareCalculation.subtotal)}</span>
                  </div>
                  {fareCalculation.surge > 0 && (
                    <div className="flex justify-between items-center text-amber-600">
                      <span>Surge Pricing</span>
                      <span>+{formatCurrency(fareCalculation.surge)}</span>
                    </div>
                  )}
                  <div className="border-t pt-2 mt-2 flex justify-between items-center font-bold">
                    <span>Total Fare</span>
                    <span className="text-lg">{formatCurrency(fareCalculation.total)}</span>
                  </div>
                </div>
              </div>
            </div>
            
            <div className="flex justify-end gap-2 p-4 border-t border-gray-200">
              <Button variant="outline" onClick={() => setShowFareCalculator(false)}>
                Close
              </Button>
            </div>
          </div>
        </div>
      )}
    </DashboardLayout>
  );
} 
