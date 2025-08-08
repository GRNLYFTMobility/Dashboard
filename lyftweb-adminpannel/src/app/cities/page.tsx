'use client';

import React, { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { PlusCircle, Edit, Trash, MapPin, Check, X } from 'lucide-react';
import DashboardLayout from '../../layouts/DashboardLayout';
import { Card, CardHeader, CardTitle, CardContent } from '../../components/Card';
import { Button } from '../../components/Button';
import { Input } from '../../components/Input';
import { getAllCities, deleteCity } from '../../services/cityService';
import type { City } from '../../services/cityService';

export default function CitiesPage() {
  const [cities, setCities] = useState<City[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const router = useRouter();

  useEffect(() => {
    loadCities();
  }, []);

  async function loadCities() {
    setLoading(true);
    try {
      const citiesData = await getAllCities();
      setCities(citiesData);
    } catch (error) {
      console.error('Error loading cities:', error);
      // Handle error, maybe show a toast notification
    } finally {
      setLoading(false);
    }
  }

  const handleCreateCity = () => {
    router.push('/cities/create');
  };

  const handleEditCity = (cityId: string) => {
    router.push(`/cities/${cityId}`);
  };

  const handleDeleteCity = async (cityId: string) => {
    if (confirm('Are you sure you want to delete this city? This action cannot be undone.')) {
      try {
        await deleteCity(cityId);
        await loadCities(); // Reload cities after deletion
      } catch (error: any) {
        alert(`Failed to delete city: ${error.message}`);
      }
    }
  };

  // Filter cities based on search query
  const filteredCities = cities.filter(city => 
    city.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
    city.code.toLowerCase().includes(searchQuery.toLowerCase())
  );

  return (
    <DashboardLayout>
      <div className="flex justify-between items-center mb-6">
        <h1 className="text-2xl font-bold">Cities Management</h1>
        <Button onClick={handleCreateCity}>
          <PlusCircle className="w-4 h-4 mr-2" />
          Add New City
        </Button>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>All Cities</CardTitle>
          <div className="w-full max-w-xs">
            <Input
              placeholder="Search cities..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
            />
          </div>
        </CardHeader>
        <CardContent>
          {loading ? (
            <div className="flex justify-center items-center h-40">
              <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-gray-800"></div>
            </div>
          ) : filteredCities.length === 0 ? (
            <div className="text-center py-10">
              <p className="text-gray-500">No cities found. Create your first city to get started.</p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full border-collapse">
                <thead>
                  <tr className="bg-gray-50 border-b">
                    <th className="px-4 py-3 text-left text-sm font-medium text-gray-600">Name</th>
                    <th className="px-4 py-3 text-left text-sm font-medium text-gray-600">Code</th>
                    <th className="px-4 py-3 text-left text-sm font-medium text-gray-600">Description</th>
                    <th className="px-4 py-3 text-left text-sm font-medium text-gray-600">Status</th>
                    <th className="px-4 py-3 text-left text-sm font-medium text-gray-600">Timezone</th>
                    <th className="px-4 py-3 text-left text-sm font-medium text-gray-600">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredCities.map((city) => (
                    <tr key={city.id} className="border-b hover:bg-gray-50">
                      <td className="px-4 py-3 text-sm">{city.name}</td>
                      <td className="px-4 py-3 text-sm font-mono">{city.code}</td>
                      <td className="px-4 py-3 text-sm">{city.description || '-'}</td>
                      <td className="px-4 py-3 text-sm">
                        {city.is_active ? (
                          <span className="px-2 py-1 rounded-full text-xs bg-green-100 text-green-800 flex items-center w-fit">
                            <Check className="w-3 h-3 mr-1" /> Active
                          </span>
                        ) : (
                          <span className="px-2 py-1 rounded-full text-xs bg-red-100 text-red-800 flex items-center w-fit">
                            <X className="w-3 h-3 mr-1" /> Inactive
                          </span>
                        )}
                      </td>
                      <td className="px-4 py-3 text-sm">{city.timezone}</td>
                      <td className="px-4 py-3 text-sm">
                        <div className="flex space-x-2">
                          <Button 
                            variant="outline" 
                            size="sm" 
                            onClick={() => handleEditCity(city.id)}
                          >
                            <Edit className="w-4 h-4" />
                          </Button>
                          <Button 
                            variant="outline" 
                            size="sm"
                            className="text-red-500 hover:text-red-700"
                            onClick={() => handleDeleteCity(city.id)}
                          >
                            <Trash className="w-4 h-4" />
                          </Button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </CardContent>
      </Card>
    </DashboardLayout>
  );
} 
