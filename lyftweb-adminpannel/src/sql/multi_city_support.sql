-- Multi-City Support Migration
-- This migration adds support for managing multiple cities in the Lyft admin panel
-- It creates a cities table and links pricing regions to cities

-- Create cities table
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

-- Create index for faster city lookups in pricing_regions
CREATE INDEX IF NOT EXISTS idx_pricing_regions_city_id
ON pricing_regions(city_id);

-- Create index for faster city name searches
CREATE INDEX IF NOT EXISTS idx_cities_name
ON cities(name);

-- Create index for faster city code searches
CREATE INDEX IF NOT EXISTS idx_cities_code
ON cities(code);

-- Create functions to associate existing pricing_regions with a default city
DO $$
DECLARE
    default_city_id UUID;
BEGIN
    -- Create a default city if none exists
    INSERT INTO cities (name, code, description, is_active)
    VALUES ('Delhi', 'DEL', 'National Capital Region', true)
    ON CONFLICT (name) DO NOTHING
    RETURNING id INTO default_city_id;
    
    -- If no ID was returned, query for the Delhi city ID
    IF default_city_id IS NULL THEN
        SELECT id INTO default_city_id FROM cities WHERE name = 'Delhi';
    END IF;
    
    -- Update all existing pricing_regions to associate with the default city
    UPDATE pricing_regions
    SET city_id = default_city_id
    WHERE city_id IS NULL;
END
$$;

-- Create function to get all regions for a city
CREATE OR REPLACE FUNCTION get_regions_for_city(city_id UUID) 
RETURNS SETOF pricing_regions AS $$
BEGIN
  RETURN QUERY
  SELECT * FROM pricing_regions
  WHERE city_id = city_id AND is_active = true;
END;
$$ LANGUAGE plpgsql;

-- Create function to get all zones for a city
CREATE OR REPLACE FUNCTION get_zones_for_city(city_id UUID) 
RETURNS SETOF zone_overrides AS $$
BEGIN
  RETURN QUERY
  SELECT zo.*
  FROM zone_overrides zo
  JOIN pricing_regions pr ON zo.region_id = pr.id
  WHERE pr.city_id = city_id AND zo.is_active = true;
END;
$$ LANGUAGE plpgsql;

-- Add sample cities
INSERT INTO cities (name, code, description, is_active, coordinates)
VALUES 
  ('Mumbai', 'MUM', 'Financial capital of India', true, '{"latitude": 19.0760, "longitude": 72.8777}'),
  ('Bangalore', 'BLR', 'Tech hub of India', true, '{"latitude": 12.9716, "longitude": 77.5946}'),
  ('Hyderabad', 'HYD', 'City of Nizams and IT capital', true, '{"latitude": 17.3850, "longitude": 78.4867}'),
  ('Chennai', 'CHN', 'Gateway to South India', true, '{"latitude": 13.0827, "longitude": 80.2707}'),
  ('Kolkata', 'KOL', 'Cultural capital of India', true, '{"latitude": 22.5726, "longitude": 88.3639}')
ON CONFLICT (name) DO NOTHING; 