'use client';

import React, { useState, useEffect } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { ArrowLeft, Save, Trash } from 'lucide-react';
import DashboardLayout from '../../../layouts/DashboardLayout';
import { Card, CardHeader, CardTitle, CardContent, CardFooter } from '../../../components/Card';
import { Button } from '../../../components/Button';
import { Input } from '../../../components/Input';
import { getCityById, updateCity, deleteCity, createCity } from '../../../services/cityService';
import type { City } from '../../../services/cityService';

// Define a reusable form component for creating/editing cities
interface CityFormData {
  name: string;
  code: string;
  description: string;
  is_active: boolean;
  timezone: string;
}

export default function EditCityPage() {
  const params = useParams();
  const cityId = params.id as string;
  const isCreateMode = cityId === 'create';
  const router = useRouter();

  const [city, setCity] = useState<CityFormData>({
    name: '',
    code: '',
    description: '',
    is_active: true,
    timezone: 'Asia/Kolkata'
  });

  const [loading, setLoading] = useState(!isCreateMode);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!isCreateMode) {
      loadCity();
    }
  }, [cityId, isCreateMode]);

  async function loadCity() {
    try {
      const cityData = await getCityById(cityId);
      setCity({
        name: cityData.name,
        code: cityData.code,
        description: cityData.description || '',
        is_active: cityData.is_active,
        timezone: cityData.timezone
      });
    } catch (error: any) {
      setError(`Failed to load city: ${error.message}`);
    } finally {
      setLoading(false);
    }
  }

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value, type, checked } = e.target;
    setCity({
      ...city,
      [name]: type === 'checkbox' ? checked : value
    });
  };

  const handleSave = async () => {
    setSaving(true);
    setError(null);

    try {
      // Validate form data
      if (!city.name.trim()) {
        throw new Error('City name is required');
      }

      if (!city.code.trim()) {
        throw new Error('City code is required');
      }

      if (isCreateMode) {
        // Create new city
        await createCity({
          name: city.name,
          code: city.code.toUpperCase(),
          description: city.description || null,
          is_active: city.is_active,
          timezone: city.timezone
        });
      } else {
        // Update existing city
        await updateCity(cityId, {
          name: city.name,
          code: city.code.toUpperCase(),
          description: city.description || null,
          is_active: city.is_active,
          timezone: city.timezone
        });
      }

      // Navigate back to cities list
      router.push('/cities');
    } catch (error: any) {
      setError(`Failed to save city: ${error.message}`);
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (confirm('Are you sure you want to delete this city? This action cannot be undone.')) {
      try {
        await deleteCity(cityId);
        router.push('/cities');
      } catch (error: any) {
        setError(`Failed to delete city: ${error.message}`);
      }
    }
  };

  return (
    <DashboardLayout>
      <div className="flex justify-between items-center mb-6">
        <div className="flex items-center">
          <Button
            variant="ghost"
            size="sm"
            onClick={() => router.push('/cities')}
            className="mr-4"
          >
            <ArrowLeft className="w-4 h-4 mr-2" />
            Back to Cities
          </Button>
          <h1 className="text-2xl font-bold">
            {isCreateMode ? 'Create New City' : `Edit City: ${city.name}`}
          </h1>
        </div>
        {!isCreateMode && (
          <Button
            variant="outline"
            className="text-red-500 hover:text-red-700"
            onClick={handleDelete}
          >
            <Trash className="w-4 h-4 mr-2" />
            Delete City
          </Button>
        )}
      </div>

      {loading ? (
        <div className="flex justify-center items-center h-40">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-gray-800"></div>
        </div>
      ) : (
        <Card>
          <CardHeader>
            <CardTitle>{isCreateMode ? 'City Details' : 'Edit City Details'}</CardTitle>
          </CardHeader>
          <CardContent>
            {error && (
              <div className="bg-red-50 text-red-600 p-3 rounded-md mb-4">
                {error}
              </div>
            )}

            <div className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label htmlFor="name" className="block text-sm font-medium text-gray-700 mb-1">
                    City Name *
                  </label>
                  <Input
                    id="name"
                    name="name"
                    placeholder="Enter city name"
                    value={city.name}
                    onChange={handleInputChange}
                    required
                  />
                </div>
                <div>
                  <label htmlFor="code" className="block text-sm font-medium text-gray-700 mb-1">
                    City Code *
                  </label>
                  <Input
                    id="code"
                    name="code"
                    placeholder="e.g., MUM, DEL, BLR"
                    value={city.code}
                    onChange={handleInputChange}
                    required
                    maxLength={5}
                    className="uppercase"
                  />
                  <p className="text-xs text-gray-500 mt-1">
                    Short code used for identification (max 5 characters)
                  </p>
                </div>
              </div>

              <div>
                <label htmlFor="description" className="block text-sm font-medium text-gray-700 mb-1">
                  Description
                </label>
                <Input
                  id="description"
                  name="description"
                  placeholder="Brief description about this city"
                  value={city.description}
                  onChange={handleInputChange}
                />
              </div>

              <div>
                <label htmlFor="timezone" className="block text-sm font-medium text-gray-700 mb-1">
                  Timezone
                </label>
                <Input
                  id="timezone"
                  name="timezone"
                  placeholder="Asia/Kolkata"
                  value={city.timezone}
                  onChange={handleInputChange}
                />
                <p className="text-xs text-gray-500 mt-1">
                  Standard IANA timezone identifier
                </p>
              </div>

              <div className="flex items-center">
                <input
                  type="checkbox"
                  id="is_active"
                  name="is_active"
                  checked={city.is_active}
                  onChange={handleInputChange}
                  className="h-4 w-4 text-blue-600 border-gray-300 rounded focus:ring-blue-500"
                />
                <label htmlFor="is_active" className="ml-2 block text-sm text-gray-700">
                  Active Status
                </label>
                <span className="ml-2 text-xs text-gray-500">
                  (Inactive cities will not appear in dropdown filters)
                </span>
              </div>
            </div>
          </CardContent>
          <CardFooter className="flex justify-end space-x-4">
            <Button
              variant="outline"
              onClick={() => router.push('/cities')}
              disabled={saving}
            >
              Cancel
            </Button>
            <Button
              onClick={handleSave}
              disabled={saving}
            >
              {saving ? (
                <>
                  <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white mr-2"></div>
                  Saving...
                </>
              ) : (
                <>
                  <Save className="w-4 h-4 mr-2" />
                  Save City
                </>
              )}
            </Button>
          </CardFooter>
        </Card>
      )}
    </DashboardLayout>
  );
} 