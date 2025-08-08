'use client';

import React, { useState, useEffect } from 'react';
import { ChevronDown, Check } from 'lucide-react';
import { getActiveCities } from '../services/cityService';
import type { City } from '../services/cityService';

interface CitySelectorProps {
  value: string | null;
  onChange: (cityId: string | null) => void;
  includeAllCities?: boolean;
  placeholder?: string;
  className?: string;
}

export default function CitySelector({
  value,
  onChange,
  includeAllCities = true,
  placeholder = 'Select City',
  className = '',
}: CitySelectorProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [cities, setCities] = useState<City[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedCity, setSelectedCity] = useState<City | null>(null);

  useEffect(() => {
    loadCities();
  }, []);

  // Update selected city when value changes
  useEffect(() => {
    if (value) {
      const city = cities.find(c => c.id === value) || null;
      setSelectedCity(city);
    } else {
      setSelectedCity(null);
    }
  }, [value, cities]);

  async function loadCities() {
    try {
      setLoading(true);
      const citiesData = await getActiveCities();
      setCities(citiesData);
      
      // If value is set and found in cities, set the selected city
      if (value) {
        const city = citiesData.find(c => c.id === value) || null;
        setSelectedCity(city);
      }
    } catch (error) {
      console.error('Error loading cities:', error);
    } finally {
      setLoading(false);
    }
  }

  function handleSelectCity(city: City | null) {
    setSelectedCity(city);
    onChange(city?.id || null);
    setIsOpen(false);
  }

  return (
    <div className={`relative ${className}`}>
      <button
        type="button"
        className="flex items-center justify-between w-full px-3 py-2 text-sm border border-gray-300 rounded-md shadow-sm bg-white hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-blue-500"
        onClick={() => setIsOpen(!isOpen)}
        disabled={loading}
      >
        {loading ? (
          <span className="text-gray-400">Loading cities...</span>
        ) : selectedCity ? (
          <div className="flex items-center">
            <span className="font-medium">{selectedCity.name}</span>
            <span className="ml-1 text-xs text-gray-500">({selectedCity.code})</span>
          </div>
        ) : (
          <span className="text-gray-500">{placeholder}</span>
        )}
        <ChevronDown className="ml-2 h-4 w-4 text-gray-500" />
      </button>

      {isOpen && (
        <div className="absolute z-10 mt-1 w-full bg-white shadow-lg max-h-60 rounded-md overflow-auto">
          <ul className="py-1">
            {includeAllCities && (
              <li 
                className="px-3 py-2 text-sm hover:bg-gray-100 cursor-pointer flex items-center justify-between"
                onClick={() => handleSelectCity(null)}
              >
                <span>All Cities</span>
                {!selectedCity && <Check className="h-4 w-4 text-blue-500" />}
              </li>
            )}
            {cities.map((city) => (
              <li 
                key={city.id}
                className="px-3 py-2 text-sm hover:bg-gray-100 cursor-pointer flex items-center justify-between"
                onClick={() => handleSelectCity(city)}
              >
                <div className="flex items-center">
                  <span>{city.name}</span>
                  <span className="ml-1 text-xs text-gray-500">({city.code})</span>
                </div>
                {selectedCity?.id === city.id && <Check className="h-4 w-4 text-blue-500" />}
              </li>
            ))}
            {cities.length === 0 && !loading && (
              <li className="px-3 py-2 text-sm text-gray-500">
                No cities available
              </li>
            )}
          </ul>
        </div>
      )}
    </div>
  );
} 
