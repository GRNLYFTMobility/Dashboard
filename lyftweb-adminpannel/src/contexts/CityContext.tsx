'use client';

import React, { createContext, useState, useContext, useEffect, ReactNode } from 'react';
import { getActiveCities } from '../services/cityService';
import type { City } from '../services/cityService';

interface CityContextType {
  cities: City[];
  selectedCityId: string | null;
  setSelectedCityId: (cityId: string | null) => void;
  selectedCity: City | null;
  isLoading: boolean;
}

const CityContext = createContext<CityContextType | undefined>(undefined);

export function CityProvider({ children }: { children: ReactNode }) {
  const [cities, setCities] = useState<City[]>([]);
  const [selectedCityId, setSelectedCityId] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  // Load cities on mount
  useEffect(() => {
    const loadCities = async () => {
      try {
        setIsLoading(true);
        const citiesData = await getActiveCities();
        setCities(citiesData);
        
        // If we have cities and no selected city, set the first one as default
        if (citiesData.length > 0 && !selectedCityId) {
          setSelectedCityId(citiesData[0].id);
        }
      } catch (error) {
        console.error('Error loading cities:', error);
      } finally {
        setIsLoading(false);
      }
    };

    loadCities();
  }, []);

  // Find the selected city object
  const selectedCity = selectedCityId 
    ? cities.find(city => city.id === selectedCityId) || null 
    : null;

  return (
    <CityContext.Provider 
      value={{ 
        cities, 
        selectedCityId, 
        setSelectedCityId, 
        selectedCity,
        isLoading 
      }}
    >
      {children}
    </CityContext.Provider>
  );
}

// Custom hook to use the city context
export function useCity() {
  const context = useContext(CityContext);
  
  if (context === undefined) {
    throw new Error('useCity must be used within a CityProvider');
  }
  
  return context;
} 
