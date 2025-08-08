# Multi-City Support

This document outlines the implementation of multi-city support in the Lyft Admin Panel.

## Overview

The multi-city support feature allows administrators to:

1. Create and manage multiple cities within the admin panel
2. Filter operational zones, pricing regions, and other data by city
3. Set different configurations for each city
4. Switch between cities using a global city selector

## Database Changes

The implementation adds a new `cities` table and links existing `pricing_regions` to cities:

```sql
CREATE TABLE IF NOT EXISTS cities (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  name TEXT NOT NULL UNIQUE,
  code TEXT NOT NULL UNIQUE, -- Short code for the city (e.g., DEL, MUM, BLR)
  description TEXT,
  is_active BOOLEAN DEFAULT true,
  coordinates JSONB, -- Central coordinates for the city (latitude, longitude)
  boundary_polygon JSONB, -- GeoJSON polygon representing the city boundary
  timezone TEXT DEFAULT 'Asia/Kolkata',
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT now()
);

-- Add city_id to pricing_regions
ALTER TABLE IF EXISTS pricing_regions
ADD COLUMN IF NOT EXISTS city_id UUID REFERENCES cities(id);
```

## Database Migration

To apply the database changes, run the migration script:

```bash
psql -d your_database_name -f src/sql/multi_city_support.sql
```

The migration script will:
1. Create the `cities` table
2. Add a `city_id` column to `pricing_regions`
3. Create necessary indexes
4. Create a default "Delhi" city
5. Associate all existing pricing regions with Delhi
6. Add sample cities (Mumbai, Bangalore, Hyderabad, Chennai, Kolkata)
7. Create helper functions for querying city data

## Components

### CitySelector

A reusable React component for selecting cities:

```jsx
<CitySelector 
  value={selectedCityId}
  onChange={setSelectedCityId}
  className="w-48"
/>
```

### CityContext

A React context provider for managing the selected city across the application:

```jsx
// In your component
import { useCity } from '../contexts/CityContext';

function MyComponent() {
  const { selectedCityId, setSelectedCityId, selectedCity } = useCity();
  
  // Use selectedCityId for filtering API calls
  // Use selectedCity for displaying city details
}
```

## Services

### cityService.ts

A service for CRUD operations on cities:

```typescript
import { getAllCities, getCityById, createCity, updateCity, deleteCity } from '../services/cityService';
```

### Updated Services

The following services have been updated to support city filtering:

- **pricingService.ts**: Filter pricing regions by city
- **zoneService.ts**: Filter operational zones by city

## Usage

### City Management

1. Navigate to `/cities` to view and manage cities
2. Use the "Add New City" button to create a new city
3. Edit or delete cities as needed

### City Filtering

1. Use the city selector in the application header to switch between cities
2. All data throughout the application will be filtered by the selected city
3. The selected city is stored in the `CityContext` for global state management

### API Integration

When making API calls, include the `city_id` parameter to filter results:

```typescript
// Filter zones by city
const zones = await getAllZones({ city_id: selectedCityId });

// Filter pricing regions by city
const regions = await getAllPricingRegions(selectedCityId);
``` 