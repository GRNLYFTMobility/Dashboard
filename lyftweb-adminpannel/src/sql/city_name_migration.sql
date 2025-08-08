-- City Name Migration
-- This migration adds a city_name column to the rides and drivers tables
-- to support filtering and display by city name

-- Add city_name column to rides table
ALTER TABLE IF EXISTS rides
ADD COLUMN IF NOT EXISTS city_name TEXT;

-- Add city_name column to drivers table
ALTER TABLE IF EXISTS drivers
ADD COLUMN IF NOT EXISTS city_name TEXT;

-- Create index for faster city name lookups in rides
CREATE INDEX IF NOT EXISTS idx_rides_city_name
ON rides(city_name);

-- Create index for faster city name lookups in drivers
CREATE INDEX IF NOT EXISTS idx_drivers_city_name
ON drivers(city_name);

-- Backfill city_name in rides table from cities table using rides.pickup_location_id
-- This assumes that locations table has a city_id column that references cities
DO $$
BEGIN
  -- Check if locations table has city_id column
  IF EXISTS (
    SELECT FROM information_schema.columns 
    WHERE table_name = 'locations' AND column_name = 'city_id'
  ) THEN
    -- Update rides city_name using pickup location's city
    UPDATE rides r
    SET city_name = c.name
    FROM locations l
    JOIN cities c ON l.city_id = c.id
    WHERE r.pickup_location_id = l.id
    AND r.city_name IS NULL;
    
    -- For rides without pickup location, try using dropoff location
    UPDATE rides r
    SET city_name = c.name
    FROM locations l
    JOIN cities c ON l.city_id = c.id
    WHERE r.dropoff_location_id = l.id
    AND r.city_name IS NULL
    AND r.pickup_location_id IS NULL;
  END IF;
END $$;

-- Backfill city_name in drivers table from driver_locations table
-- Assuming driver_locations table has data that can be used to infer city
DO $$
DECLARE
  timestamp_column TEXT;
BEGIN
  -- Check which timestamp column exists in driver_locations table
  SELECT column_name INTO timestamp_column
  FROM information_schema.columns
  WHERE table_name = 'driver_locations'
  AND column_name IN ('recorded_at', 'updated_at', 'timestamp', 'created_at')
  LIMIT 1;
  
  -- First, try to use the most recent driver location to determine city
  IF timestamp_column = 'updated_at' THEN
    UPDATE drivers d
    SET city_name = pz.city_name
    FROM (
      SELECT DISTINCT ON (dl.driver_id) 
        dl.driver_id,
        c.name AS city_name
      FROM driver_locations dl
      JOIN cities c ON 
        -- This is a simplified approach to determine which city a point falls within
        -- In a real implementation, you would use PostGIS to check if the point falls within city boundaries
        -- This example just checks if the point is within the bounding box of the city center
        (
          dl.latitude BETWEEN (c.coordinates->>'latitude')::float - 0.1 AND (c.coordinates->>'latitude')::float + 0.1
          AND
          dl.longitude BETWEEN (c.coordinates->>'longitude')::float - 0.1 AND (c.coordinates->>'longitude')::float + 0.1
        )
      ORDER BY dl.driver_id, dl.updated_at DESC
    ) pz
    WHERE d.id = pz.driver_id
    AND d.city_name IS NULL;
  ELSIF timestamp_column = 'recorded_at' THEN
    UPDATE drivers d
    SET city_name = pz.city_name
    FROM (
      SELECT DISTINCT ON (dl.driver_id) 
        dl.driver_id,
        c.name AS city_name
      FROM driver_locations dl
      JOIN cities c ON 
        -- This is a simplified approach to determine which city a point falls within
        -- In a real implementation, you would use PostGIS to check if the point falls within city boundaries
        -- This example just checks if the point is within the bounding box of the city center
        (
          dl.latitude BETWEEN (c.coordinates->>'latitude')::float - 0.1 AND (c.coordinates->>'latitude')::float + 0.1
          AND
          dl.longitude BETWEEN (c.coordinates->>'longitude')::float - 0.1 AND (c.coordinates->>'longitude')::float + 0.1
        )
      ORDER BY dl.driver_id, dl.recorded_at DESC
    ) pz
    WHERE d.id = pz.driver_id
    AND d.city_name IS NULL;
  ELSIF timestamp_column = 'timestamp' THEN
    UPDATE drivers d
    SET city_name = pz.city_name
    FROM (
      SELECT DISTINCT ON (dl.driver_id) 
        dl.driver_id,
        c.name AS city_name
      FROM driver_locations dl
      JOIN cities c ON 
        -- This is a simplified approach to determine which city a point falls within
        -- In a real implementation, you would use PostGIS to check if the point falls within city boundaries
        -- This example just checks if the point is within the bounding box of the city center
        (
          dl.latitude BETWEEN (c.coordinates->>'latitude')::float - 0.1 AND (c.coordinates->>'latitude')::float + 0.1
          AND
          dl.longitude BETWEEN (c.coordinates->>'longitude')::float - 0.1 AND (c.coordinates->>'longitude')::float + 0.1
        )
      ORDER BY dl.driver_id, dl.timestamp DESC
    ) pz
    WHERE d.id = pz.driver_id
    AND d.city_name IS NULL;
  ELSIF timestamp_column = 'created_at' THEN
    UPDATE drivers d
    SET city_name = pz.city_name
    FROM (
      SELECT DISTINCT ON (dl.driver_id) 
        dl.driver_id,
        c.name AS city_name
      FROM driver_locations dl
      JOIN cities c ON 
        -- This is a simplified approach to determine which city a point falls within
        -- In a real implementation, you would use PostGIS to check if the point falls within city boundaries
        -- This example just checks if the point is within the bounding box of the city center
        (
          dl.latitude BETWEEN (c.coordinates->>'latitude')::float - 0.1 AND (c.coordinates->>'latitude')::float + 0.1
          AND
          dl.longitude BETWEEN (c.coordinates->>'longitude')::float - 0.1 AND (c.coordinates->>'longitude')::float + 0.1
        )
      ORDER BY dl.driver_id, dl.created_at DESC
    ) pz
    WHERE d.id = pz.driver_id
    AND d.city_name IS NULL;
  ELSE
    -- If no suitable timestamp column is found, just update based on latest location without ordering by time
    UPDATE drivers d
    SET city_name = pz.city_name
    FROM (
      SELECT DISTINCT ON (dl.driver_id) 
        dl.driver_id,
        c.name AS city_name
      FROM driver_locations dl
      JOIN cities c ON 
        -- This is a simplified approach to determine which city a point falls within
        -- In a real implementation, you would use PostGIS to check if the point falls within city boundaries
        -- This example just checks if the point is within the bounding box of the city center
        (
          dl.latitude BETWEEN (c.coordinates->>'latitude')::float - 0.1 AND (c.coordinates->>'latitude')::float + 0.1
          AND
          dl.longitude BETWEEN (c.coordinates->>'longitude')::float - 0.1 AND (c.coordinates->>'longitude')::float + 0.1
        )
    ) pz
    WHERE d.id = pz.driver_id
    AND d.city_name IS NULL;
  END IF;
  
  -- For drivers without location data, try to infer from their rides
  UPDATE drivers d
  SET city_name = pz.city_name
  FROM (
    SELECT DISTINCT ON (r.driver_id)
      r.driver_id,
      r.city_name
    FROM rides r
    WHERE r.city_name IS NOT NULL
    ORDER BY r.driver_id, r.created_at DESC
  ) pz
  WHERE d.id = pz.driver_id
  AND d.city_name IS NULL;
END $$; 